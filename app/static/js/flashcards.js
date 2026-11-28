/* Flashcards: flip between Spanish and English, move with buttons or arrow keys. */

const state = { cards: [], index: 0, flipped: false };

const area = document.getElementById("flashcard-area");
const lessonFilter = document.getElementById("lesson-filter");
const englishFirst = document.getElementById("english-first");

async function init() {
  try {
    const lessons = await apiRequest("/lessons");
    lessons.forEach((lesson) => {
      lessonFilter.insertAdjacentHTML("beforeend", `<option value="${lesson.id}">${escapeHtml(lesson.title)}</option>`);
    });

    // Support links like /flashcards?lesson_id=3 from other pages.
    const fromUrl = new URLSearchParams(window.location.search).get("lesson_id");
    if (fromUrl) lessonFilter.value = fromUrl;

    await loadCards();
  } catch (error) {
    showError(area, error);
  }
}

async function loadCards() {
  showLoading(area, "Loading vocabulary…");
  const lessonId = lessonFilter.value;
  try {
    state.cards = await apiRequest(lessonId ? `/vocabulary?lesson_id=${lessonId}` : "/vocabulary");
    state.index = 0;
    state.flipped = false;
    render();
  } catch (error) {
    showError(area, error);
  }
}

function render() {
  if (state.cards.length === 0) {
    area.innerHTML = '<div class="empty-state">No vocabulary for this lesson yet. Add words on the <a href="/manage">Manage</a> page.</div>';
    return;
  }
  const card = state.cards[state.index];
  const showEnglish = englishFirst.checked;
  const front = showEnglish ? card.english : card.spanish;
  const back = showEnglish ? card.spanish : card.english;
  const gender = card.gender ? `<span class="badge badge-${card.gender}">${escapeHtml(card.gender)}</span>` : "";

  area.innerHTML = `
    <div class="flashcard-wrap">
      <button type="button" class="flashcard ${state.flipped ? "flipped" : ""}" id="flashcard"
              aria-label="Flashcard. Activate to flip.">
        <div class="flashcard-inner">
          <div class="flashcard-face flashcard-front">
            <span class="flashcard-hint">${showEnglish ? "English" : "Español"}</span>
            <span class="flashcard-word">${escapeHtml(front)}</span>
            ${showEnglish ? "" : gender}
            <span class="flashcard-hint">Click to flip</span>
          </div>
          <div class="flashcard-face flashcard-back">
            <span class="flashcard-hint">${showEnglish ? "Español" : "English"}</span>
            <span class="flashcard-word">${escapeHtml(back)}</span>
            ${showEnglish ? gender : ""}
            ${card.example ? `<span class="flashcard-example">“${escapeHtml(card.example)}”</span>` : ""}
          </div>
        </div>
      </button>
      <div class="flashcard-controls">
        <button type="button" class="btn btn-secondary" id="prev-btn" ${state.index === 0 ? "disabled" : ""}>← Previous</button>
        <span aria-live="polite">${state.index + 1} / ${state.cards.length}</span>
        <button type="button" class="btn btn-secondary" id="next-btn" ${state.index === state.cards.length - 1 ? "disabled" : ""}>Next →</button>
      </div>
      <p class="muted">${escapeHtml(card.lesson_title || "")}</p>
    </div>`;

  document.getElementById("flashcard").addEventListener("click", flip);
  document.getElementById("prev-btn").addEventListener("click", () => move(-1));
  document.getElementById("next-btn").addEventListener("click", () => move(1));
}

function flip() {
  state.flipped = !state.flipped;
  document.getElementById("flashcard").classList.toggle("flipped", state.flipped);
}

function move(step) {
  const next = state.index + step;
  if (next < 0 || next >= state.cards.length) return;
  state.index = next;
  state.flipped = false;
  render();
}

function shuffle() {
  // Fisher–Yates shuffle
  for (let i = state.cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [state.cards[i], state.cards[j]] = [state.cards[j], state.cards[i]];
  }
  state.index = 0;
  state.flipped = false;
  render();
}

document.addEventListener("keydown", (event) => {
  if (["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName) || state.cards.length === 0) return;
  if (event.key === "ArrowRight") move(1);
  if (event.key === "ArrowLeft") move(-1);
  if (event.key === " " && event.target.id !== "flashcard") {
    event.preventDefault();
    flip();
  }
});

lessonFilter.addEventListener("change", loadCards);
englishFirst.addEventListener("change", () => {
  state.flipped = false;
  render();
});
document.getElementById("shuffle-btn").addEventListener("click", shuffle);

init();
