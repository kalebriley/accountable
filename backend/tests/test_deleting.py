"""Each row of the table in spec 1.7."""

import pytest

from backend.tests.conftest import Api, open_app


def test_deleting_an_organization_keeps_and_unlinks_its_contacts_and_deals(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    deal = api.deal(organization_id=organization["id"])

    api.delete(f"/organizations/{organization['id']}")

    api.get(f"/organizations/{organization['id']}", 404)
    assert api.get(f"/contacts/{contact['id']}")["organization_id"] is None
    assert api.get(f"/deals/{deal['id']}")["organization_id"] is None


def test_deleting_a_contact_keeps_their_deals_and_deletes_their_own_activities(api):
    contact = api.contact()
    deal = api.deal(contact_id=contact["id"])
    own = api.activity(contact_id=contact["id"])
    on_deal = api.activity(deal_id=deal["id"])

    api.delete(f"/contacts/{contact['id']}")

    kept = api.get(f"/deals/{deal['id']}")
    assert kept["contact_id"] is None
    assert [entry["id"] for entry in kept["timeline"]] == [on_deal["id"]]
    api.patch(f"/activities/{own['id']}", 404, done=True)


def test_deleting_a_deal_deletes_its_activities_and_stage_changes_only(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    deal = api.deal(contact_id=contact["id"], organization_id=organization["id"])
    api.activity(deal_id=deal["id"])
    api.move(deal, "Won")
    own = api.activity(contact_id=contact["id"])

    api.delete(f"/deals/{deal['id']}")

    api.get(f"/organizations/{organization['id']}")
    timeline = api.get(f"/contacts/{contact['id']}")["timeline"]
    assert [entry["id"] for entry in timeline] == [own["id"]]


def test_deleting_an_activity_keeps_its_deal(api):
    deal = api.deal()
    activity = api.activity(deal_id=deal["id"], follow_up_date="2026-06-20")
    api.delete(f"/activities/{activity['id']}")
    assert api.get(f"/deals/{deal['id']}")["timeline"] == []


def test_the_counts_a_delete_dialog_needs(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    deal = api.deal(organization_id=organization["id"], contact_id=contact["id"], value=500)
    api.deal(organization_id=organization["id"], stage="Won", value=900)
    api.activity(contact_id=contact["id"])
    api.activity(deal_id=deal["id"])
    api.move(deal, "Proposal")
    api.move(deal, "Qualified")

    [listed] = api.get("/organizations")
    assert (listed["contact_count"], listed["deal_count"]) == (1, 2)
    assert (listed["open_deal_count"], listed["open_value"]) == (1, 500)
    [listed] = api.get("/contacts")
    assert (listed["deal_count"], listed["activity_count"]) == (1, 1)
    listed = api.get(f"/deals/{deal['id']}")
    assert (listed["activity_count"], listed["stage_change_count"]) == (1, 2)


@pytest.mark.parametrize("area", ["contacts", "deals"])
def test_a_delete_agreed_to_before_a_note_was_added_keeps_everything(api, area):
    kind = area.removesuffix("s")
    record = getattr(api, kind)()
    path = f"/{area}/{record['id']}"
    api.activity(**{f"{kind}_id": record["id"]})

    api.delete(f"{path}?activity_count=0", 409)
    assert len(api.get(path)["timeline"]) == 1
    api.delete(f"{path}?activity_count=1")
    api.get(path, 404)


def test_a_delete_agreed_to_before_something_was_linked_keeps_the_organization(api):
    path = f"/organizations/{api.organization()['id']}"
    api.contact(organization_id=1)
    api.delete(f"{path}?contact_count=0&deal_count=0", 409)
    api.delete(f"{path}?contacts=1", 422)
    api.delete(f"{path}?contact_count=1&deal_count=0")


def test_deleting_something_that_isnt_there(api):
    for kind in ("organization", "contact", "deal"):
        answer = api.delete(f"/{kind}s/99", 404)
        assert answer == {"message": f"This {kind} doesn't exist. It may have been deleted."}
    api.delete("/activities/99", 404)


@pytest.mark.parametrize("area", ["organizations", "contacts", "deals", "activities"])
def test_a_deleted_records_id_is_never_used_again(api, area):
    """Or a page left open on the old record could change or delete the new one."""

    def add(to: Api):
        if area == "activities":
            return to.activity(deal_id=to.deal()["id"])
        return getattr(to, area.removesuffix("s"))()

    old = add(api)
    path = f"/{area}/{old['id']}"
    api.delete(path)
    with open_app() as restarted:
        replacement = add(Api(restarted))
    assert replacement["id"] > old["id"]
    api.delete(path, 404)
    api.patch(path, 404)
    api.delete(f"/{area}/{replacement['id']}")
