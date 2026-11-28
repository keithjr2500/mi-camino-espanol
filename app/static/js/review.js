/*
 * Review page: GET /api/attempts?status=incorrect, group by question,
 * and let the learner try each missed question again (POST /api/attempts).
 */

const listEl = document.getElementById("review-list");

async function loadReview() {
  showLoading(listEl, "Loading missed questions…");
  try {
    const attempts = await apiRequest("/attempts?status=incorrect&limit=200");

    // Attempts arrive newest first. Keep the newest miss per question and count misses.
    const byQuestion = new Map();
    attempts.forEach((attempt) => {
      if (!byQuestion.has(attempt.question_id)) {
        byQuestion.set(attempt.question_id, { latest: attempt, misses: 0 });
      }
      byQuestion.get(attempt.question_id).misses++;
    });

    if (byQuestion.size === 0) {
      listEl.innerHTML = '<div class="empty-state"><h2>¡Muy bien!</h2><p>No incorrect answers to review. Take the <a href="/practice">daily test</a> to keep practicing.</p></div>';
      return;
    }

    listEl.innerHTML = [...byQuestion.values()]
      .map(({ latest, misses }) => `
        <article class="review-card question-card incorrect" data-question-id="${latest.question_id}">
          <div class="question-head">
            <span>${escapeHtml(latest.lesson_title)}</span>
            <span>Missed ${misses} time${misses === 1 ? "" : "s"} · last ${new Date(latest.created_at).toLocaleDateString()}</span>
          </div>
          <p class="question-prompt">${escapeHtml(latest.prompt)}</p>
          <p>Your last answer: <strong>${escapeHtml(latest.submitted_answer)}</strong></p>
          <details>
            <summary>Show correct answer and explanation</summary>
            <div class="feedback incorrect">
              <p>Correct answer: <strong>${escapeHtml(latest.correct_answer)}</strong></p>
              <p>🇬🇧 ${escapeHtml(latest.explanation_en)}</p>
              <p>🇪🇸 ${escapeHtml(latest.explanation_es)}</p>
            </div>
          </details>
          <form class="retry-row" novalidate>
            <label class="visually-hidden" for="retry-${latest.question_id}">Try again</label>
            <input id="retry-${latest.question_id}" placeholder="Try again" autocomplete="off" maxlength="500">
            <button type="submit" class="btn btn-primary">Check</button>
          </form>
          <div class="retry-result" aria-live="polite"></div>
        </article>`)
      .join("");

    listEl.querySelectorAll(".review-card").forEach((card) => {
      card.querySelector("form").addEventListener("submit", (event) => retry(event, card));
    });
  } catch (error) {
    showError(listEl, error);
  }
}

async function retry(event, card) {
  event.preventDefault();
  const input = card.querySelector("input");
  const button = card.querySelector("button");
  const resultEl = card.querySelector(".retry-result");

  if (!input.value.trim()) {
    resultEl.innerHTML = '<p class="form-message error">Type an answer first.</p>';
    return;
  }

  button.disabled = true;
  resultEl.innerHTML = '<p class="loading">Checking…</p>';
  try {
    const result = await apiRequest("/attempts", {
      method: "POST",
      body: { question_id: Number(card.dataset.questionId), answer: input.value },
    });
    if (result.is_correct) {
      card.classList.replace("incorrect", "correct");
      resultEl.innerHTML = `<div class="feedback correct"><p><strong>✓ ¡Correcto!</strong> ${escapeHtml(result.correct_answer)}</p>
        ${result.accent_note ? `<p class="note">${escapeHtml(result.accent_note)}</p>` : ""}</div>`;
      input.disabled = true;
    } else {
      resultEl.innerHTML = `<div class="feedback incorrect"><p><strong>✗ Not yet.</strong> Correct answer: ${escapeHtml(result.correct_answer)}</p></div>`;
      button.disabled = false;
    }
  } catch (error) {
    showError(resultEl, error);
    button.disabled = false;
  }
}

loadReview();
