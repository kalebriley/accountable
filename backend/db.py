from collections.abc import Iterator
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import URL, Connection, Engine, create_engine, event

from backend.tables import metadata


def open_database(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(path)))

    @event.listens_for(engine, "connect")
    def on_connect(connection, _record):
        # Turn off the driver's own transactions, so the BEGIN below is the only one.
        connection.isolation_level = None
        connection.execute("PRAGMA foreign_keys = ON")

    @event.listens_for(engine, "begin")
    def on_begin(connection):
        # Take the write lock at the start, so two quick moves can't both read the old card order.
        connection.exec_driver_sql("BEGIN IMMEDIATE")

    return engine


def prepare(engine: Engine) -> None:
    with engine.begin() as connection:
        metadata.create_all(connection)


def _connection(request: Request) -> Iterator[Connection]:
    with request.app.state.engine.begin() as connection:
        yield connection


# One transaction for each request. "function" saves it before the answer is sent, so a page that
# reloads its data straight after a change always sees that change.
Db = Annotated[Connection, Depends(_connection, scope="function")]
