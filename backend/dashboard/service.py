"""Every figure on the dashboard (spec 1.8)."""

from datetime import date
from typing import Any

from sqlalchemy import Connection

from backend.activities import service as activities
from backend.core import clock
from backend.deals import service as deals
from backend.deals.stages import FUNNEL_STAGES, OPEN_STAGES, is_open

MONTHS_SHOWN = 12
RECENT_ENTRIES = 5


def _months(won: list[dict[str, Any]], today: date) -> list[dict[str, Any]]:
    # Oldest first, ending with this month
    shown = [clock.first_of_month(today, months_ago) for months_ago in reversed(range(MONTHS_SHOWN))]
    by_month: dict[date, list[int]] = {month: [] for month in shown}
    for deal in won:
        month = clock.first_of_month(deal["close_date"])
        if month in by_month:
            by_month[month].append(deal["value"])
    return [
        {"month": month, "revenue": sum(values), "deals": len(values)}
        for month, values in by_month.items()
    ]


def _totals(open_deals: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "value": sum(deal["value"] for deal in open_deals),
        "expected_revenue": sum(deal["expected_revenue"] for deal in open_deals),
    }


def _open_pipeline(open_deals: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        **_totals(open_deals),
        "deals": len(open_deals),
        "late": sum(deal["late"] for deal in open_deals),
        "stages": [
            {"stage": stage, **_totals([deal for deal in open_deals if deal["stage"] == stage])}
            for stage in OPEN_STAGES
        ],
    }


def _funnel(all_deals: list[dict[str, Any]]) -> list[dict[str, Any]]:
    total = sum(deal["value"] for deal in all_deals)
    funnel = []
    for place, stage in enumerate(FUNNEL_STAGES):
        value = sum(
            deal["value"]
            for deal in all_deals
            if FUNNEL_STAGES.index(deal["furthest_stage"]) >= place
        )
        funnel.append({"stage": stage, "value": value, "share": value / total if total else 0})
    return funnel


def figures(connection: Connection) -> dict[str, Any]:
    today = clock.today()
    all_deals = deals.list_all(connection)
    return {
        "today": today,
        "months": _months([deal for deal in all_deals if deal["stage"] == "Won"], today),
        "open_pipeline": _open_pipeline([deal for deal in all_deals if is_open(deal["stage"])]),
        "funnel": _funnel(all_deals),
        "follow_ups": activities.open_follow_ups(connection),
        "recent_activity": activities.latest(connection, RECENT_ENTRIES),
    }
