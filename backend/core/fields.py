"""Fields and checks that several areas share (spec 1.9)."""

from datetime import date
from typing import Annotated, Any

from fastapi import Query
from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator

# The largest number SQLite can hold
LARGEST_ID = 2**63 - 1


def required_text(message: str, most: int) -> BeforeValidator:
    """Text that must be entered, without the spaces around it."""

    def check(value: Any) -> str:
        if not isinstance(value, str) or not value.strip():
            raise ValueError(message)
        if len(value.strip()) > most:
            raise ValueError(f"Use {most:,} characters or fewer")
        return value.strip()

    return BeforeValidator(check)


def blank_to_none(value: Any) -> Any:
    if isinstance(value, str):
        return value.strip() or None
    return value


RecordId = Annotated[int, Field(ge=1, le=LARGEST_ID)]
Name = Annotated[str, required_text("Enter a name", 200)]
OptionalText = Annotated[str | None, BeforeValidator(blank_to_none)]
OptionalDate = Annotated[date | None, BeforeValidator(blank_to_none)]


class Entered(BaseModel):
    """Something the user entered. The fields that were sent matter, so an unknown one is an error.

    An edit has the same fields as a new record, all optional. Its defaults are never used: `sent()`
    leaves out whatever wasn't sent.
    """

    model_config = ConfigDict(extra="forbid")

    @field_validator("*", mode="before")
    @classmethod
    def _can_be_stored(cls, value: Any) -> Any:
        """Refuses half of an emoji, which JSON allows but a database can't hold."""
        if isinstance(value, str) and any("\ud800" <= letter <= "\udfff" for letter in value):
            raise ValueError("This has a character that can't be saved")
        return value

    def sent(self) -> dict[str, Any]:
        return self.model_dump(exclude_unset=True)


class LinkedCounts(Entered):
    """How many linked records the user was told about before confirming a delete."""

    contact_count: int = 0
    deal_count: int = 0
    activity_count: int = 0
    stage_change_count: int = 0


AgreedCounts = Annotated[LinkedCounts, Query()]
