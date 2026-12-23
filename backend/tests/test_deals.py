import pytest

from backend.deals import board as card_order

USUAL = {"New": 10, "Qualified": 25, "Proposal": 50, "Negotiation": 75, "Won": 100, "Lost": 0}


# Probability


@pytest.mark.parametrize("stage, probability", USUAL.items())
def test_a_new_deal_takes_its_stages_usual_probability(api, stage, probability):
    assert api.deal(stage=stage)["probability"] == probability


@pytest.mark.parametrize("stage, probability", list(USUAL.items())[1:])
def test_a_moved_deal_takes_its_new_stages_usual_probability(api, stage, probability):
    [moved] = api.move(api.deal(), stage)
    assert moved["probability"] == probability


def test_a_probability_set_by_hand_is_kept_until_the_stage_changes(api):
    deal = api.deal(probability=33)
    assert deal["probability"] == 33
    assert api.patch(f"/deals/{deal['id']}", probability=40)["probability"] == 40
    assert api.patch(f"/deals/{deal['id']}", name="Renamed")["probability"] == 40
    assert api.patch(f"/deals/{deal['id']}", stage="Proposal")["probability"] == 50


def test_a_probability_in_the_same_save_as_a_stage_is_kept(api):
    deal = api.deal()
    assert api.patch(f"/deals/{deal['id']}", stage="Proposal", probability=65)["probability"] == 65


def test_expected_revenue_is_only_for_open_deals(api):
    deal = api.deal(value=1000, stage="Qualified")
    assert deal["expected_revenue"] == 250
    [won] = api.move(deal, "Won")
    assert won["expected_revenue"] is None


# Close date


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_closing_a_deal_sets_its_close_date_to_today(api, stage):
    [moved] = api.move(api.deal(close_date="2026-09-01"), stage)
    assert moved["close_date"] == "2026-06-15"
    assert api.deal(stage=stage)["close_date"] == "2026-06-15"


def test_today_is_the_local_date_not_the_utc_one(api, set_time):
    set_time("2026-06-15T23:59")  # Already Jun 16 in UTC
    assert api.move(api.deal(), "Won")[0]["close_date"] == "2026-06-15"
    set_time("2026-06-16T00:01")
    assert api.move(api.deal(), "Lost")[0]["close_date"] == "2026-06-16"


def test_a_close_date_in_the_same_save_as_a_stage_is_kept(api):
    deal = api.deal()
    edited = api.patch(f"/deals/{deal['id']}", stage="Won", close_date="2026-06-01")
    assert edited["close_date"] == "2026-06-01"


def test_a_closed_deal_needs_a_close_date_that_isnt_in_the_future(api):
    won = api.deal(stage="Won")
    opened = api.deal()
    path = f"/deals/{won['id']}"
    for answer in (
        api.patch(path, 422, close_date="2026-06-16"),
        api.patch(path, 422, close_date=None),
        api.patch(f"/deals/{opened['id']}", 422, stage="Lost", close_date="2026-06-16"),
        api.post("/deals", 422, name="A", stage="Won", value=1, close_date="2026-06-16"),
    ):
        assert answer["errors"][0]["field"] == "close_date"
    assert api.get(f"/deals/{opened['id']}")["stage"] == "New"


def test_reopening_a_deal_keeps_its_close_date(api):
    deal = api.deal(stage="Won", close_date="2026-06-01")
    [reopened] = api.move(deal, "Negotiation")
    assert reopened["close_date"] == "2026-06-01"
    assert reopened["late"] is True


@pytest.mark.parametrize(
    "stage, close_date, late",
    [
        ("New", "2026-06-14", True),
        ("New", "2026-06-15", False),
        ("New", None, False),
        ("Won", "2026-06-14", False),
        ("Lost", "2026-06-14", False),
    ],
)
def test_late(api, stage, close_date, late):
    assert api.deal(stage=stage, close_date=close_date)["late"] is late


def test_a_deal_becomes_late_at_local_midnight(api, set_time):
    deal = api.deal(close_date="2026-06-15")
    set_time("2026-06-15T23:59")
    assert api.get(f"/deals/{deal['id']}")["late"] is False
    set_time("2026-06-16T00:01")
    assert api.get(f"/deals/{deal['id']}")["late"] is True


# Furthest stage and history


def test_the_furthest_stage_only_rises_and_ignores_lost(api):
    deal = api.deal()
    reached = []
    for stage in ("Proposal", "Qualified", "Lost", "Negotiation"):
        api.move(deal, stage)
        reached.append(api.get(f"/deals/{deal['id']}")["furthest_stage"])
    assert reached == ["Proposal", "Proposal", "Proposal", "Negotiation"]


def test_the_furthest_stage_of_a_new_deal(api):
    assert api.deal(stage="Proposal")["furthest_stage"] == "Proposal"
    assert api.deal(stage="Lost")["furthest_stage"] == "New"


def test_each_change_of_stage_is_in_the_timeline_once(api):
    deal = api.deal()
    api.deal(name="Other")
    api.move(deal, "New", 1)
    assert api.get(f"/deals/{deal['id']}")["timeline"] == []

    api.move(deal, "Proposal")
    api.patch(f"/deals/{deal['id']}", stage="Negotiation")
    api.patch(f"/deals/{deal['id']}", stage="Negotiation", name="Renamed")

    timeline = api.get(f"/deals/{deal['id']}")["timeline"]
    assert [entry["description"] for entry in timeline] == [
        "Moved from Proposal to Negotiation",
        "Moved from New to Proposal",
    ]
    assert {entry["kind"] for entry in timeline} == {"stage_change"}


def test_a_stage_change_that_fails_part_way_saves_nothing(api, monkeypatch):
    deal = api.deal(close_date="2026-09-01")
    before = api.get(f"/deals/{deal['id']}")

    def fail(*_):
        raise RuntimeError("The disk is full")

    monkeypatch.setattr(card_order, "place", fail)
    api.post(f"/deals/{deal['id']}/move", 500, stage="Won", position=0)

    assert api.get(f"/deals/{deal['id']}") == before


# Card order


@pytest.fixture
def board(api):
    """New holds A, B, C, D from the top, and Proposal holds X, Y."""
    cards = {name: api.deal(name) for name in "DCBA"}
    cards |= {name: api.deal(name, stage="Proposal") for name in "YX"}
    assert api.column("New") == list("ABCD")
    return cards


@pytest.mark.parametrize(
    "card, position, order",
    [
        ("C", 0, "CABD"),
        ("A", 1, "BACD"),
        ("A", 2, "BCAD"),
        ("A", 3, "BCDA"),
        ("D", 1, "ADBC"),
        ("B", 1, "ABCD"),
        ("A", 99, "BCDA"),
    ],
)
def test_moving_within_a_column(api, board, card, position, order):
    before = api.get(f"/deals/{board[card]['id']}")
    api.move(board[card], "New", position)
    assert api.column("New") == list(order)
    assert {**api.get(f"/deals/{board[card]['id']}"), "position": 0} == {**before, "position": 0}


@pytest.mark.parametrize("position, order", [(0, "BXY"), (1, "XBY"), (2, "XYB")])
def test_moving_to_another_column(api, board, position, order):
    changed = api.move(board["B"], "Proposal", position)
    assert api.column("New") == list("ACD")
    assert api.column("Proposal") == list(order)
    assert sorted(deal["name"] for deal in changed) == list("ABCDXY")


def test_a_deal_whose_stage_is_edited_goes_to_the_top(api, board):
    api.patch(f"/deals/{board['C']['id']}", stage="Proposal")
    assert api.column("New") == list("ABD")
    assert api.column("Proposal") == list("CXY")


def test_deleting_a_deal_closes_the_gap(api, board):
    api.delete(f"/deals/{board['B']['id']}")
    assert api.column("New") == list("ACD")
