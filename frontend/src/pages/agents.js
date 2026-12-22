import { api } from '../services/api.js';
import { esc, on } from '../utils/dom.js';
import { timeAgo, titleCase } from '../utils/format.js';
import { emptyState, errorState, icon, loadingCards, toast, toolChips } from '../components/ui.js';

function agentCard(agent, ctx, { template = false } = {}) {
  return `
    <article class="card agent-card">
      <div class="card-top">
        <div class="agent-avatar">${icon(agent.icon || 'bot', 22)}</div>
        <div>
          <h3>${esc(agent.name)}</h3>
          <span class="chip ${template ? 'accent' : ''}">${template ? esc(agent.category || 'Template') : `${esc(titleCase(agent.tone))} tone`}</span>
        </div>
      </div>
      <p class="goal">${esc(agent.goal)}</p>
      ${toolChips(agent.tools, ctx.toolNames)}
      <div class="card-meta">
        ${template
          ? '<span>Ready to clone &amp; customise</span>'
          : `<span>${agent.runCount ?? 0} run(s)</span><span>Created ${timeAgo(agent.createdAt)}</span>`}
      </div>
      <div class="card-actions">
        ${template
          ? `<button class="btn primary small" data-clone="${esc(agent.id)}">${icon('copy', 15)} Use template</button>
             <button class="btn small" data-run-template="${esc(agent.id)}">${icon('play', 15)} Try it</button>`
          : `<button class="btn primary small" data-run-agent="${esc(agent.id)}">${icon('play', 15)} Run</button>
             <button class="btn small" data-edit="${esc(agent.id)}">${icon('edit', 15)} Edit</button>
             <button class="btn small danger" data-delete="${esc(agent.id)}" data-name="${esc(agent.name)}">${icon('trash', 15)} Delete</button>`}
      </div>
    </article>`;
}

export async function renderAgents(container, ctx) {
  container.innerHTML = loadingCards(6);
  let templates; let agents;
  try {
    [templates, agents] = await Promise.all([api.listTemplates(), api.listAgents()]);
  } catch (err) {
    container.innerHTML = errorState(err.message);
    return;
  }

  container.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h3>Agent templates</h3>
      <p>Start from a proven setup — clone it, then make it yours.</p>
    </div>
    <div class="grid-cards">${templates.map((t) => agentCard(t, ctx, { template: true })).join('')}</div>

    <div class="section-head">
      <h3>My agents</h3>
      <p>${agents.length} custom agent(s)</p>
      <span class="spacer"><a class="btn primary small" href="#/builder">${icon('plus', 15)} New agent</a></span>
    </div>
    ${agents.length
      ? `<div class="grid-cards">${agents.map((a) => agentCard(a, ctx)).join('')}</div>`
      : emptyState('No agents yet', 'Clone a template above or build a custom agent from scratch.',
          '<a class="btn primary small" href="#/builder">Build an agent</a>')}`;

  on(container, 'click', '[data-clone]', async (e, el) => {
    el.disabled = true;
    try {
      const agent = await api.cloneTemplate(el.dataset.clone);
      toast(`"${agent.name}" added to your agents.`);
      renderAgents(container, ctx);
    } catch (err) { toast(err.message, 'error'); el.disabled = false; }
  });
  on(container, 'click', '[data-run-template]', (e, el) => ctx.navigate(`run?agent=${el.dataset.runTemplate}`));
  on(container, 'click', '[data-run-agent]', (e, el) => ctx.navigate(`run?agent=${el.dataset.runAgent}`));
  on(container, 'click', '[data-edit]', (e, el) => ctx.navigate(`builder?edit=${el.dataset.edit}`));
  on(container, 'click', '[data-delete]', async (e, el) => {
    if (!confirm(`Delete agent "${el.dataset.name}"? Its run history stays.`)) return;
    try {
      await api.deleteAgent(el.dataset.delete);
      toast('Agent deleted.');
      renderAgents(container, ctx);
    } catch (err) { toast(err.message, 'error'); }
  });
}
