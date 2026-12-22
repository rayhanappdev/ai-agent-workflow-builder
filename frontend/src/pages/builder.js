import { api } from '../services/api.js';
import { $, $$, esc, on } from '../utils/dom.js';
import { errorState, icon, toast, TOOL_ICONS } from '../components/ui.js';

const TONES = ['friendly', 'professional', 'concise', 'motivational', 'formal'];

/** Create / edit agent form. `editId` null = create mode. */
export async function renderBuilder(container, ctx, editId = null) {
  container.innerHTML = '<div class="skeleton" style="min-height:420px"></div>';
  let tools; let agent = null;
  try {
    tools = await api.listTools();
    if (editId) agent = await api.getAgent(editId);
  } catch (err) {
    container.innerHTML = errorState(err.message);
    return;
  }

  const selected = new Set(agent ? agent.tools : tools.map((t) => t.id));
  container.innerHTML = `
    <div class="card" style="max-width:860px">
      <h3>${agent ? `Edit agent — ${esc(agent.name)}` : 'Build a custom agent'}</h3>
      <p class="muted" style="margin-bottom:20px">Name it, give it a goal and instructions, choose its tone and the tools it may call. It runs fully offline with local tools.</p>
      <form id="agent-form" class="form-grid" novalidate>
        <div class="form-row">
          <label class="field">Agent name
            <input type="text" name="name" maxlength="80" required
              placeholder="e.g. Exam Coach" value="${esc(agent?.name || '')}" />
          </label>
          <label class="field">Tone
            <select name="tone">
              ${TONES.map((tone) => `<option value="${tone}" ${agent?.tone === tone ? 'selected' : ''}>${tone[0].toUpperCase() + tone.slice(1)}</option>`).join('')}
            </select>
          </label>
        </div>
        <label class="field">Goal
          <span class="hint">What is this agent for? One or two sentences.</span>
          <textarea name="goal" maxlength="500" required
            placeholder="e.g. Help me prepare for CSE exams with a realistic study plan and note summaries.">${esc(agent?.goal || '')}</textarea>
        </label>
        <label class="field">Instructions
          <span class="hint">How should it work? (Used by the live AI mode, shown for reference in demo mode.)</span>
          <textarea name="instructions" maxlength="2000"
            placeholder="e.g. Always break the goal into steps first. Keep answers short and practical.">${esc(agent?.instructions || '')}</textarea>
        </label>
        <div>
          <p style="font-weight:600;font-size:0.88rem;margin-bottom:8px">Allowed tools</p>
          <div class="tool-picker">
            ${tools.map((tool) => `
              <label class="tool-option ${selected.has(tool.id) ? 'checked' : ''}">
                <input type="checkbox" name="tools" value="${esc(tool.id)}" ${selected.has(tool.id) ? 'checked' : ''} />
                <span><strong>${icon(TOOL_ICONS[tool.id], 15)} ${esc(tool.name)}</strong>
                <span>${esc(tool.description)}</span></span>
              </label>`).join('')}
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button type="submit" class="btn primary" id="save-btn">
            ${icon('check', 16)} ${agent ? 'Save changes' : 'Create agent'}
          </button>
          <a class="btn ghost" href="#/agents">Cancel</a>
        </div>
      </form>
    </div>`;

  on(container, 'change', 'input[name="tools"]', (e, el) => {
    el.closest('.tool-option').classList.toggle('checked', el.checked);
  });

  $('#agent-form', container).addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = {
      name: form.name.value.trim(),
      goal: form.goal.value.trim(),
      instructions: form.instructions.value.trim(),
      tone: form.tone.value,
      tools: $$('input[name="tools"]:checked', form).map((input) => input.value),
    };
    if (payload.name.length < 2) return toast('Give the agent a name (at least 2 characters).', 'error');
    if (payload.goal.length < 5) return toast('Describe the agent goal in a sentence.', 'error');
    if (payload.tools.length === 0) return toast('Select at least one tool for the agent.', 'error');

    const btn = $('#save-btn', container);
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Saving…';
    try {
      const saved = agent
        ? await api.updateAgent(agent.id, payload)
        : await api.createAgent(payload);
      toast(agent ? 'Agent updated.' : `Agent "${saved.name}" created.`);
      ctx.navigate('agents');
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
      btn.innerHTML = `${icon('check', 16)} ${agent ? 'Save changes' : 'Create agent'}`;
    }
  });
}
