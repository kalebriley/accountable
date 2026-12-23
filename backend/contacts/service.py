from typing import Any

from sqlalchemy import Connection, delete, func, insert, select, update

from backend.core import clock
from backend.core.errors import NotFound
from backend.core.links import check_counts, check_links
from backend.core.tables import activities, contacts, deals, organizations


def _query():
    deal_count = select(func.count()).where(deals.c.contact_id == contacts.c.id).scalar_subquery()
    activity_count = (
        select(func.count()).where(activities.c.contact_id == contacts.c.id).scalar_subquery()
    )
    return select(
        contacts,
        organizations.c.name.label("organization_name"),
        deal_count.label("deal_count"),
        activity_count.label("activity_count"),
    ).select_from(contacts.outerjoin(organizations))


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


def add(connection: Connection, fields: dict[str, Any]) -> int:
    check_links(connection, fields)
    values = {"status": "lead", **fields, "created_at": clock.now()}
    return connection.execute(insert(contacts).values(values)).inserted_primary_key[0]


def edit(connection: Connection, contact_id: int, fields: dict[str, Any]) -> None:
    get(connection, contact_id)
    check_links(connection, fields)
    if fields:
        connection.execute(update(contacts).where(contacts.c.id == contact_id).values(fields))


def remove(connection: Connection, contact_id: int, agreed: dict[str, int]) -> None:
    check_counts(get(connection, contact_id), agreed)
    connection.execute(delete(contacts).where(contacts.c.id == contact_id))
