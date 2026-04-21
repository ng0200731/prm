"""Database helper module for PRM application."""

import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / ".tmp" / "prm.db"
SCHEMA_PATH = Path(__file__).resolve().parent.parent / "sql" / "schema.sql"


def get_connection():
    """Open a connection to the SQLite database with row factory enabled."""
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    """Initialize the database from schema.sql if it doesn't exist."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not DB_PATH.exists():
        conn = get_connection()
        try:
            schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
            conn.executescript(schema_sql)
            conn.commit()
        finally:
            conn.close()
    else:
        # Run migrations for existing database
        conn = get_connection()
        try:
            # Add caption column to attachments if it doesn't exist
            cursor = conn.execute("PRAGMA table_info(attachments)")
            columns = [row[1] for row in cursor.fetchall()]
            if 'caption' not in columns:
                conn.execute("ALTER TABLE attachments ADD COLUMN caption TEXT")
                conn.commit()
        finally:
            conn.close()


def query(sql, params=()):
    """Execute a SELECT and return list of dicts."""
    conn = get_connection()
    try:
        cursor = conn.execute(sql, params)
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()


def query_one(sql, params=()):
    """Execute a SELECT and return one dict or None."""
    conn = get_connection()
    try:
        cursor = conn.execute(sql, params)
        row = cursor.fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def execute(sql, params=()):
    """Execute an INSERT/UPDATE/DELETE and return lastrowid."""
    conn = get_connection()
    try:
        cursor = conn.execute(sql, params)
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()


def execute_many(sql, params_list):
    """Execute multiple INSERT/UPDATE/DELETE statements in a transaction."""
    conn = get_connection()
    try:
        conn.executemany(sql, params_list)
        conn.commit()
    finally:
        conn.close()
