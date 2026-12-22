import { api } from '../services/api.js';
import { esc, on } from '../utils/dom.js';
import { formatDuration, timeAgo, truncate } from '../utils/format.js';
import { emptyState, errorState, icon, loadingCards, statusBadge } from '../components/ui.js';
import { animateBars, barChart } from '../components/charts.js';

export async function renderDashboard(container, ctx) {
  container.innerHTML = loadingCards(4);
  let stats;
  try {
    stats = await api.stats();
  } catch (err) {
    container.innerHTML = errorState(err.message);
    return;
  }

  const recent = stats.recentRuns.length
    ? `<div class="table-wrap"><table>
        <thead><tr><th>Goal</th><th>Agent</th><th>Status</th><th>Time</th><th>When</th></tr></thead>
        <tbody>${stats.recentRuns.map((run) => `
          <tr>
            <td><a href="#/history" data-run-link="${esc(run.id)}">${esc(truncate(run.goal, 64))}</a></td>
            <td>${esc(run.agentName)}</td>
            <td>${statusBadge(run.status)}</td>
            <td>${formatDuration(run.durationMs)}</td>
            <td>${timeAgo(run.createdAt)}</td>
          </tr>`).join('')}
        </tbody></table></div>`
    : emptyState('No runs yet', 'Run an agent and its step-by-step trace will appear here.',
        '<a class="btn primary small" href="#/run">Run your first agent</a>');

  container.innerHTML = `
    <div class="stat-grid">
      <div class="card stat-card"><div class="stat-label">Agents</div>
        <div class="stat-value">${stats.totalAgents}</div>
        <div class="stat-note">${stats.totalTemplates} templates ready to clone</div></div>
      <div class="card stat-card"><div class="stat-label">Total runs</div>
        <div class="stat-value">${stats.totalRuns}</div>
        <div class="stat-note">${stats.totalSteps} tool calls executed</div></div>
      <div class="card stat-card"><div class="stat-label">Success rate</div>
        <div class="stat-value">${stats.successRate}%</div>
        <div class="stat-note">${stats.completedRuns} completed · ${stats.partialRuns} partial · ${stats.failedRuns} failed</div></div>
      <div class="card stat-card"><div class="stat-label">Avg. run time</div>
        <div class="stat-value">${formatDuration(stats.avgDurationMs)}</div>
        <div class="stat-note">${stats.mode === 'demo' ? 'Offline Demo Mode — local tools' : `Live AI via ${esc(stats.provider)}`}</div></div>
    </div>

    <div class="two-col">
      <section class="card">
        <h3>Recent runs</h3>
        <p class="muted" style="margin-bottom:12px">Latest agent executions with their status.</p>
        ${recent}
      </section>
      <div style="display:grid;gap:20px">
        <section class="card">
          <h3>Popular tools</h3>
          <p class="muted" style="margin-bottom:10px">How often each local tool has been called.</p>
          ${barChart(stats.popularTools)}
        </section>
        <section class="card">
          <h3>Quick start</h3>
          <p class="muted" style="margin-bottom:14px">Clone a template, tweak its tools, then give it a goal and watch every step.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <a class="btn primary" href="#/agents">${icon('bot', 16)} Browse agents</a>
            <a class="btn" href="#/builder">${icon('plus', 16)} Build an agent</a>
            <a class="btn" href="#/run">${icon('play', 16)} Run an agent</a>
          </div>
        </section>
      </div>
    </div>`;

  animateBars(container);
  on(container, 'click', '[data-run-link]', (e, el) => {
    e.preventDefault();
    ctx.openRun(el.dataset.runLink);
  });
}
