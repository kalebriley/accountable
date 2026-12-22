from datetime import date

from backend import clock

USUAL_PROBABILITY = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}
STAGES = tuple(USUAL_PROBABILITY)
OPEN_STAGES = ("New", "Qualified", "Proposal", "Negotiation")
# The stages a deal can reach on its way to being won. Lost isn't progress.
FUNNEL_STAGES = (*OPEN_STAGES, "Won")


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date | None) -> bool:
    return is_open(stage) and close_date is not None and close_date < clock.today()


def furthest(reached: str, stage: str) -> str:
    """The further of the two. A deal that starts as Lost has reached only the first stage."""
    if stage not in FUNNEL_STAGES:
        return reached
    return max(reached, stage, key=FUNNEL_STAGES.index)
