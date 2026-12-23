from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient

from backend.core import clock
from backend.main import app
from backend.sample_data import seed

NEW_YORK = ZoneInfo("America/New_York")


def open_app() -> TestClient:
    """The app, at the kind of address a browser on this computer uses."""
    return TestClient(app, base_url="http://127.0.0.1:8000", raise_server_exceptions=False)


class Api:
    """Calls the API, and checks each answer was a success unless told otherwise."""

    def __init__(self, client: TestClient):
        self.client = client

    def call(self, method: str, path: str, expect: int = 200, **fields):
        body = fields if method in ("POST", "PATCH") else None
        response = self.client.request(method, f"/api{path}", json=body)
        assert response.status_code == expect, response.text
        return response.json() if response.content and response.status_code < 500 else None

    def get(self, path: str, expect: int = 200):
        return self.call("GET", path, expect)

    def post(self, path: str, expect: int = 201, **fields):
        return self.call("POST", path, expect, **fields)

    def patch(self, path: str, expect: int = 200, **fields):
        return self.call("PATCH", path, expect, **fields)

    def delete(self, path: str, expect: int = 204):
        return self.call("DELETE", path, expect)

    def organization(self, name="Acme", **fields):
        return self.post("/organizations", name=name, **fields)

    def contact(self, name="Sam", **fields):
        return self.post("/contacts", name=name, **fields)

    def deal(self, name="Website", stage="New", value=1000, **fields):
        return self.post("/deals", name=name, stage=stage, value=value, **fields)

    def activity(self, description="Spoke", happened_at="2026-06-15T10:00:00Z", **fields):
        fields = {"kind": "call", **fields}
        return self.post("/activities", description=description, happened_at=happened_at, **fields)

    def move(self, deal, stage: str, position: int = 0):
        return self.post(f"/deals/{deal['id']}/move", 200, stage=stage, position=position)

    def column(self, stage: str) -> list[str]:
        """The names of the cards in a column, after checking their positions have no gaps."""
        cards = [deal for deal in self.get("/deals") if deal["stage"] == stage]
        cards.sort(key=lambda deal: deal["position"])
        assert [card["position"] for card in cards] == list(range(len(cards)))
        return [card["name"] for card in cards]


@pytest.fixture(autouse=True)
def database(tmp_path, monkeypatch):
    """A new, empty database for every test, so no test can touch real data."""
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    monkeypatch.setattr(seed, "fill", lambda connection: None)
    return path


@pytest.fixture(autouse=True)
def set_time(monkeypatch):
    """Fixes the time in New York. It starts at noon on Jun 15, 2026."""

    def set_to(local: str):
        moment = datetime.fromisoformat(local).replace(tzinfo=NEW_YORK)
        monkeypatch.setattr(clock, "now", lambda: moment)

    monkeypatch.setattr(clock, "zone", NEW_YORK)
    set_to("2026-06-15T12:00")
    return set_to


@pytest.fixture
def api():
    with open_app() as client:
        yield Api(client)
