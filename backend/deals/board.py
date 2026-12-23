"""The order of the cards in each column of the pipeline (spec 1.5).

A column's positions always run from 0 with no gaps.
"""

from sqlalchemy import Connection, select, update

from backend.core.tables import deals

TOP = 0


def _column(connection: Connection, stage: str) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    return list(connection.execute(query).scalars())


def _renumber(connection: Connection, deal_ids: list[int]) -> None:
    for position, deal_id in enumerate(deal_ids):
        connection.execute(update(deals).where(deals.c.id == deal_id).values(position=position))


def close_gap(connection: Connection, stage: str) -> None:
    """For a column that a deal has just left."""
    _renumber(connection, _column(connection, stage))


def place(connection: Connection, deal_id: int, position: int) -> None:
    """Puts a deal at a place in its column, counted after it has been taken out of the column."""
    stage = connection.execute(select(deals.c.stage).where(deals.c.id == deal_id)).scalar_one()
    others = [each for each in _column(connection, stage) if each != deal_id]
    others.insert(min(max(position, TOP), len(others)), deal_id)
    _renumber(connection, others)
