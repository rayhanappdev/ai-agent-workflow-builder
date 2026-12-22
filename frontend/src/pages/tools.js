import { api } from '../services/api.js';
import { esc, on } from '../utils/dom.js';
import { formatDuration } from '../utils/format.js';
import { errorState, icon, loadingCards, toast, TOOL_ICONS } from '../components/ui.js';

/** Tool playground: run every registered tool directly. */
export async function renderTools(container) {
  container.innerHTML = loadingCards(5);
  let tools;
  try {
    tools = await api.listTools();
  } catch (err) {
    container.innerHTML = errorState(err.message);
    return;
  }

  container.innerHTML = `
    <p class="muted" style="margin-bottom:18px;max-width:760px">
      These are the real local tools agents can call. They run deterministically on the
      server — no API key, no network. Try each one directly:
    </p>
    <div class="grid-cards" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr))">
      ${tools.map((tool) => {
        const exampleValue = Object.values(tool.example || {})[0] || '';
        return `
        <article class="card agent-card" data-tool-card="${esc(tool.id)}">
          <div class="card-top">
            <div class="agent-avatar">${icon(TOOL_ICONS[tool.id] || 'wrench', 22)}</div>
            <div><h3>${esc(tool.name)}</h3><span class="chip">${esc(tool.category)}</span></div>
          </div>
          <p class="goal">${esc(tool.description)}</p>
          <label class="field">Input
            <span class="hint">${esc(tool.inputHint)}</span>
            <textarea data-tool-input rows="3">${esc(exampleValue)}</textarea>
          </label>
          <div class="card-actions">
            <button class="btn primary small" data-execute="${esc(tool.id)}">${icon('play', 15)} Execute</button>
          </div>
          <div data-tool-output></div>
        </article>`;
      }).join('')}
    </div>`;

  const INPUT_FIELD = {
    calculator: 'expression',
    task_planner: 'goal',
    summarizer: 'text',
    keyword_extractor: 'text',
    datetime: 'query',
  };

  on(container, 'click', '[data-execute]', async (e, btn) => {
    const card = btn.closest('[data-tool-card]');
    const toolId = btn.dataset.execute;
    const value = card.querySelector('[data-tool-input]').value.trim();
    const outputEl = card.querySelector('[data-tool-output]');
    if (!value) return toast('Enter some input first.', 'error');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Running…';
    try {
      const result = await api.executeTool(toolId, { [INPUT_FIELD[toolId] || 'text']: value });
      outputEl.innerHTML = `
        <p class="muted" style="font-size:0.8rem;margin:4px 0 6px">Result · ${formatDuration(result.durationMs)}</p>
        <pre style="white-space:pre-wrap;word-break:break-word;font-family:var(--mono);font-size:0.8rem;background:var(--input-bg);border:1px solid var(--border);border-radius:var(--radius-sm);padding:11px 13px">${esc(JSON.stringify(result.output, null, 2))}</pre>`;
    } catch (err) {
      outputEl.innerHTML = `<p style="color:var(--danger);font-size:0.88rem">${esc(err.message)}</p>`;
    } finally {
      btn.disabled = false;
      btn.innerHTML = `${icon('play', 15)} Execute`;
    }
  });
}
