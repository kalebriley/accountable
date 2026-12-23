from typing import Any

from sqlalchemy import Connection, delete, insert, or_, select, update

from backend.core import clock
from backend.core.errors import Invalid, NotFound
from backend.core.links import check_links
from backend.core.tables import STAGE_CHANGE, activities, contacts, deals


def query():
    """Activities and stage changes with their record's name, newest first."""
    return (
        select(
            activities,
            contacts.c.name.label("contact_name"),
            deals.c.name.label("deal_name"),
        )
        .select_from(
            activities.outerjoin(
                contacts, activities.c.contact_id == contacts.c.id
            ).outerjoin(deals, activities.c.deal_id == deals.c.id)
        )
        .order_by(activities.c.happened_at.desc(), activities.c.id.desc())
    )


def fetch(connection: Connection, statement) -> list[dict[str, Any]]:
    today = clock.today()
    return [
        {
            **row,
            "overdue": not row["done"]
            and row["follow_up_date"] is not None
            and row["follow_up_date"] < today,
        }
        for row in connection.execute(statement).mappings()
    ]


def deal_timeline(connection: Connection, deal_id: int) -> list[dict[str, Any]]:
    return fetch(connection, query().where(activities.c.deal_id == deal_id))


def contact_timeline(connection: Connection, contact_id: int) -> list[dict[str, Any]]:
    """The contact's own activities, and everything on the deals where they're the main contact."""
    return fetch(
        connection,
        query().where(
            or_(activities.c.contact_id == contact_id, deals.c.contact_id == contact_id)
        ),
    )


def open_follow_ups(connection: Connection) -> list[dict[str, Any]]:
    """Follow-ups that aren't done, with the earliest first, so overdue ones lead."""
    return fetch(
        connection,
        query()
        .where(activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
        .order_by(None)
        .order_by(activities.c.follow_up_date, activities.c.id),
    )


def latest(connection: Connection, count: int) -> list[dict[str, Any]]:
    return fetch(connection, query().limit(count))


def get(connection: Connection, activity_id: int) -> dict[str, Any]:
    found = fetch(connection, query().where(activities.c.id == activity_id))
    if not found:
        raise NotFound("activity")
    return found[0]


def add(connection: Connection, fields: dict[str, Any]) -> int:
    if (fields.get("contact_id") is None) == (fields.get("deal_id") is None):
        raise Invalid("contact_id", "Choose one contact or one deal")
    check_links(connection, fields)
    values = {"done": False, **fields, "created_at": clock.now()}
    return connection.execute(insert(activities).values(values)).inserted_primary_key[0]


def _get_editable(connection: Connection, activity_id: int) -> dict[str, Any]:
    activity = get(connection, activity_id)
    if activity["kind"] == STAGE_CHANGE:
        raise Invalid("kind", "A stage change can't be edited or deleted")
    return activity


def edit(connection: Connection, activity_id: int, fields: dict[str, Any]) -> None:
    activity = _get_editable(connection, activity_id)
    follow_up_date = fields.get("follow_up_date", activity["follow_up_date"])
    if follow_up_date != activity["follow_up_date"]:
        # A new date is something still to do, unless the same save says it's done
        done = follow_up_date is not None and fields.get("done", False)
        fields = {**fields, "done": done}
    if fields:
        connection.execute(update(activities).where(activities.c.id == activity_id).values(fields))


def remove(connection: Connection, activity_id: int) -> None:
    _get_editable(connection, activity_id)
    connection.execute(delete(activities).where(activities.c.id == activity_id))
