"""Fills a new database with the sample data. `python -m backend.sample_data.seed` resets one to it."""

from calendar import monthrange
from datetime import date, datetime, timedelta

from sqlalchemy import Connection, Engine, delete, inspect

from backend.activities import service as activities
from backend.contacts import service as contacts
from backend.core import clock
from backend.core.config import database_path
from backend.core.db import open_database
from backend.core.tables import metadata
from backend.deals import board
from backend.deals import service as deals
from backend.deals.stages import OPEN_STAGES
from backend.organizations import service as organizations
from backend.sample_data.data import (
    CLOSED_DEALS,
    CONTACT_ENTRIES,
    CONTACTS,
    OPEN_DEALS,
    ORGANIZATIONS,
    ClosedDeal,
    Entry,
    OpenDeal,
)


def prepare(engine: Engine) -> None:
    """Sets up a new database, with the sample data. One that has been set up is left alone."""
    with engine.begin() as connection:
        if not inspect(connection).get_table_names():
            metadata.create_all(connection)
            fill(connection)


def reset(engine: Engine) -> None:
    """Replaces everything with the sample data, all together or not at all."""
    with engine.begin() as connection:
        metadata.create_all(connection)
        for table in reversed(metadata.sorted_tables):
            connection.execute(delete(table))
        fill(connection)


def fill(connection: Connection) -> None:
    organization_ids = {
        name: organizations.add(
            connection,
            {"name": name, "industry": industry, "website": f"https://{website}", "notes": notes},
        )
        for name, industry, website, notes in ORGANIZATIONS
    }
    websites = {name: website for name, _, website, _ in ORGANIZATIONS}
    contact_ids = {}
    for number, (name, job_title, organization, status) in enumerate(CONTACTS):
        first_name = name.split()[0].lower()
        contact_ids[name] = contacts.add(
            connection,
            {
                "name": name,
                "job_title": job_title,
                "organization_id": organization_ids.get(organization),
                "status": status,
                "email": f"{first_name}@{websites.get(organization, 'mail.example')}",
                "phone": f"(555) 555-01{20 + number}",
            },
        )

    def shared_fields(deal: OpenDeal | ClosedDeal) -> dict:
        contact_id = contact_ids[deal.contact]
        return {
            "name": deal.name,
            "value": deal.value,
            "contact_id": contact_id,
            "organization_id": contacts.get(connection, contact_id)["organization_id"],
        }

    # Oldest first, so the newest deals finish at the top of the Won and Lost columns
    for closed in sorted(CLOSED_DEALS, key=_closed_on):
        _add_closed(connection, closed, shared_fields(closed))
    for opened in OPEN_DEALS:
        _add_open(connection, opened, shared_fields(opened))
    for contact, entry in CONTACT_ENTRIES:
        _log(connection, entry, contact_id=contact_ids[contact])


def _moment(day: date, hour: int, minute: int = 0) -> datetime:
    """A time on a day. If that hour is still to come today, it's now."""
    return min(clock.at(day, hour, minute), clock.now())


def _days_ago(days: int) -> date:
    return clock.today() - timedelta(days=days)


def _log(connection: Connection, entry: Entry, **record: int) -> None:
    fields = {
        "kind": entry.kind,
        "description": entry.description,
        "happened_at": _moment(_days_ago(entry.days_ago), 11, 40),
        **record,
    }
    if entry.follow_up is not None:
        fields |= {"follow_up_date": _days_ago(-entry.follow_up), "done": entry.done}
    activities.add(connection, fields)


def _add_open(connection: Connection, deal: OpenDeal, shared: dict) -> None:
    added, *moves = deal.days_ago
    fields = {**shared, "stage": "New", "close_date": _days_ago(-deal.closes_in)}
    deal_id = deals.add(connection, fields, _moment(_days_ago(added), 10))
    for stage, days in zip(OPEN_STAGES[1:], moves, strict=False):
        _move(connection, deal_id, stage, _moment(_days_ago(days), 15, 45))
    if deal.probability is not None:
        deals.edit(connection, deal_id, {"probability": deal.probability})
    for entry in deal.entries:
        _log(connection, entry, deal_id=deal_id)


def _closed_on(deal: ClosedDeal) -> date:
    today = clock.today()
    if deal.months_ago == 0:
        return max(_days_ago(deal.day), today.replace(day=1))
    months = today.year * 12 + today.month - 1 - deal.months_ago
    year, month = months // 12, months % 12 + 1
    return date(year, month, min(deal.day, monthrange(year, month)[1]))


def _add_closed(connection: Connection, deal: ClosedDeal, shared: dict) -> None:
    closed_on = _closed_on(deal)
    added_on = closed_on - timedelta(days=deal.days_open)
    reached = OPEN_STAGES.index(deal.lost_after) if deal.lost_after else len(OPEN_STAGES) - 1
    path = [*OPEN_STAGES[1 : reached + 1], "Lost" if deal.lost_after else "Won"]

    deal_id = deals.add(connection, {**shared, "stage": "New"}, _moment(added_on, 10))
    for step, stage in enumerate(path, start=1):
        day = added_on + timedelta(days=deal.days_open * step // len(path))
        _move(connection, deal_id, stage, _moment(day, 15, 45))
    kind, description = deal.entry
    days_ago = (clock.today() - closed_on).days + 1
    _log(connection, Entry(kind, description, days_ago), deal_id=deal_id)


def _move(connection: Connection, deal_id: int, stage: str, when: datetime) -> None:
    deals.change_stage(connection, deals.get(connection, deal_id), stage, board.TOP, {}, when)


def main() -> None:
    engine = open_database(database_path())
    reset(engine)
    engine.dispose()
    print("Accountable's data has been reset to the sample data.")


if __name__ == "__main__":
    main()
