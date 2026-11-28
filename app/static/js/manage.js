/*
 * Manage page: CRUD forms for lessons, vocabulary and questions.
 *
 *   Create -> POST   /api/<resource>
 *   Read   -> GET    /api/<resource>
 *   Update -> PUT    /api/<resource>/<id>
 *   Delete -> DELETE /api/<resource>/<id>
 *
 * Each resource is described by a small config object, and the same
 * setupResource() function wires up its form and table.
 */

const messageEl = document.getElementById("manage-message");
let lessonsCache = [];

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = `form-message ${type || ""}`;
}

function rowActions(id) {
  return `<div class="row-actions">
    <button type="button" class="btn btn-secondary btn-small" data-action="edit" data-id="${id}">Edit</button>
    <button type="button" class="btn btn-danger btn-small" data-action="delete" data-id="${id}">Delete</button>
  </div>`;
}

function emptyToNull(value) {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

const resources = {
  lessons: {
    label: "lesson",
    endpoint: "/lessons",
    form: document.getElementById("lesson-form"),
    rows: document.getElementById("lesson-rows"),
    columns: 6,
    row: (l) => `<td>${l.position}</td><td>${escapeHtml(l.title)}</td><td>${levelBadgeHtml(l.level)}</td>
                 <td>${l.vocabulary_count}</td><td>${l.question_count}</td><td>${rowActions(l.id)}</td>`,
    fill: (form, l) => {
      form.elements.title.value = l.title;
      form.elements.level.value = l.level;
      form.elements.position.value = l.position;
      form.elements.description.value = l.description;
    },
    payload: (form) => ({
      title: form.elements.title.value,
      level: form.elements.level.value,
      position: form.elements.position.value === "" ? 0 : Number(form.elements.position.value),
      description: form.elements.description.value,
    }),
  },
  vocabulary: {
    label: "word",
    endpoint: "/vocabulary",
    form: document.getElementById("vocabulary-form"),
    rows: document.getElementById("vocabulary-rows"),
    filter: document.getElementById("vocabulary-filter"),
    columns: 5,
    row: (w) => `<td>${escapeHtml(w.spanish)}</td><td>${escapeHtml(w.english)}</td>
                 <td>${w.gender ? `<span class="badge badge-${w.gender}">${w.gender}</span>` : "—"}</td>
                 <td>${escapeHtml(w.lesson_title)}</td><td>${rowActions(w.id)}</td>`,
    fill: (form, w) => {
      form.elements.lesson_id.value = w.lesson_id;
      form.elements.spanish.value = w.spanish;
      form.elements.english.value = w.english;
      form.elements.gender.value = w.gender || "";
      form.elements.example.value = w.example || "";
    },
    payload: (form) => ({
      lesson_id: Number(form.elements.lesson_id.value),
      spanish: form.elements.spanish.value,
      english: form.elements.english.value,
      gender: form.elements.gender.value || null,
      example: emptyToNull(form.elements.example.value),
    }),
  },
  questions: {
    label: "question",
    endpoint: "/questions",
    form: document.getElementById("question-form"),
    rows: document.getElementById("question-rows"),
    filter: document.getElementById("question-filter"),
    columns: 5,
    row: (q) => `<td>${escapeHtml(q.prompt)}</td><td>${escapeHtml(q.correct_answer)}</td>
                 <td>${escapeHtml(q.question_type.replaceAll("_", " "))}</td>
                 <td>${escapeHtml(q.lesson_title)}</td><td>${rowActions(q.id)}</td>`,
    fill: (form, q) => {
      form.elements.lesson_id.value = q.lesson_id;
      form.elements.question_type.value = q.question_type;
      form.elements.prompt.value = q.prompt;
      form.elements.correct_answer.value = q.correct_answer;
      form.elements.accepted_answers.value = (q.accepted_answers || []).join("\n");
      form.elements.explanation_en.value = q.explanation_en;
      form.elements.explanation_es.value = q.explanation_es;
    },
    payload: (form) => ({
      lesson_id: Number(form.elements.lesson_id.value),
      question_type: form.elements.question_type.value,
      prompt: form.elements.prompt.value,
      correct_answer: form.elements.correct_answer.value,
      accepted_answers: form.elements.accepted_answers.value.split("\n").map((a) => a.trim()).filter(Boolean),
      explanation_en: form.elements.explanation_en.value,
      explanation_es: form.elements.explanation_es.value,
    }),
  },
};

async function loadRows(resource) {
  const { rows, columns, filter, endpoint } = resource;
  rows.innerHTML = `<tr><td colspan="${columns}" class="loading">Loading…</td></tr>`;
  try {
    const query = filter && filter.value ? `?lesson_id=${filter.value}` : "";
    resource.items = await apiRequest(endpoint + query);
    rows.innerHTML = resource.items.length
      ? resource.items.map((item) => `<tr>${resource.row(item)}</tr>`).join("")
      : `<tr><td colspan="${columns}" class="muted">Nothing here yet.</td></tr>`;
  } catch (error) {
    rows.innerHTML = `<tr><td colspan="${columns}"><div class="error-box">${escapeHtml(error.message)}</div></td></tr>`;
  }
}

function resetForm(resource) {
  const { form, label } = resource;
  form.reset();
  form.elements.id.value = "";
  form.querySelector(".form-title").textContent = `Add a ${label}`;
  form.querySelector(".cancel-edit").hidden = true;
}

function setupResource(resource) {
  const { form, rows, filter, endpoint, label } = resource;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const id = form.elements.id.value;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      if (id) {
        await apiRequest(`${endpoint}/${id}`, { method: "PUT", body: resource.payload(form) });
        showMessage(`Updated ${label} ${id}.`, "success");
      } else {
        const created = await apiRequest(endpoint, { method: "POST", body: resource.payload(form) });
        showMessage(`Created ${label} ${created.id}.`, "success");
      }
      resetForm(resource);
      await refreshAll();
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      submit.disabled = false;
    }
  });

  form.querySelector(".cancel-edit").addEventListener("click", () => resetForm(resource));

  // One click listener on the table handles every Edit/Delete button (event delegation).
  rows.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = Number(button.dataset.id);
    const item = (resource.items || []).find((i) => i.id === id);

    if (button.dataset.action === "edit" && item) {
      resource.fill(form, item);
      form.elements.id.value = id;
      form.querySelector(".form-title").textContent = `Edit ${label} ${id}`;
      form.querySelector(".cancel-edit").hidden = false;
      form.scrollIntoView({ behavior: "smooth" });
    }

    if (button.dataset.action === "delete") {
      const warning = label === "lesson"
        ? "Delete this lesson? Its vocabulary, questions and saved attempts will also be deleted."
        : label === "question"
          ? "Delete this question? Its saved attempts will also be deleted."
          : "Delete this word?";
      if (!window.confirm(warning)) return;
      try {
        await apiRequest(`${endpoint}/${id}`, { method: "DELETE" });
        showMessage(`Deleted ${label} ${id}.`, "success");
        if (form.elements.id.value === String(id)) resetForm(resource);
        await refreshAll();
      } catch (error) {
        showMessage(error.message, "error");
      }
    }
  });

  if (filter) filter.addEventListener("change", () => loadRows(resource));
}

/* Fill every lesson <select> on the page with the current lessons. */
function populateLessonSelects() {
  document.querySelectorAll(".lesson-select").forEach((select) => {
    const previous = select.value;
    const includeAll = select.dataset.includeAll === "true";
    select.innerHTML =
      (includeAll ? '<option value="">All lessons</option>' : "") +
      lessonsCache.map((l) => `<option value="${l.id}">${escapeHtml(l.title)}</option>`).join("");
    if ([...select.options].some((o) => o.value === previous)) select.value = previous;
  });
}

async function refreshAll() {
  await loadRows(resources.lessons);
  lessonsCache = resources.lessons.items || [];
  populateLessonSelects();
  await Promise.all([loadRows(resources.vocabulary), loadRows(resources.questions)]);
}

function setupTabs() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => {
        t.classList.toggle("active", t === tab);
        t.setAttribute("aria-selected", String(t === tab));
      });
      document.querySelectorAll(".tab-panel").forEach((panel) => {
        panel.hidden = panel.id !== `panel-${tab.dataset.tab}`;
      });
      showMessage("");
    });
  });
}

async function init() {
  setupTabs();
  Object.values(resources).forEach(setupResource);
  try {
    const options = await apiRequest("/options");
    document.getElementById("question-type-select").innerHTML = options.question_types
      .map((t) => `<option value="${t}">${t.replaceAll("_", " ")}</option>`)
      .join("");
  } catch (error) {
    showMessage(error.message, "error");
  }
  await refreshAll();
}

init();
