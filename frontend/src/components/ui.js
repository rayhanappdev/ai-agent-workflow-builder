import { esc } from '../utils/dom.js';
import { formatDuration, titleCase } from '../utils/format.js';

/** Inline SVG icons (stroke style, currentColor). No emoji art anywhere. */
const PATHS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M8 4h8"/><circle cx="9" cy="14" r="1" fill="currentColor"/><circle cx="15" cy="14" r="1" fill="currentColor"/><path d="M9.5 17.5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M7 4.5v15l13-7.5z"/>',
  wrench: '<path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7z"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 1 2.5 6"/><path d="M3.5 12H8M3.5 12l2-4.5M12 7.5V12l3 2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  book: '<path d="M5 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5z"/><path d="M5 17h14M9 7h6"/>',
  briefcase: '<rect x="3" y="7.5" width="18" height="12" rx="2.5"/><path d="M9 7.5V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v1.5M3 13h18"/>',
  megaphone: '<path d="M3 11v3l4 .5V10.5zM7 10.5 19 5v13l-12-3.5M7 14.5V19a1.5 1.5 0 0 0 3 0v-3.8"/>',
  headset: '<path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19a4 4 0 0 1-4 3h-2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.6-4.6"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/>',
  text: '<path d="M5 6h14M5 10h14M5 14h9M5 18h6"/>',
  tag: '<path d="M3.5 12.5v-9h9l8 8-9 9z"/><circle cx="8" cy="8" r="1.4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  edit: '<path d="M16.5 4.5 19.5 7.5 9 18H6v-3z"/><path d="m14.5 6.5 3 3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  alert: '<path d="M12 3.5 22 20H2z"/><path d="M12 10v4.5M12 17.2h.01"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8L19 21.5l-.8-2.2-2.2-.8 2.2-.8z"/>',
};

export function icon(name, size = 19) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || PATHS.bot}</svg>`;
}

export const TOOL_ICONS = {
  calculator: 'calc',
  task_planner: 'list',
  summarizer: 'text',
  keyword_extractor: 'tag',
  datetime: 'clock',
};

export function toast(message, type = 'success') {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = `toast${type === 'error' ? ' error' : ''}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

export function openModal(title, bodyHtml) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-backdrop" data-close-modal>
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head"><h3>${esc(title)}</h3>
          <button class="icon-btn" data-close-modal aria-label="Close">${icon('x', 17)}</button>
        </div>
        ${bodyHtml}
      </div>
    </div>`;
  root.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target === el || el.tagName === 'BUTTON') root.innerHTML = '';
    });
  });
}

export function closeModal() {
  document.getElementById('modal-root').innerHTML = '';
}

export function emptyState(title, message, actionHtml = '') {
  return `<div class="empty">${icon('bot', 36)}<h3>${esc(title)}</h3><p>${esc(message)}</p>${actionHtml}</div>`;
}

export function errorState(message) {
  return `<div class="error-box">${icon('alert', 34)}<h3>Something went wrong</h3><p>${esc(message)}</p>
    <button class="btn small" onclick="location.reload()">Reload page</button></div>`;
}

export function loadingCards(count = 3) {
  return `<div class="grid-cards">${'<div class="skeleton"></div>'.repeat(count)}</div>`;
}

export function statusBadge(status) {
  return `<span class="status ${esc(status)}">${esc(titleCase(status))}</span>`;
}

export function toolChips(tools, toolNames = {}) {
  return `<div class="chips">${tools.map((id) => `<span class="chip">${esc(toolNames[id] || titleCase(id))}</span>`).join('')}</div>`;
}

/** Render the step-by-step trace of an agent run. */
export function runStepsHtml(run) {
  const steps = (run.steps || []).map((step, i) => `
    <div class="step ${step.status === 'failed' ? 'failed' : ''}" style="animation-delay:${i * 140}ms">
      <div class="step-num">${step.status === 'failed' ? icon('x', 15) : step.order}</div>
      <div class="step-body">
        <div class="step-head">
          <strong>${esc(step.title)}</strong>
          <span class="tool-tag">${esc(step.toolName)}</span>
          <span class="dur">${formatDuration(step.durationMs)}</span>
        </div>
        <p class="reason">${esc(step.reason || '')}</p>
        ${step.status === 'failed'
          ? `<p style="color:var(--danger)">${esc(step.error || 'Tool failed')}</p>`
          : `<pre>${esc(summarizeOutput(step))}</pre>
             <details class="raw"><summary>Raw tool input / output</summary>
               <pre>${esc(JSON.stringify({ input: step.input, output: step.output }, null, 2))}</pre>
             </details>`}
      </div>
    </div>`).join('');
  return `<div class="steps">${steps}</div>`;
}

function summarizeOutput(step) {
  const out = step.output || {};
  if (out.summary && step.toolId !== 'task_planner') return out.summary;
  if (step.toolId === 'task_planner' && Array.isArray(out.steps)) {
    return out.steps.map((s) => `${s.order}. ${s.title} (~${s.estimateMinutes} min) — ${s.detail}`).join('\n');
  }
  if (step.toolId === 'keyword_extractor' && out.keywords) {
    return out.keywords.map((k) => `${k.word} (${k.count})`).join(', ');
  }
  return JSON.stringify(out, null, 2);
}

export function finalAnswerHtml(run) {
  return `
    <div class="section-head" style="margin-top:8px">
      <h3>Final answer</h3>
      ${statusBadge(run.status)}
      <span class="chip ${run.mode === 'demo' ? '' : 'accent'}">${run.mode === 'demo' ? 'Offline Demo Mode' : `Live AI (${esc(run.provider)})`}</span>
      <span class="chip">${formatDuration(run.durationMs)}</span>
    </div>
    <div class="answer-box">${esc(run.finalAnswer)}</div>`;
}
