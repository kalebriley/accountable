from typing import Any

from sqlalchemy import Connection, delete, func, insert, select, update

from backend.core import clock
from backend.core.errors import Invalid, NotFound
from backend.core.tables import contacts, deals, organizations
from backend.deals.stages import OPEN_STAGES


def _query():
    contact_count = (
        select(func.count()).where(contacts.c.organization_id == organizations.c.id).scalar_subquery()
    )
    own_deals = select(func.count()).where(deals.c.organization_id == organizations.c.id)
    open_value = (
        select(func.coalesce(func.sum(deals.c.value), 0))
        .where(deals.c.organization_id == organizations.c.id, deals.c.stage.in_(OPEN_STAGES))
        .scalar_subquery()
    )
    return select(
        organizations,
        contact_count.label("contact_count"),
        own_deals.scalar_subquery().label("deal_count"),
        own_deals.where(deals.c.stage.in_(OPEN_STAGES)).scalar_subquery().label("open_deal_count"),
        open_value.label("open_value"),
    )


def list_all(connection: Connection) -> list[dict[str, Any]]:
    rows = connection.execute(_query().order_by(func.lower(organizations.c.name), organizations.c.id))
    return [dict(row) for row in rows.mappings()]


def get(connection: Connection, organization_id: int) -> dict[str, Any]:
    row = connection.execute(_query().where(organizations.c.id == organization_id)).mappings().first()
    if row is None:
        raise NotFound("organization")
    return dict(row)


def check_exists(connection: Connection, organization_id: int | None) -> None:
    """For a contact or deal that's being linked to an organization."""
    if organization_id is None:
        return
    found = select(organizations.c.id).where(organizations.c.id == organization_id)
    if connection.execute(found).first() is None:
        raise Invalid("organization_id", "This organization doesn't exist. It may have been deleted.")


def add(connection: Connection, fields: dict[str, Any]) -> int:
    values = {**fields, "created_at": clock.now()}
    return connection.execute(insert(organizations).values(values)).inserted_primary_key[0]


def edit(connection: Connection, organization_id: int, fields: dict[str, Any]) -> None:
    get(connection, organization_id)
    if fields:
        connection.execute(
            update(organizations).where(organizations.c.id == organization_id).values(fields)
        )


def remove(connection: Connection, organization_id: int) -> None:
    get(connection, organization_id)
    connection.execute(delete(organizations).where(organizations.c.id == organization_id))
