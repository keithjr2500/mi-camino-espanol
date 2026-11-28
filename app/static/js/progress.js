/* Progress page: per-lesson accuracy bars from GET /api/progress. */

async function loadProgress() {
  const overallEl = document.getElementById("overall");
  const listEl = document.getElementById("progress-list");

  try {
    const progress = await apiRequest("/progress");
    const { overall, target } = progress;

    overallEl.innerHTML = `
      <div class="overall-card">
        <div class="progress-row-head">
          <div>
            <div class="muted">Overall accuracy</div>
            <div class="value">${overall.accuracy === null ? "—" : overall.accuracy + "%"}</div>
            <div class="muted">${overall.correct} correct out of ${overall.attempts} attempts</div>
          </div>
          <div>${statusPillHtml(overall.accuracy, target)}</div>
        </div>
        ${progressBarHtml(overall.accuracy, target)}
      </div>`;

    if (progress.lessons.length === 0) {
      listEl.innerHTML = '<div class="empty-state">No lessons yet.</div>';
      return;
    }

    listEl.innerHTML = progress.lessons
      .map(
        (item) => `
        <div class="progress-row">
          <div class="progress-row-head">
            <div><strong>${escapeHtml(item.title)}</strong> ${levelBadgeHtml(item.level)}</div>
            <div>
              <span class="muted">${item.accuracy === null ? "No attempts yet" : `${item.accuracy}% · ${item.correct}/${item.attempts}`}</span>
              ${statusPillHtml(item.accuracy, target)}
            </div>
          </div>
          ${progressBarHtml(item.accuracy, target)}
        </div>`
      )
      .join("");
  } catch (error) {
    showError(overallEl, error);
    listEl.innerHTML = "";
  }
}

loadProgress();
