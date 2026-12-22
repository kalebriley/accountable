from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from backend.config import database_path
from backend.db import open_database, prepare
from backend.errors import add_error_handlers
from backend.routes import activities, contacts, deals, health, organizations


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    app.state.engine = open_database(database_path())
    prepare(app.state.engine)
    yield
    app.state.engine.dispose()


app = FastAPI(title="Accountable", lifespan=lifespan)
add_error_handlers(app)
for area in (health, organizations, contacts, deals, activities):
    app.include_router(area.router, prefix="/api")
