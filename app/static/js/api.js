/*
 * Shared helpers used by every page.
 *
 * apiRequest() is the ONE place the frontend talks to Flask. It wraps fetch(),
 * sends/receives JSON and turns error responses into readable messages.
 */

const API_BASE = "/api";

async function apiRequest(path, options = {}) {
  const fetchOptions = {
    method: options.method || "GET",
    headers: { Accept: "application/json" },
  };
  if (options.body !== undefined) {
    fetchOptions.headers["Content-Type"] = "application/json";
    fetchOptions.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(API_BASE + path, fetchOptions);
  } catch (networkError) {
    throw new Error("Could not reach the server. Is Flask running?");
  }

  let data = null;
  try {
    data = await response.json();
  } catch (parseError) {
    // Some errors (for example a crashed server) may not return JSON.
  }

  if (!response.ok) {
    let message = (data && data.error) || `Request failed with status ${response.status}.`;
    if (data && data.details) {
      const details = Object.entries(data.details).map(([field, msg]) => `${field}: ${msg}`);
      message += " " + details.join(" ");
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

/* Escape text before inserting it into HTML, so content can't inject markup. */
function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function showError(container, error) {
  container.innerHTML = `<div class="error-box" role="alert"><strong>Something went wrong.</strong> ${escapeHtml(error.message)}</div>`;
}

function showLoading(container, text) {
  container.innerHTML = `<p class="loading">${escapeHtml(text || "Loading…")}</p>`;
}

/* Progress bar with a marker at the target (e.g. 80%). accuracy may be null. */
function progressBarHtml(accuracy, target) {
  const width = accuracy === null ? 0 : Math.min(accuracy, 100);
  const onTarget = accuracy !== null && accuracy >= target;
  const label = accuracy === null ? "No attempts yet" : `${accuracy}% accuracy (target ${target}%)`;
  return `
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"
         aria-valuenow="${width}" aria-label="${escapeHtml(label)}">
      <div class="progress-fill ${onTarget ? "on-target" : ""}" style="width: ${width}%"></div>
      <div class="progress-target" style="left: ${target}%" title="Target ${target}%"></div>
    </div>`;
}

function statusPillHtml(accuracy, target) {
  if (accuracy === null) return '<span class="status-pill none">Not started</span>';
  if (accuracy >= target) return '<span class="status-pill ok">On target</span>';
  return '<span class="status-pill below">Keep practicing</span>';
}

function levelBadgeHtml(level) {
  return `<span class="badge ${level === "A2" ? "badge-a2" : ""}">${escapeHtml(level)}</span>`;
}

/* Mobile navigation toggle */
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
});
