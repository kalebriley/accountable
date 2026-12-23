"""The timeline's record of a deal changing stage.

This is apart from service.py, which needs the deals, because the deals need this.
"""

from datetime import datetime

from sqlalchemy import Connection, insert

from backend.core.tables import STAGE_CHANGE, activities


def log(connection: Connection, deal_id: int, old: str, new: str, when: datetime) -> None:
    connection.execute(
        insert(activities).values(
            kind=STAGE_CHANGE,
            deal_id=deal_id,
            description=f"Moved from {old} to {new}",
            from_stage=old,
            to_stage=new,
            happened_at=when,
            done=False,
            created_at=when,
        )
    )
