from datetime import date, datetime
from typing import Any

from sqlalchemy import Connection, delete, func, insert, select, update

from backend import clock, contacts, organizations
from backend.errors import Invalid, NotFound
from backend.stages import USUAL_PROBABILITY, furthest, is_late, is_open
from backend.tables import STAGE_CHANGE, activities, deals
from backend.tables import contacts as contacts_table
from backend.tables import organizations as organizations_table

TOP = 0


def _query():
    own_entries = select(func.count()).where(activities.c.deal_id == deals.c.id)
    return select(
        deals,
        organizations_table.c.name.label("organization_name"),
        contacts_table.c.name.label("contact_name"),
        contacts_table.c.email.label("contact_email"),
        own_entries.where(activities.c.kind != STAGE_CHANGE).scalar_subquery().label("activity_count"),
        own_entries.where(activities.c.kind == STAGE_CHANGE)
        .scalar_subquery()
        .label("stage_change_count"),
    ).select_from(
        deals.outerjoin(organizations_table, deals.c.organization_id == organizations_table.c.id).outerjoin(
            contacts_table, deals.c.contact_id == contacts_table.c.id
        )
    )


def _with_worked_out_fields(row) -> dict[str, Any]:
    return {
        **row,
        "late": is_late(row["stage"], row["close_date"]),
        "expected_revenue": row["value"] * row["probability"] / 100 if is_open(row["stage"]) else None,
    }


def list_all(
    connection: Connection,
    organization_id: int | None = None,
    contact_id: int | None = None,
    stages: set[str] | None = None,
) -> list[dict[str, Any]]:
    """Every deal, in the order of the pipeline's cards within each stage."""
    query = _query().order_by(deals.c.position, deals.c.id)
    if organization_id is not None:
        query = query.where(deals.c.organization_id == organization_id)
    if contact_id is not None:
        query = query.where(deals.c.contact_id == contact_id)
    if stages is not None:
        query = query.where(deals.c.stage.in_(stages))
    return [_with_worked_out_fields(row) for row in connection.execute(query).mappings()]


def get(connection: Connection, deal_id: int) -> dict[str, Any]:
    row = connection.execute(_query().where(deals.c.id == deal_id)).mappings().first()
    if row is None:
        raise NotFound("deal")
    return _with_worked_out_fields(row)


def check_exists(connection: Connection, deal_id: int | None) -> None:
    """For an activity that's being linked to a deal."""
    if deal_id is None:
        return
    if connection.execute(select(deals.c.id).where(deals.c.id == deal_id)).first() is None:
        raise Invalid("deal_id", "This deal doesn't exist. It may have been deleted.")


def _check_close_date(stage: str, close_date: date | None) -> None:
    if is_open(stage):
        return
    if close_date is None:
        raise Invalid("close_date", "A won or lost deal needs a close date")
    if close_date > clock.today():
        raise Invalid("close_date", "A won or lost deal can't have a close date after today")


def _column(connection: Connection, stage: str) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    return list(connection.execute(query).scalars())


def _renumber(connection: Connection, deal_ids: list[int]) -> None:
    for position, deal_id in enumerate(deal_ids):
        connection.execute(update(deals).where(deals.c.id == deal_id).values(position=position))


def _place(connection: Connection, deal_id: int, position: int) -> None:
    """Puts a deal at a place in its column, counted after it has been taken out of the column."""
    stage = connection.execute(select(deals.c.stage).where(deals.c.id == deal_id)).scalar_one()
    others = [each for each in _column(connection, stage) if each != deal_id]
    others.insert(max(position, TOP), deal_id)
    _renumber(connection, others)


def add(connection: Connection, fields: dict[str, Any], when: datetime | None = None) -> int:
    when = when or clock.now()
    organizations.check_exists(connection, fields.get("organization_id"))
    contacts.check_exists(connection, fields.get("contact_id"))
    stage = fields["stage"]
    values = {"probability": USUAL_PROBABILITY[stage], **fields}
    if not is_open(stage) and values.get("close_date") is None:
        values["close_date"] = clock.local_date(when)
    _check_close_date(stage, values.get("close_date"))
    values |= {"furthest_stage": furthest("New", stage), "position": TOP, "created_at": when}
    deal_id = connection.execute(insert(deals).values(values)).inserted_primary_key[0]
    _place(connection, deal_id, TOP)
    return deal_id


def change_stage(
    connection: Connection,
    deal: dict[str, Any],
    new_stage: str,
    position: int,
    given_fields: dict[str, Any],
    when: datetime | None = None,
) -> None:
    """The one place a deal changes stage (spec 1.4).

    `given_fields` are the other fields in the same save. A probability or close date in there was
    chosen by the user, so it's kept. `when` is for the sample data, which has a past.
    """
    when = when or clock.now()
    values = {
        "probability": USUAL_PROBABILITY[new_stage],
        **given_fields,
        "stage": new_stage,
        "furthest_stage": furthest(deal["furthest_stage"], new_stage),
    }
    if not is_open(new_stage):
        values.setdefault("close_date", clock.local_date(when))
        _check_close_date(new_stage, values["close_date"])
    connection.execute(update(deals).where(deals.c.id == deal["id"]).values(values))
    _renumber(connection, _column(connection, deal["stage"]))
    _place(connection, deal["id"], position)
    connection.execute(
        insert(activities).values(
            kind=STAGE_CHANGE,
            deal_id=deal["id"],
            description=f"Moved from {deal['stage']} to {new_stage}",
            from_stage=deal["stage"],
            to_stage=new_stage,
            happened_at=when,
            done=False,
            created_at=when,
        )
    )


def edit(connection: Connection, deal_id: int, fields: dict[str, Any]) -> None:
    deal = get(connection, deal_id)
    organizations.check_exists(connection, fields.get("organization_id"))
    contacts.check_exists(connection, fields.get("contact_id"))
    others = {name: value for name, value in fields.items() if name != "stage"}
    new_stage = fields.get("stage", deal["stage"])
    if new_stage != deal["stage"]:
        change_stage(connection, deal, new_stage, TOP, others)
    elif others:
        _check_close_date(deal["stage"], others.get("close_date", deal["close_date"]))
        connection.execute(update(deals).where(deals.c.id == deal_id).values(others))


def move(connection: Connection, deal_id: int, stage: str, position: int) -> list[dict[str, Any]]:
    """Moves a card, and returns every deal in the columns that changed."""
    deal = get(connection, deal_id)
    if stage != deal["stage"]:
        change_stage(connection, deal, stage, position, {})
    else:
        _place(connection, deal_id, position)
    return list_all(connection, stages={deal["stage"], stage})


def remove(connection: Connection, deal_id: int) -> None:
    deal = get(connection, deal_id)
    connection.execute(delete(deals).where(deals.c.id == deal_id))
    _renumber(connection, _column(connection, deal["stage"]))
