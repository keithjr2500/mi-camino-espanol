"""Create the tables and load the starter lessons.

Usage:
    python seed.py

Safe to run more than once:
* It only works on the spanish_learning database (checked in app/config.py).
* db.create_all() creates missing tables but never drops or alters existing ones.
* If lessons already exist, seeding is skipped so no data is duplicated or deleted.
"""

from app import create_app
from app.models import Lesson, Question, Vocabulary, db
from seed_data import LESSONS


def seed_database(app):
    with app.app_context():
        db.create_all()

        if Lesson.query.count() > 0:
            print("Lessons already exist. Skipping seed so existing data is not duplicated.")
            return False

        for position, lesson_data in enumerate(LESSONS, start=1):
            lesson = Lesson(
                title=lesson_data["title"],
                level=lesson_data["level"],
                description=lesson_data["description"],
                position=position,
            )
            for spanish, english, gender, example in lesson_data["vocabulary"]:
                lesson.vocabulary.append(
                    Vocabulary(spanish=spanish, english=english, gender=gender, example=example)
                )
            for q_type, prompt, answer, accepted, exp_en, exp_es in lesson_data["questions"]:
                lesson.questions.append(
                    Question(
                        question_type=q_type,
                        prompt=prompt,
                        correct_answer=answer,
                        accepted_answers=accepted,
                        explanation_en=exp_en,
                        explanation_es=exp_es,
                    )
                )
            db.session.add(lesson)

        db.session.commit()
        print(
            f"Seeded {Lesson.query.count()} lessons, {Vocabulary.query.count()} vocabulary words "
            f"and {Question.query.count()} questions."
        )
        return True


def seed():
    app = create_app()
    seed_database(app)


if __name__ == "__main__":
    seed()
