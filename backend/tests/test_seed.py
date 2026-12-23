from collections import Counter

import pytest

from backend.deals.stages import FUNNEL_STAGES
from backend.sample_data import seed
from backend.tests.conftest import Api, open_app

fill_for_real = seed.fill


@pytest.fixture
def filled(monkeypatch, set_time):
    monkeypatch.setattr(seed, "fill", fill_for_real)


def everything(api):
    timelines = [api.get(f"/deals/{deal['id']}")["timeline"] for deal in api.get("/deals")]
    return [api.get("/organizations"), api.get("/contacts"), api.get("/deals"), timelines]


def without_ids(found):
    if isinstance(found, list):
        return [without_ids(each) for each in found]
    return {name: value for name, value in found.items() if name != "id" and not name.endswith("_id")}


def test_it_has_what_the_spec_asks_for(filled, api):
    organizations, contacts, deals, timelines = everything(api)
    assert len(organizations) >= 12
    assert len({each["industry"] for each in organizations}) >= 8
    assert len(contacts) >= 24
    assert len(deals) >= 40
    logged = sum(each["activity_count"] for each in [*deals, *contacts])
    assert logged >= 60

    assert min(Counter(each["status"] for each in contacts).values()) >= 3
    assert min(Counter(each["stage"] for each in deals).values()) >= 3
    assert set(Counter(each["stage"] for each in deals)) == {*FUNNEL_STAGES, "Lost"}
    assert 2 <= sum(each["late"] for each in deals) <= 5
    assert any(each["close_date"] > "2026-07-15" for each in deals)

    dashboard = api.get("/dashboard")
    assert all(month["deals"] for month in dashboard["months"])
    assert {entry["overdue"] for entry in dashboard["follow_ups"]} == {True, False}
    for stage in FUNNEL_STAGES:
        api.column(stage)  # Checks there are no gaps


def test_none_of_the_addresses_are_real(filled, api):
    organizations, contacts, _, _ = everything(api)
    assert all(each["website"].endswith(".example") for each in organizations)
    assert all(each["email"].endswith(".example") for each in contacts)
    assert all("555-01" in each["phone"] for each in contacts)


@pytest.mark.parametrize(
    "today",
    ["2026-06-15T12:00", "2026-03-01T00:05", "2026-12-31T23:59", "2028-02-29T09:00", "2026-07-31T10:00"],
)
def test_the_history_makes_sense_whatever_day_its_loaded(filled, set_time, today):
    set_time(today)
    with open_app() as client:
        api = Api(client)
        _, _, deals, timelines = everything(api)
        assert api.get("/dashboard")["months"][-1]["deals"] == 3
    for deal, timeline in zip(deals, timelines, strict=True):
        moves = [entry for entry in reversed(timeline) if entry["kind"] == "stage_change"]
        stages = ["New", *(move["to_stage"] for move in moves)]
        assert [move["from_stage"] for move in moves] == stages[:-1]
        assert stages[-1] == deal["stage"]
        for entry in timeline:
            assert deal["created_at"] <= entry["happened_at"], (deal["name"], entry)
        if deal["stage"] in ("Won", "Lost"):
            assert deal["close_date"] <= today[:10]


def test_a_restart_changes_nothing(filled, api):
    api.delete("/organizations/1")
    before = everything(api)
    with open_app() as restarted:
        assert everything(Api(restarted)) == before


def test_an_emptied_database_isnt_filled_again(filled, api):
    for organization in api.get("/organizations"):
        api.delete(f"/organizations/{organization['id']}")
    with open_app() as restarted:
        assert restarted.get("/api/organizations").json() == []


def test_the_reset_brings_back_the_sample_data_while_the_app_is_open(filled, api, capsys):
    original = everything(api)
    api.delete("/organizations/1")
    extra = api.deal(name="Extra")
    seed.main()
    restored = everything(api)
    assert without_ids(restored) == without_ids(original)
    # A page left open on a record from before the reset can't change a new one
    assert min(deal["id"] for deal in restored[2]) > extra["id"]
    assert "reset" in capsys.readouterr().out


def test_a_reset_that_fails_keeps_the_data(filled, api, monkeypatch):
    api.organization(name="Mine")
    before = everything(api)

    def fail(_connection):
        raise RuntimeError("The disk is full")

    monkeypatch.setattr(seed, "fill", fail)
    with pytest.raises(RuntimeError):
        seed.main()
    assert everything(api) == before
