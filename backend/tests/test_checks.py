"""Each rule in spec 1.9, and the ordinary adding and editing of records."""

import pytest


def message(answer, field):
    return {error["field"]: error["message"] for error in answer["errors"]}[field]


@pytest.mark.parametrize("path", ["/organizations", "/contacts", "/deals"])
def test_names(api, path):
    others = {"stage": "New", "value": 1} if path == "/deals" else {}
    assert message(api.post(path, 422, **others), "name") == "Enter a name"
    assert message(api.post(path, 422, name="  ", **others), "name") == "Enter a name"
    too_long = api.post(path, 422, name="a" * 201, **others)
    assert message(too_long, "name") == "Use 200 characters or fewer"
    added = api.post(path, name=f" {'a' * 200} ", **others)
    assert added["name"] == "a" * 200
    assert message(api.patch(f"{path}/{added['id']}", 422, name=""), "name") == "Enter a name"


@pytest.mark.parametrize("value", [None, "", "100", 1.5, True])
def test_a_deals_value_is_whole_dollars(api, value):
    answer = api.post("/deals", 422, name="A", stage="New", value=value)
    assert message(answer, "value") == "Enter a value in whole dollars"


def test_a_deals_value_can_be_zero_but_not_less(api):
    assert api.deal(value=0)["value"] == 0
    answer = api.post("/deals", 422, name="A", stage="New", value=-1)
    assert message(answer, "value") == "Enter 0 or more"
    api.post("/deals", 422, name="A", stage="New", value=10**30)


def test_a_deal_needs_a_stage_and_a_value(api):
    answer = api.post("/deals", 422, name="A")
    assert message(answer, "stage") == "Choose a stage"
    assert message(answer, "value") == "Enter a value"
    answer = api.post("/deals", 422, name="A", value=1, stage="Maybe")
    assert message(answer, "stage") == "Choose one of the six stages"


@pytest.mark.parametrize("probability, ok", [(0, 1), (100, 1), (-1, 0), (101, 0), (2.5, 0), ("5", 0)])
def test_probability(api, probability, ok):
    deal = api.deal()
    answer = api.patch(f"/deals/{deal['id']}", 200 if ok else 422, probability=probability)
    if not ok:
        assert message(answer, "probability") == "Enter a whole number from 0 to 100"


@pytest.mark.parametrize("email", ["sam", "sam@", "@a.com", "sam@company", "a b@c.com", "a@b..com"])
def test_an_email_that_isnt_one(api, email):
    answer = api.post("/contacts", 422, name="Sam", email=email)
    assert message(answer, "email") == "Enter an email address, such as sam@company.com"


def test_optional_fields_can_be_left_blank(api):
    contact = api.contact(email=" ", phone="", job_title=None)
    assert (contact["email"], contact["phone"], contact["job_title"]) == (None, None, None)
    assert contact["status"] == "lead"
    assert api.contact(email=" sam@mail.company.example ")["email"] == "sam@mail.company.example"


@pytest.mark.parametrize(
    "website, saved",
    [
        ("acme.example", "https://acme.example"),
        ("http://acme.example/a?b=c", "http://acme.example/a?b=c"),
        ("HTTPS://acme.example", "HTTPS://acme.example"),
        ("acme.example:8080", "https://acme.example:8080"),
        ("", None),
    ],
)
def test_websites(api, website, saved):
    assert api.organization(website=website)["website"] == saved


@pytest.mark.parametrize(
    "website",
    ["javascript:alert(1)", "javascript://a.com/%0aalert(1)", "ftp://a.com", "mailto:a@b.com", "acme", "a b.com"],
)
def test_websites_that_arent_web_addresses(api, website):
    answer = api.post("/organizations", 422, name="Acme", website=website)
    assert message(answer, "website") == "Enter a web address, such as company.com"


def test_an_activitys_description_and_time(api):
    deal_id = api.deal()["id"]

    def add(**changed):
        fields = {"kind": "note", "description": "Hi", "happened_at": "2026-06-15T10:00:00Z"}
        return api.post("/activities", 422, deal_id=deal_id, **{**fields, **changed})

    assert message(add(description=" "), "description") == "Enter a description"
    assert message(add(description="a" * 5001), "description") == "Use 5,000 characters or fewer"
    assert message(add(happened_at=None), "happened_at") == "Enter when it happened"
    too_early = add(happened_at="0001-01-01T00:00:00+14:00")
    assert message(too_early, "happened_at") == "Enter a date and time"
    # Noon in New York is 16:00 in UTC
    future = add(happened_at="2026-06-15T16:01:00Z")
    assert message(future, "happened_at") == "This can't be in the future"
    assert message(add(kind="stage_change"), "kind") == "Choose note, call or email"
    api.activity("a" * 5000, "2026-06-15T16:00:00Z", deal_id=deal_id)


def test_linking_to_a_record_that_isnt_there(api):
    assert message(api.post("/contacts", 422, name="A", organization_id=9), "organization_id")
    assert message(api.patch(f"/deals/{api.deal()['id']}", 422, contact_id=9), "contact_id")


def test_an_edit_changes_only_what_was_sent(api):
    organization = api.organization(industry="Retail", notes="Old friends")
    edited = api.patch(f"/organizations/{organization['id']}", industry="")
    assert edited == {**organization, "industry": None}
    contact = api.contact(phone="555-0100", organization_id=organization["id"])
    edited = api.patch(f"/contacts/{contact['id']}", status="customer")
    assert edited == {**contact, "status": "customer"}


def test_a_record_page_has_its_linked_records(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization["id"])
    deal = api.deal(organization_id=organization["id"], contact_id=contact["id"])
    api.contact(name="Elsewhere")
    api.deal(name="Elsewhere")

    page = api.get(f"/organizations/{organization['id']}")
    assert [each["id"] for each in page["contacts"]] == [contact["id"]]
    assert [each["id"] for each in page["deals"]] == [deal["id"]]
    page = api.get(f"/contacts/{contact['id']}")
    assert page["organization_name"] == "Acme"
    assert [each["id"] for each in page["deals"]] == [deal["id"]]
    page = api.get(f"/deals/{deal['id']}")
    assert (page["organization_name"], page["contact_name"]) == ("Acme", "Sam")
