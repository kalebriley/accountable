from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from starlette.middleware.trustedhost import TrustedHostMiddleware

from backend.activities import routes as activities
from backend.contacts import routes as contacts
from backend.core import health
from backend.core.config import database_path
from backend.core.db import open_database
from backend.core.errors import add_error_handlers
from backend.dashboard import routes as dashboard
from backend.deals import routes as deals
from backend.organizations import routes as organizations
from backend.sample_data import seed


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    app.state.engine = open_database(database_path())
    seed.prepare(app.state.engine)
    yield
    app.state.engine.dispose()


app = FastAPI(title="Accountable", lifespan=lifespan)
# Only this computer can use the app. Without this, a website could point its own address here and
# read or change the data from the user's browser.
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
add_error_handlers(app)
for area in (health, organizations, contacts, deals, activities, dashboard):
    app.include_router(area.router, prefix="/api")
