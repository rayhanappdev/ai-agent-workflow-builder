import { api } from '../services/api.js';
import { esc, on } from '../utils/dom.js';
import { formatDate, formatDuration, timeAgo, truncate } from '../utils/format.js';
import {
  emptyState, errorState, finalAnswerHtml, icon, loadingCards,
  openModal, runStepsHtml, statusBadge, toast,
} from '../components/ui.js';

/** Open one run's full trace in a modal (also used from the dashboard). */
export async function openRunModal(runId) {
  openModal('Run details', '<div class="running-note"><span class="spinner"></span> Loading run…</div>');
  try {
    const run = await api.getRun(runId);
    openModal(`${run.agentName} — run details`, `
      <p class="muted" style="margin-bottom:6px"><strong style="color:var(--text)">Goal:</strong> ${esc(run.goal)}</p>
      <p class="muted" style="margin-bottom:16px">${formatDate(run.createdAt)} · ${run.steps.length} step(s)</p>
      ${runStepsHtml(run)}
      ${finalAnswerHtml(run)}`);
  } catch (err) {
    openModal('Run details', errorState(err.message));
  }
}

export async function renderHistory(container) {
  container.innerHTML = loadingCards(3);
  let runs;
  try {
    runs = await api.listRuns();
  } catch (err) {
    container.innerHTML = errorState(err.message);
    return;
  }

  if (!runs.length) {
    container.innerHTML = emptyState('No runs yet',
      'Every agent run is saved here with its plan, tool calls, status and duration.',
      '<a class="btn primary small" href="#/run">Run an agent</a>');
    return;
  }

  container.innerHTML = `
    <section class="card">
      <h3>Run history</h3>
      <p class="muted" style="margin-bottom:12px">${runs.length} run(s), newest first. Click a goal to see the full step trace.</p>
      <div class="table-wrap"><table>
        <thead><tr><th>Goal</th><th>Agent</th><th>Status</th><th>Steps</th><th>Duration</th><th>Mode</th><th>When</th><th></th></tr></thead>
        <tbody>
          ${runs.map((run) => `
            <tr>
              <td><a href="#" data-open-run="${esc(run.id)}">${esc(truncate(run.goal, 58))}</a></td>
              <td>${esc(run.agentName)}</td>
              <td>${statusBadge(run.status)}</td>
              <td>${run.steps.length}</td>
              <td>${formatDuration(run.durationMs)}</td>
              <td><span class="chip">${run.mode === 'demo' ? 'Demo' : 'Live AI'}</span></td>
              <td title="${esc(formatDate(run.createdAt))}">${timeAgo(run.createdAt)}</td>
              <td><button class="icon-btn" data-delete-run="${esc(run.id)}" aria-label="Delete run" style="width:32px;height:32px">${icon('trash', 15)}</button></td>
            </tr>`).join('')}
        </tbody>
      </table></div>
    </section>`;

  on(container, 'click', '[data-open-run]', (e, el) => {
    e.preventDefault();
    openRunModal(el.dataset.openRun);
  });
  on(container, 'click', '[data-delete-run]', async (e, el) => {
    if (!confirm('Delete this run from history?')) return;
    try {
      await api.deleteRun(el.dataset.deleteRun);
      toast('Run deleted.');
      renderHistory(container);
    } catch (err) { toast(err.message, 'error'); }
  });
}
