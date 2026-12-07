"""Create ONLY the audio_generations table (Phase 4, decision D3).

Usage:
    python create_audio_table.py           # check only: changes nothing
    python create_audio_table.py --apply   # create audio_generations if missing

Why not seed.py or db.create_all()? They act on every model. This script
touches exactly one table:

* It uses the same DATABASE_URL guard as the app (only spanish_learning).
* It creates audio_generations with CREATE TABLE only, never ALTER or DROP.
* If the table already exists, it does nothing.
* It never reads or writes rows in lessons, vocabulary, questions or attempts;
  it only counts them before and after, so you can see they did not change.
* The table has no foreign keys, so it cannot affect the other tables.

Rollback (manual, destructive, only if the table must be removed and none of
its rows are needed): DROP TABLE audio_generations;
"""

import sys

from sqlalchemy import func, inspect

from app import create_app
from app.models import AudioGeneration, Attempt, Lesson, Question, Vocabulary, db

TABLE_NAME = AudioGeneration.__tablename__
EXISTING_MODELS = (Lesson, Vocabulary, Question, Attempt)


def existing_counts():
    """Row counts of the original tables (read-only)."""
    return {model.__tablename__: db.session.query(func.count(model.id)).scalar() for model in EXISTING_MODELS}


def table_exists():
    return inspect(db.engine).has_table(TABLE_NAME)


def create_audio_table(app, apply=False, out=print):
    """Return True if the table exists at the end (created now or already)."""
    with app.app_context():
        missing = [m.__tablename__ for m in EXISTING_MODELS if not inspect(db.engine).has_table(m.__tablename__)]
        if missing:
            out(f"Refusing to continue: expected tables are missing: {', '.join(missing)}.")
            return False

        before = existing_counts()
        out(f"Existing row counts: {before}")

        if table_exists():
            out(f"'{TABLE_NAME}' already exists. Nothing to do.")
            return True
        if not apply:
            out(f"'{TABLE_NAME}' does not exist. Run again with --apply to create it.")
            return False

        # checkfirst=True: emit CREATE TABLE only if the table is still absent.
        AudioGeneration.__table__.create(bind=db.engine, checkfirst=True)

        after = existing_counts()
        out(f"Created '{TABLE_NAME}'. Row counts after: {after}")
        if after != before:
            out("WARNING: existing row counts changed during the run. Investigate before continuing.")
            return False
        return table_exists()


if __name__ == "__main__":
    ok = create_audio_table(create_app(), apply="--apply" in sys.argv[1:])
    sys.exit(0 if ok else 1)
