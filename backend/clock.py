"""The only place the backend reads the clock. Call these as `clock.now()`, so tests can fix the time."""

from datetime import UTC, date, datetime, tzinfo

# None means the time zone of the computer running the app.
zone: tzinfo | None = None


def now() -> datetime:
    return datetime.now(UTC)


def local_date(moment: datetime) -> date:
    return moment.astimezone(zone).date()


def today() -> date:
    return local_date(now())
