from fastapi import FastAPI

from backend.routes import health

app = FastAPI(title="Accountable")
app.include_router(health.router, prefix="/api")
