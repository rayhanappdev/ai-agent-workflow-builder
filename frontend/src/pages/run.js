import { api } from '../services/api.js';
import { $, esc } from '../utils/dom.js';
import { errorState, finalAnswerHtml, icon, runStepsHtml, toast, toolChips } from '../components/ui.js';

const EXAMPLES = [
  'Plan my database exam preparation for the next 7 days, deadline is next Friday',
  'I earn 45000 taka and spend 1250 * 12 + 500 on rent yearly. Plan my savings',
  'Help me apply for a network engineer job and prepare for the interview in 5 days',
  'Plan a week of cartoon video content for Facebook and YouTube',
];

/** Run page: pick an agent, give a goal, watch the step trace. */
export async function renderRun(container, ctx, preselectedId = null) {
  container.innerHTML = '<div class="skeleton" style="min-height:360px"></div>';
  let agents; let templates;
  try {
    [agents, templates] = await Promise.all([api.listAgents(), api.listTemplates()]);
  } catch (err) {
    container.innerHTML = errorState(err.message);
    return;
  }
  const all = [...agents, ...templates];
  const preselected = all.find((a) => a.id === preselectedId) || all[0];

  container.innerHTML = `
    <div class="two-col" style="grid-template-columns:1fr 1.35fr">
      <section class="card">
        <h3>Run an agent</h3>
        <p class="muted" style="margin-bottom:18px">
          ${ctx.health?.demoMode
            ? 'Offline Demo Mode — local tools, no API key. The agent plans, calls real tools and composes its answer from their output.'
            : 'Live AI Mode — local tools run first, then the model polishes the answer.'}
        </p>
        <form id="run-form" class="form-grid">
          <label class="field">Agent
            <select name="agentId" id="agent-select">
              ${agents.length ? `<optgroup label="My agents">${agents.map((a) => `<option value="${esc(a.id)}" ${a.id === preselected?.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</optgroup>` : ''}
              <optgroup label="Templates">${templates.map((t) => `<option value="${esc(t.id)}" ${t.id === preselected?.id ? 'selected' : ''}>${esc(t.name)} (template)</option>`).join('')}</optgroup>
            </select>
          </label>
          <div id="agent-tools"></div>
          <label class="field">Goal
            <span class="hint">Numbers, dates and long text are detected automatically and routed to the right tools.</span>
            <textarea name="goal" id="goal-input" maxlength="5000" required
              placeholder="e.g. Plan my exam preparation, I have 7 days and a budget of 3000 / 4 taka per week"></textarea>
          </label>
          <label class="field">Extra text to analyse (optional)
            <span class="hint">Paste notes or an article — the summarizer and keyword tools will use it.</span>
            <textarea name="input" maxlength="20000" placeholder="Paste a paragraph or more…"></textarea>
          </label>
          <div>
            <p class="muted" style="font-size:0.83rem;margin-bottom:8px">Try an example:</p>
            <div class="example-goals">
              ${EXAMPLES.map((ex, i) => `<button type="button" data-example="${i}">${esc(ex.slice(0, 52))}…</button>`).join('')}
            </div>
          </div>
          <button type="submit" class="btn primary" id="run-btn">${icon('play', 16)} Run agent</button>
        </form>
      </section>
      <section class="card" id="run-output">
        <h3>Execution trace</h3>
        <p class="muted">The plan, every tool call and the final answer will appear here step by step.</p>
        <div style="margin-top:22px;text-align:center;color:var(--faint)">${icon('spark', 40)}</div>
      </section>
    </div>`;

  const select = $('#agent-select', container);
  const showTools = () => {
    const agent = all.find((a) => a.id === select.value);
    $('#agent-tools', container).innerHTML = agent
      ? `<p class="muted" style="font-size:0.83rem;margin-bottom:7px">${esc(agent.goal)}</p>${toolChips(agent.tools, ctx.toolNames)}`
      : '';
  };
  select.addEventListener('change', showTools);
  showTools();

  container.querySelectorAll('[data-example]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('#goal-input', container).value = EXAMPLES[Number(btn.dataset.example)];
      $('#goal-input', container).focus();
    });
  });

  $('#run-form', container).addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const goal = form.goal.value.trim();
    if (goal.length < 3) return toast('Write a goal for the agent first.', 'error');
    const btn = $('#run-btn', container);
    const output = $('#run-output', container);
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Agent is working…';
    output.innerHTML = `
      <h3>Execution trace</h3>
      <div class="running-note"><span class="spinner"></span>
        Planning the workflow and calling tools…</div>`;
    try {
      const run = await api.createRun({
        agentId: select.value,
        goal,
        input: form.input.value.trim() || undefined,
      });
      output.innerHTML = `
        <h3>${esc(run.agentName)} — execution trace</h3>
        <p class="muted" style="margin-bottom:14px">Goal: ${esc(run.goal)}</p>
        ${runStepsHtml(run)}
        ${finalAnswerHtml(run)}
        <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn small" href="#/history">${icon('history', 15)} View run history</a>
          <button class="btn small" id="copy-answer">${icon('copy', 15)} Copy answer</button>
        </div>`;
      $('#copy-answer', output)?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(run.finalAnswer);
          toast('Final answer copied.');
        } catch { toast('Copy failed — select the text manually.', 'error'); }
      });
      toast(`Run ${run.status} in ${run.durationMs} ms.`);
    } catch (err) {
      output.innerHTML = `<h3>Execution trace</h3>${errorState(err.message)}`;
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = `${icon('play', 16)} Run agent`;
    }
  });
}
