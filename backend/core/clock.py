"""The only place the backend reads the clock, and its help with dates.

Call these as `clock.now()`, so tests can fix the time.
"""

from datetime import UTC, date, datetime, time, tzinfo

# None means the time zone of the computer running the app.
zone: tzinfo | None = None


def now() -> datetime:
    return datetime.now(UTC)


def local_date(moment: datetime) -> date:
    return moment.astimezone(zone).date()


def at(day: date, hour: int, minute: int = 0) -> datetime:
    """A local time on a day."""
    return datetime.combine(day, time(hour, minute), tzinfo=zone).astimezone(UTC)


def today() -> date:
    return local_date(now())


def first_of_month(day: date, months_ago: int = 0) -> date:
    """The first day of the month a day is in, or of an earlier month."""
    months = day.year * 12 + day.month - 1 - months_ago
    return date(months // 12, months % 12 + 1, 1)
