"""Isolate this storefront's Alembic history from other Vercel previews."""

import os

from sqlalchemy import event, text
from sqlalchemy.engine import Engine
from sqlalchemy.schema import CreateSchema

SCHEMA = "scenthaus_storefront_preview_v4"


def is_preview() -> bool:
    return os.getenv("VERCEL_ENV") == "preview"


def prepare_preview_schema(direct: Engine) -> None:
    if not is_preview():
        return
    # Commit before Alembic connects. The build lock uses a separate transaction.
    with direct.begin() as conn:
        conn.execute(CreateSchema(SCHEMA, if_not_exists=True))
        owned = conn.scalar(
            text(
                "SELECT pg_get_userbyid(nspowner) = current_user "
                "FROM pg_namespace WHERE nspname = :schema"
            ),
            {"schema": SCHEMA},
        )
        if not owned:
            raise RuntimeError("Storefront preview schema belongs to a different role")


def isolate_preview_transactions(engine: Engine) -> None:
    if not is_preview():
        return

    @event.listens_for(engine, "begin")
    def select_storefront_schema(conn):
        # SET LOCAL is scoped to this transaction, including on pooled connections.
        # Never fall back to public or share a version table with the tenant app.
        name = conn.dialect.identifier_preparer.quote_identifier(SCHEMA)
        conn.exec_driver_sql(f"SET LOCAL search_path TO {name}")
        if conn.scalar(text("SELECT current_schema()")) != SCHEMA:
            raise RuntimeError("Storefront preview schema is unavailable")
