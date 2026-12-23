"""Fields and checks that several areas share (spec 1.9)."""

from datetime import date
from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator, ConfigDict


def _check_name(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Enter a name")
    if len(value.strip()) > 200:
        raise ValueError("Use 200 characters or fewer")
    return value.strip()


def blank_to_none(value: Any) -> Any:
    if isinstance(value, str):
        return value.strip() or None
    return value


Name = Annotated[str, BeforeValidator(_check_name)]
OptionalText = Annotated[str | None, BeforeValidator(blank_to_none)]
OptionalDate = Annotated[date | None, BeforeValidator(blank_to_none)]


class Entered(BaseModel):
    """Something the user entered. The fields that were sent matter, so an unknown one is an error.

    An edit has the same fields as a new record, all optional. Its defaults are never used: `sent()`
    leaves out whatever wasn't sent.
    """

    model_config = ConfigDict(extra="forbid")

    def sent(self) -> dict[str, Any]:
        return self.model_dump(exclude_unset=True)
