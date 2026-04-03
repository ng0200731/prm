"""Standalone script to seed default roles into the PRM database."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import tools.db as db

DEFAULT_ROLES = [
    ("IT", 1, 1),
    ("Manager", 1, 2),
    ("CS", 1, 3),
    ("Finance", 1, 4),
]


def seed():
    db.init_db()
    for name, is_default, sort_order in DEFAULT_ROLES:
        try:
            db.execute(
                "INSERT OR IGNORE INTO roles (name, is_default, sort_order) VALUES (?, ?, ?)",
                (name, is_default, sort_order),
            )
            print(f"  Role '{name}' — OK")
        except Exception as e:
            print(f"  Role '{name}' — Error: {e}")


if __name__ == "__main__":
    print("Seeding default roles...")
    seed()
    print("Done.")
