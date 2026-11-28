"""Answer checking, kept in one place so every route grades the same way.

Matching rules (from the NOTES.md risk section):
1. Ignore capitalization, extra spaces and punctuation such as . , ! ? ¿ ¡
2. Accept the main answer or any of the accepted alternatives.
3. If the only difference is a missing/extra accent mark (á é í ó ú ü), the answer
   is accepted but the student gets an accent reminder.
4. ñ is never treated as n, because they are different letters (año ≠ ano).

This module has no Flask or database code, which makes it easy to unit test.
"""

import re
import unicodedata

# Characters replaced with spaces before comparing. Spanish rarely needs any of
# them to tell two answers apart, so "¿Cómo estás?" matches "como estás".
PUNCTUATION = ".,;:!?¡¿\"'()«»-…"
_PUNCTUATION_TABLE = str.maketrans({char: " " for char in PUNCTUATION})

# Vowel accents and ü are folded; ñ is deliberately NOT in this table.
_ACCENT_TABLE = str.maketrans("áéíóúü", "aeiouu")


def normalize(text):
    """Lowercase, remove punctuation and collapse whitespace. Accents are kept."""
    if text is None:
        return ""
    # NFC joins "n" + combining tilde into a single "ñ" so typed variants compare equally.
    text = unicodedata.normalize("NFC", str(text)).lower()
    text = text.translate(_PUNCTUATION_TABLE)
    return re.sub(r"\s+", " ", text).strip()


def remove_accents(text):
    """Fold á é í ó ú ü to plain vowels while keeping ñ."""
    return text.translate(_ACCENT_TABLE)


def check_answer(submitted, correct_answer, accepted_answers=None):
    """Grade an answer.

    Returns a dict:
        is_correct  -> True/False
        accent_note -> a reminder string when accents were wrong, otherwise None
        matched     -> the stored answer that matched, or None
    """
    candidates = [correct_answer] + list(accepted_answers or [])
    candidates = [c for c in candidates if c and str(c).strip()]
    answer = normalize(submitted)

    if not answer:
        return {"is_correct": False, "accent_note": None, "matched": None}

    # 1) Exact match after normalization (accents must match).
    for candidate in candidates:
        if answer == normalize(candidate):
            return {"is_correct": True, "accent_note": None, "matched": candidate}

    # 2) Match when accents are ignored -> correct, with a reminder.
    for candidate in candidates:
        if remove_accents(answer) == remove_accents(normalize(candidate)):
            return {
                "is_correct": True,
                "accent_note": f"Check your accents / Revisa los acentos: {candidate}",
                "matched": candidate,
            }

    return {"is_correct": False, "accent_note": None, "matched": None}
