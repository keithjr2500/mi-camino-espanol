/*
 * Daily test.
 * 1. GET /api/tests/daily  -> 10 questions WITHOUT answers.
 * 2. On submit, POST /api/attempts once per question. The server grades each
 *    answer, saves it, and only then returns the correct answer + explanations.
 */

const questionsEl = document.getElementById("questions");
const form = document.getElementById("test-form");
const submitBtn = document.getElementById("submit-btn");
const newTestBtn = document.getElementById("new-test-btn");
const messageEl = document.getElementById("form-message");
const scoreEl = document.getElementById("score");

let questions = [];

function typeLabel(type) {
  return type.replaceAll("_", " ");
}

async function loadTest(fresh = false) {
  showLoading(questionsEl, "Loading today's questions…");
  submitBtn.disabled = true;
  scoreEl.hidden = true;
  messageEl.textContent = "";
  messageEl.className = "form-message";

  try {
    const data = await apiRequest(`/tests/daily${fresh ? "?new=true" : ""}`);
    questions = data.questions;
    if (questions.length === 0) {
      questionsEl.innerHTML = '<div class="empty-state">There are no questions yet. Run <code>python seed.py</code> or add questions on the <a href="/manage">Manage</a> page.</div>';
      return;
    }
    questionsEl.innerHTML = questions
      .map(
        (q, i) => `
        <article class="question-card" id="question-${q.id}">
          <div class="question-head">
            <span>Question ${i + 1} of ${questions.length} · ${escapeHtml(typeLabel(q.question_type))}</span>
            <span>${escapeHtml(q.lesson_title)}</span>
          </div>
          <label class="question-prompt" for="answer-${q.id}">${escapeHtml(q.prompt)}</label>
          <input id="answer-${q.id}" name="answer-${q.id}" autocomplete="off" autocapitalize="off" spellcheck="false"
                 maxlength="500" placeholder="Type your answer">
          <div class="feedback-slot"></div>
        </article>`
      )
      .join("");
    submitBtn.disabled = false;
  } catch (error) {
    showError(questionsEl, error);
  }
}

function feedbackHtml(result) {
  return `
    <div class="feedback ${result.is_correct ? "correct" : "incorrect"}">
      <p><strong>${result.is_correct ? "✓ Correct! ¡Correcto!" : "✗ Not quite. Incorrecto."}</strong></p>
      ${result.is_correct ? "" : `<p>Your answer: ${escapeHtml(result.submitted_answer)}</p>`}
      <p>Correct answer: <strong>${escapeHtml(result.correct_answer)}</strong></p>
      ${result.accent_note ? `<p class="note">${escapeHtml(result.accent_note)}</p>` : ""}
      <p>🇬🇧 ${escapeHtml(result.explanation_en)}</p>
      <p>🇪🇸 ${escapeHtml(result.explanation_es)}</p>
    </div>`;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  // Client-side check first, so the user gets instant feedback.
  const answers = questions.map((q) => ({ question: q, input: document.getElementById(`answer-${q.id}`) }));
  const blank = answers.filter((a) => !a.input.value.trim());
  if (blank.length > 0) {
    messageEl.textContent = `Please answer all questions (${blank.length} left blank).`;
    messageEl.className = "form-message error";
    blank[0].input.focus();
    return;
  }

  submitBtn.disabled = true;
  newTestBtn.disabled = true;
  messageEl.textContent = "Checking your answers…";
  messageEl.className = "form-message";

  // Send all attempts in parallel and wait for every result.
  const results = await Promise.allSettled(
    answers.map((a) =>
      apiRequest("/attempts", { method: "POST", body: { question_id: a.question.id, answer: a.input.value } })
    )
  );

  let correct = 0;
  let failed = 0;
  results.forEach((outcome, i) => {
    const { question, input } = answers[i];
    const card = document.getElementById(`question-${question.id}`);
    const slot = card.querySelector(".feedback-slot");
    input.disabled = true;

    if (outcome.status === "fulfilled") {
      const result = outcome.value;
      if (result.is_correct) correct++;
      card.classList.add(result.is_correct ? "correct" : "incorrect");
      slot.innerHTML = feedbackHtml(result);
    } else {
      failed++;
      slot.innerHTML = `<div class="error-box">This answer could not be saved: ${escapeHtml(outcome.reason.message)}</div>`;
    }
  });

  const graded = answers.length - failed;
  const percent = graded ? Math.round((correct / graded) * 100) : 0;
  scoreEl.innerHTML = `
    <div><div>Your score</div><strong>${correct} / ${graded}</strong> (${percent}%)</div>
    <div>${percent >= 80 ? "¡Excelente! You reached the 80% target." : "¡Sigue practicando! Review your missed answers."}</div>
    <a class="btn btn-secondary" href="/review">Review mistakes</a>`;
  scoreEl.hidden = false;
  scoreEl.scrollIntoView({ behavior: "smooth", block: "start" });

  messageEl.textContent = failed ? `${failed} answer(s) could not be saved. Please try again later.` : "Answers saved.";
  messageEl.className = failed ? "form-message error" : "form-message success";
  newTestBtn.disabled = false;
});

newTestBtn.addEventListener("click", () => loadTest(true));

loadTest();
