import pytest


def test_an_activity_belongs_to_exactly_one_record(api):
    contact, deal = api.contact(), api.deal()
    details = {"kind": "note", "description": "Hi", "happened_at": "2026-06-15T10:00:00Z"}
    api.post("/activities", 422, **details)
    api.post("/activities", 422, **details, contact_id=contact["id"], deal_id=deal["id"])
    api.post("/activities", 422, **details, contact_id=99)
    api.post("/activities", 422, **details, deal_id=99)
    api.post("/activities", 201, **details, deal_id=deal["id"])


def test_editing_an_activity(api):
    activity = api.activity(deal_id=api.deal()["id"], follow_up_date="2026-06-20")
    path = f"/activities/{activity['id']}"
    edited = api.patch(path, kind="email", description="Wrote", happened_at="2026-06-14T09:00:00Z")
    assert (edited["kind"], edited["description"]) == ("email", "Wrote")
    assert edited["happened_at"] == "2026-06-14T09:00:00Z"
    assert edited["follow_up_date"] == "2026-06-20"
    assert api.get(path) == edited
    api.patch(path, 422, deal_id=1)


def test_stage_changes_cant_be_edited_or_deleted(api):
    deal = api.deal()
    api.move(deal, "Won")
    [entry] = api.get(f"/deals/{deal['id']}")["timeline"]
    api.patch(f"/activities/{entry['id']}", 422, description="Changed")
    api.delete(f"/activities/{entry['id']}", 422)
    assert api.get(f"/deals/{deal['id']}")["timeline"] == [entry]


def test_a_contacts_timeline_includes_the_deals_where_theyre_the_main_contact(api, set_time):
    contact, other = api.contact(), api.contact(name="Other")
    theirs = api.deal(name="Theirs", contact_id=contact["id"])
    not_theirs = api.deal(name="Not theirs", contact_id=other["id"])
    api.activity("Second", "2026-06-15T10:00:00Z", deal_id=theirs["id"])
    api.activity("First", "2026-06-15T09:00:00Z", contact_id=contact["id"])
    api.activity("Hidden", contact_id=other["id"])
    api.activity("Hidden", deal_id=not_theirs["id"])
    api.move(theirs, "Proposal")
    api.move(not_theirs, "Proposal")

    timeline = api.get(f"/contacts/{contact['id']}")["timeline"]

    assert [(entry["description"], entry["deal_name"]) for entry in timeline] == [
        ("Moved from New to Proposal", "Theirs"),
        ("Second", "Theirs"),
        ("First", None),
    ]


def test_entries_at_the_same_moment_show_the_latest_one_first(api):
    deal = api.deal()
    api.move(deal, "Qualified")
    api.move(deal, "Proposal")
    timeline = api.get(f"/deals/{deal['id']}")["timeline"]
    assert [entry["to_stage"] for entry in timeline] == ["Proposal", "Qualified"]


@pytest.mark.parametrize(
    "follow_up_date, overdue", [("2026-06-14", True), ("2026-06-15", False), (None, False)]
)
def test_overdue(api, follow_up_date, overdue):
    activity = api.activity(deal_id=api.deal()["id"], follow_up_date=follow_up_date)
    assert activity["overdue"] is overdue


def test_marking_a_follow_up_done_and_undone(api):
    activity = api.activity(deal_id=api.deal()["id"], follow_up_date="2026-06-14")
    path = f"/activities/{activity['id']}"
    done = api.patch(path, done=True)
    assert (done["done"], done["overdue"]) == (True, False)
    undone = api.patch(path, done=False)
    assert (undone["done"], undone["overdue"]) == (False, True)


def test_removing_a_follow_up_date_forgets_that_it_was_done(api):
    activity = api.activity(deal_id=api.deal()["id"], follow_up_date="2026-06-14", done=True)
    assert api.patch(f"/activities/{activity['id']}", follow_up_date=None)["done"] is False


def test_a_new_date_reopens_a_follow_up_that_was_done(api):
    deal = api.deal()
    logged = api.activity(deal_id=deal["id"], follow_up_date="2026-06-20", done=True)
    path = f"/activities/{logged['id']}"
    assert api.patch(path, description="Spoke again")["done"] is True
    assert api.patch(path, follow_up_date="2026-06-20")["done"] is True
    assert api.patch(path, follow_up_date="2026-06-25")["done"] is False
    assert api.patch(path, follow_up_date="2026-06-26", done=True)["done"] is True
