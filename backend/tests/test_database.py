import pytest
from fastapi.testclient import TestClient
from sqlalchemy import insert
from sqlalchemy.exc import IntegrityError

from backend.core import clock
from backend.core.tables import activities, deals
from backend.main import app


def test_changes_are_still_there_after_a_restart(api):
    api.organization(name="Kept")
    with TestClient(app) as restarted:
        assert [each["name"] for each in restarted.get("/api/organizations").json()] == ["Kept"]


def test_the_database_itself_refuses_bad_records(api):
    activity = {"kind": "note", "description": "A", "happened_at": clock.now(), "done": False}
    deal = {"name": "A", "stage": "New", "furthest_stage": "New", "value": 1, "probability": 1}
    bad_records = [
        (activities, activity),
        (activities, {**activity, "deal_id": 99}),
        (deals, {**deal, "position": 0, "value": -1}),
        (deals, {**deal, "position": 0, "stage": "Maybe"}),
        (deals, {**deal, "position": 0, "probability": 101}),
    ]
    for table, values in bad_records:
        with pytest.raises(IntegrityError), app.state.engine.begin() as connection:
            connection.execute(insert(table).values(**values, created_at=clock.now()))
