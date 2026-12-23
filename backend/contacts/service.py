from typing import Any

from sqlalchemy import Connection, delete, func, insert, select, update

from backend.core import clock
from backend.core.errors import Invalid, NotFound
from backend.core.tables import activities, contacts, deals
from backend.core.tables import organizations as organizations_table
from backend.organizations import service as organizations


def _query():
    deal_count = select(func.count()).where(deals.c.contact_id == contacts.c.id).scalar_subquery()
    activity_count = (
        select(func.count()).where(activities.c.contact_id == contacts.c.id).scalar_subquery()
    )
    return select(
        contacts,
        organizations_table.c.name.label("organization_name"),
        deal_count.label("deal_count"),
        activity_count.label("activity_count"),
    ).select_from(contacts.outerjoin(organizations_table))


def list_all(connection: Connection, organization_id: int | None = None) -> list[dict[str, Any]]:
    query = _query().order_by(func.lower(contacts.c.name), contacts.c.id)
    if organization_id is not None:
        query = query.where(contacts.c.organization_id == organization_id)
    return [dict(row) for row in connection.execute(query).mappings()]


def get(connection: Connection, contact_id: int) -> dict[str, Any]:
    row = connection.execute(_query().where(contacts.c.id == contact_id)).mappings().first()
    if row is None:
        raise NotFound("contact")
    return dict(row)


def check_exists(connection: Connection, contact_id: int | None) -> None:
    """For a deal or activity that's being linked to a contact."""
    if contact_id is None:
        return
    if connection.execute(select(contacts.c.id).where(contacts.c.id == contact_id)).first() is None:
        raise Invalid("contact_id", "This contact doesn't exist. They may have been deleted.")


def add(connection: Connection, fields: dict[str, Any]) -> int:
    organizations.check_exists(connection, fields.get("organization_id"))
    values = {"status": "lead", **fields, "created_at": clock.now()}
    return connection.execute(insert(contacts).values(values)).inserted_primary_key[0]


def edit(connection: Connection, contact_id: int, fields: dict[str, Any]) -> None:
    get(connection, contact_id)
    organizations.check_exists(connection, fields.get("organization_id"))
    if fields:
        connection.execute(update(contacts).where(contacts.c.id == contact_id).values(fields))


def remove(connection: Connection, contact_id: int) -> None:
    get(connection, contact_id)
    connection.execute(delete(contacts).where(contacts.c.id == contact_id))
