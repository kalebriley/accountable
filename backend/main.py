from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from backend import seed
from backend.config import database_path
from backend.db import open_database
from backend.errors import add_error_handlers
from backend.routes import activities, contacts, dashboard, deals, health, organizations


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    app.state.engine = open_database(database_path())
    seed.prepare(app.state.engine)
    yield
    app.state.engine.dispose()


app = FastAPI(title="Accountable", lifespan=lifespan)
add_error_handlers(app)
for area in (health, organizations, contacts, deals, activities, dashboard):
    app.include_router(area.router, prefix="/api")
