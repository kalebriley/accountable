"""The fields that link one record to another."""

from typing import Any

from sqlalchemy import Connection, select

from backend.core.errors import Invalid, NotFound
from backend.core.tables import contacts, deals, organizations

LINKS = {"organization": organizations, "contact": contacts, "deal": deals}


def check_links(connection: Connection, fields: dict[str, Any]) -> None:
    """Refuses a link to a record that isn't there."""
    for kind, table in LINKS.items():
        record_id = fields.get(f"{kind}_id")
        if record_id is None:
            continue
        if connection.execute(select(table.c.id).where(table.c.id == record_id)).first() is None:
            raise Invalid(f"{kind}_id", NotFound(kind).message)
