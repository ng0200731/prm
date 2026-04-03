"""Add activity_log table to existing database."""

import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / ".tmp" / "prm.db"

def migrate():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Check if activity_log table exists
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='activity_log'")
    if cursor.fetchone():
        print("activity_log table already exists")
        conn.close()
        return

    # Create activity_log table
    cursor.execute("""
        CREATE TABLE activity_log (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            entity_type     TEXT NOT NULL
                            CHECK(entity_type IN ('project','task','milestone','customer','team','risk','timelog','comment')),
            entity_id       INTEGER NOT NULL,
            action          TEXT NOT NULL
                            CHECK(action IN ('created','updated','deleted','status_changed')),
            field_name      TEXT,
            old_value       TEXT,
            new_value       TEXT,
            changed_by      TEXT,
            description     TEXT,
            created_at      TEXT NOT NULL DEFAULT (datetime('now'))
        )
    """)

    # Create indexes
    cursor.execute("CREATE INDEX idx_activity_log_entity ON activity_log(entity_type, entity_id)")
    cursor.execute("CREATE INDEX idx_activity_log_created ON activity_log(created_at)")

    conn.commit()
    conn.close()
    print("Activity_log table created successfully")

if __name__ == "__main__":
    migrate()
