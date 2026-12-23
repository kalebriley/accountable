"""Requests that a person using the app would never send."""

import pytest

TOO_BIG = 10**30


def test_another_website_cant_use_the_backend(api):
    """A website can point its own address at this computer, to get around the browser's rules."""
    kept = api.organization()
    path = f"/api/organizations/{kept['id']}"
    for host in ("evil.example", "evil.example:8000", "127.0.0.1.evil.example"):
        assert api.client.get(path, headers={"Host": host}).status_code == 400
        assert api.client.delete(path, headers={"Host": host}).status_code == 400
    for host in ("127.0.0.1:8000", "localhost:5173"):
        assert api.client.get(path, headers={"Host": host}).status_code == 200


@pytest.mark.parametrize("area", ["organizations", "contacts", "deals"])
@pytest.mark.parametrize("address", ["abc", "0", TOO_BIG])
def test_an_address_that_cant_be_a_record_is_missing(api, area, address):
    kind = area.removesuffix("s")
    for answer in (api.get(f"/{area}/{address}", 404), api.delete(f"/{area}/{address}", 404)):
        assert answer["message"].startswith(f"This {kind} doesn't exist.")


def test_numbers_too_big_to_store(api):
    errors = api.post("/contacts", 422, name="Sam", organization_id=TOO_BIG)["errors"]
    assert errors == [{"field": "organization_id", "message": "This isn't valid"}]
    first, second = api.deal("First"), api.deal("Second")
    api.move(second, "New", TOO_BIG)
    assert api.column("New") == [first["name"], second["name"]]


def test_text_that_cant_be_stored(api):
    # JSON can carry half of an emoji
    body = b'{"name": "A", "notes": "Half \\ud83d"}'
    headers = {"Content-Type": "application/json"}
    answer = api.client.post("/api/organizations", content=body, headers=headers)
    assert answer.status_code == 422
    assert answer.json()["errors"] == [
        {"field": "notes", "message": "This has a character that can't be saved"}
    ]
    assert api.organization("A whole one 🙂")["name"] == "A whole one 🙂"
