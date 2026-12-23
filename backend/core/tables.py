from datetime import UTC, datetime
from typing import Literal, get_args

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
)
from sqlalchemy.types import TypeDecorator

from backend.deals.stages import STAGES

Status = Literal["lead", "qualified", "customer"]
ActivityKind = Literal["note", "call", "email"]
STAGE_CHANGE = "stage_change"


class UtcDateTime(TypeDecorator):
    """Stores a time in UTC. SQLite has no time zones, so this puts UTC back on the way out."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect):
        return None if value is None else value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value: datetime | None, dialect):
        return None if value is None else value.replace(tzinfo=UTC)


metadata = MetaData()

# With this, SQLite never gives a deleted record's ID to a new one. Otherwise a page that was left
# open on the old record could change or delete the new one.
NEVER_REUSE_IDS = {"sqlite_autoincrement": True}

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", String),
    Column("created_at", UtcDateTime, nullable=False),
    **NEVER_REUSE_IDS,
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
    Column("status", String, nullable=False),
    Column("created_at", UtcDateTime, nullable=False),
    **NEVER_REUSE_IDS,
)
contacts.append_constraint(CheckConstraint(contacts.c.status.in_(get_args(Status)), name="known_status"))

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", ForeignKey("organizations.id", ondelete="SET NULL"), index=True),
    Column("contact_id", ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    Column("stage", String, nullable=False, index=True),
    Column("furthest_stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False),
    Column("created_at", UtcDateTime, nullable=False),
    **NEVER_REUSE_IDS,
)
deals.append_constraint(CheckConstraint(deals.c.stage.in_(STAGES), name="known_stage"))
deals.append_constraint(CheckConstraint(deals.c.value >= 0, name="value_not_negative"))
deals.append_constraint(
    CheckConstraint(deals.c.probability.between(0, 100), name="probability_is_a_percentage")
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("kind", String, nullable=False),
    Column("contact_id", ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE"), index=True),
    Column("description", String, nullable=False),
    Column("from_stage", String),
    Column("to_stage", String),
    Column("happened_at", UtcDateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False),
    Column("created_at", UtcDateTime, nullable=False),
    **NEVER_REUSE_IDS,
)
activities.append_constraint(
    CheckConstraint(activities.c.kind.in_((*get_args(ActivityKind), STAGE_CHANGE)), name="known_kind")
)
activities.append_constraint(
    CheckConstraint(
        activities.c.contact_id.is_(None) != activities.c.deal_id.is_(None),
        name="one_contact_or_one_deal",
    )
)
