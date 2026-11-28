/* Dashboard: summary stats and topic cards, built from /api/lessons and /api/progress. */

async function loadDashboard() {
  const statsEl = document.getElementById("stats");
  const topicsEl = document.getElementById("topics");

  try {
    // Run both requests at the same time.
    const [lessons, progress] = await Promise.all([apiRequest("/lessons"), apiRequest("/progress")]);

    const totalWords = lessons.reduce((sum, lesson) => sum + lesson.vocabulary_count, 0);
    const totalQuestions = lessons.reduce((sum, lesson) => sum + lesson.question_count, 0);
    const overall = progress.overall;
    const onTarget = progress.lessons.filter((item) => item.meets_target).length;

    statsEl.innerHTML = `
      <div class="stat-card"><div class="label">Lessons</div><div class="value">${lessons.length}</div></div>
      <div class="stat-card"><div class="label">Vocabulary words</div><div class="value">${totalWords}</div></div>
      <div class="stat-card"><div class="label">Questions answered</div><div class="value">${overall.attempts}</div></div>
      <div class="stat-card"><div class="label">Overall accuracy</div>
        <div class="value">${overall.accuracy === null ? "—" : overall.accuracy + "%"}</div></div>
      <div class="stat-card"><div class="label">Lessons at ${progress.target}%+</div>
        <div class="value">${onTarget} / ${lessons.length}</div></div>
    `;

    if (lessons.length === 0) {
      topicsEl.innerHTML = `<div class="empty-state">No lessons yet. Run <code>python seed.py</code> or add one on the <a href="/manage">Manage</a> page.</div>`;
      return;
    }

    const progressById = Object.fromEntries(progress.lessons.map((item) => [item.lesson_id, item]));
    topicsEl.innerHTML = lessons
      .map((lesson) => {
        const stats = progressById[lesson.id] || { accuracy: null, attempts: 0 };
        return `
          <article class="card topic-card">
            <div class="topic-meta">${levelBadgeHtml(lesson.level)} ${statusPillHtml(stats.accuracy, progress.target)}</div>
            <h3>${escapeHtml(lesson.title)}</h3>
            <p>${escapeHtml(lesson.description)}</p>
            ${progressBarHtml(stats.accuracy, progress.target)}
            <div class="topic-meta">
              <span>${stats.accuracy === null ? "No attempts yet" : `${stats.accuracy}% · ${stats.attempts} attempts`}</span>
              <a href="/flashcards?lesson_id=${lesson.id}">Flashcards →</a>
            </div>
          </article>`;
      })
      .join("");
  } catch (error) {
    showError(statsEl, error);
    topicsEl.innerHTML = "";
  }
}

loadDashboard();
