"""Exercise the same transaction boundary used by Alembic and the app."""

from uuid import uuid4

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.schema import DropSchema

from app import preview_schema
from app.database import engine


@pytest.mark.parametrize("target", ["development", "production", ""])
def test_non_preview_never_touches_database(monkeypatch, target):
    monkeypatch.setenv("VERCEL_ENV", target)
    preview_schema.prepare_preview_schema(None)
    preview_schema.isolate_preview_transactions(None)


def test_preview_isolation_and_missing_schema(monkeypatch):
    name = "storefront_test_" + uuid4().hex
    monkeypatch.setattr(preview_schema, "SCHEMA", name)
    monkeypatch.setenv("VERCEL_ENV", "preview")
    isolated = create_engine(engine.url, pool_size=1, max_overflow=0)
    preview_schema.isolate_preview_transactions(isolated)
    try:
        with pytest.raises(RuntimeError, match="schema is unavailable"):
            with isolated.begin():
                pass
        for _ in range(2):
            preview_schema.prepare_preview_schema(engine)
            with isolated.begin() as conn:
                assert conn.scalar(text("SELECT current_schema()")) == name
                assert conn.scalar(text("SELECT to_regclass('alembic_version')")) is None
            with engine.begin() as conn:
                assert conn.scalar(text("SELECT current_schema()")) != name
    finally:
        isolated.dispose()
        with engine.begin() as conn:
            conn.execute(DropSchema(name, if_exists=True))
