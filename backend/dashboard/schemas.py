"""What the dashboard route returns."""

from datetime import date

from pydantic import BaseModel

from backend.activities.schemas import Activity
from backend.deals.stages import Stage


class Month(BaseModel):
    month: date
    revenue: int
    deals: int


class OpenStage(BaseModel):
    stage: Stage
    value: int
    expected_revenue: float


class OpenPipeline(BaseModel):
    deals: int
    late: int
    value: int
    expected_revenue: float
    stages: list[OpenStage]


class FunnelStage(BaseModel):
    stage: Stage
    value: int
    share: float


class Dashboard(BaseModel):
    today: date
    months: list[Month]
    open_pipeline: OpenPipeline
    funnel: list[FunnelStage]
    follow_ups: list[Activity]
    recent_activity: list[Activity]
