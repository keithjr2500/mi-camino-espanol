"""Unit tests for answer grading. No database or server is needed.

Run with:  python -m unittest discover tests
"""

import unittest

from app.grading import check_answer, normalize


class NormalizeTests(unittest.TestCase):
    def test_lowercases_and_collapses_spaces(self):
        self.assertEqual(normalize("  Buenos    DÍAS "), "buenos días")

    def test_removes_spanish_punctuation(self):
        self.assertEqual(normalize("¿Cómo estás?"), "cómo estás")


class CheckAnswerTests(unittest.TestCase):
    def test_exact_answer_is_correct(self):
        result = check_answer("hablo", "hablo")
        self.assertTrue(result["is_correct"])
        self.assertIsNone(result["accent_note"])

    def test_capitalization_and_punctuation_are_ignored(self):
        self.assertTrue(check_answer("como estas", "¿Cómo estás?")["is_correct"])
        self.assertTrue(check_answer("YO SOY DE MÉXICO.", "Yo soy de México")["is_correct"])

    def test_accepted_alternative_is_correct(self):
        result = check_answer("el carro", "el coche", ["el carro", "el auto"])
        self.assertTrue(result["is_correct"])
        self.assertEqual(result["matched"], "el carro")

    def test_missing_accent_is_correct_with_reminder(self):
        result = check_answer("bebeis", "bebéis")
        self.assertTrue(result["is_correct"])
        self.assertIn("bebéis", result["accent_note"])

    def test_n_is_not_the_same_as_enye(self):
        self.assertFalse(check_answer("ano", "año")["is_correct"])

    def test_porque_is_not_por_que(self):
        self.assertFalse(check_answer("porque", "Por qué")["is_correct"])

    def test_wrong_and_blank_answers_are_incorrect(self):
        self.assertFalse(check_answer("como", "comes")["is_correct"])
        self.assertFalse(check_answer("   ", "comes")["is_correct"])


if __name__ == "__main__":
    unittest.main()
