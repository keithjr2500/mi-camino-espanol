/* Lessons page: list lessons; load a lesson's vocabulary when it is opened. */

async function loadLessons() {
  const container = document.getElementById("lessons");
  try {
    const lessons = await apiRequest("/lessons");
    if (lessons.length === 0) {
      container.innerHTML = `<div class="empty-state">No lessons yet. Add one on the <a href="/manage">Manage</a> page.</div>`;
      return;
    }

    container.innerHTML = lessons
      .map(
        (lesson) => `
        <details class="lesson-card" data-lesson-id="${lesson.id}">
          <summary>
            <div>
              <h2>${lesson.position}. ${escapeHtml(lesson.title)}</h2>
              <p class="muted">${escapeHtml(lesson.description)}</p>
            </div>
            <div>${levelBadgeHtml(lesson.level)}</div>
          </summary>
          <p class="muted">${lesson.vocabulary_count} words · ${lesson.question_count} questions</p>
          <div class="vocab-chips" aria-live="polite"></div>
          <div class="lesson-actions">
            <a class="btn btn-primary btn-small" href="/flashcards?lesson_id=${lesson.id}">Study flashcards</a>
          </div>
        </details>`
      )
      .join("");

    // Fetch vocabulary only the first time a lesson is opened.
    container.querySelectorAll("details").forEach((details) => {
      details.addEventListener("toggle", () => {
        if (details.open && !details.dataset.loaded) {
          details.dataset.loaded = "true";
          loadVocabulary(details);
        }
      });
    });
  } catch (error) {
    showError(container, error);
  }
}

async function loadVocabulary(details) {
  const chips = details.querySelector(".vocab-chips");
  showLoading(chips, "Loading vocabulary…");
  try {
    const words = await apiRequest(`/vocabulary?lesson_id=${details.dataset.lessonId}`);
    chips.innerHTML = words.length
      ? words
          .map((w) => `<span class="vocab-chip">${escapeHtml(w.spanish)} <span>— ${escapeHtml(w.english)}</span></span>`)
          .join("")
      : '<p class="muted">No vocabulary for this lesson yet.</p>';
  } catch (error) {
    details.dataset.loaded = "";
    showError(chips, error);
  }
}

loadLessons();
