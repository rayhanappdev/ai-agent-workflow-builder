import { api } from './services/api.js';
import { esc } from './utils/dom.js';
import { errorState, icon } from './components/ui.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderAgents } from './pages/agents.js';
import { renderBuilder } from './pages/builder.js';
import { renderRun } from './pages/run.js';
import { renderTools } from './pages/tools.js';
import { renderHistory, openRunModal } from './pages/history.js';

/**
 * AgentDesk BD SPA shell: sidebar layout, hash routing, theme toggle,
 * and a live mode badge (Offline Demo vs Live AI) from /api/health.
 */

const ROUTES = {
  dashboard: { title: 'Dashboard', subtitle: 'Your agents, runs and tool usage at a glance', nav: 'grid', label: 'Dashboard' },
  agents: { title: 'Agents', subtitle: 'Templates and your custom agents', nav: 'bot', label: 'Agents' },
  builder: { title: 'Agent Builder', subtitle: 'Create an agent with a goal, tone and tools', nav: 'plus', label: 'Build Agent' },
  run: { title: 'Run Agent', subtitle: 'Give a goal and watch the step-by-step execution', nav: 'play', label: 'Run Agent' },
  tools: { title: 'Tool Registry', subtitle: 'Real local tools your agents can call', nav: 'wrench', label: 'Tools' },
  history: { title: 'Run History', subtitle: 'Every execution, saved with its full trace', nav: 'history', label: 'History' },
};

const ctx = {
  health: null,
  toolNames: {},
  navigate(route) { location.hash = `#/${route}`; },
  openRun: openRunModal,
};

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '') || 'dashboard';
  const [path, queryString] = raw.split('?');
  return { path: ROUTES[path] ? path : 'dashboard', params: new URLSearchParams(queryString || '') };
}

function shellHtml(active) {
  const demo = ctx.health?.demoMode !== false;
  return `
  <aside class="sidebar">
    <div class="brand">
      <div class="brand-mark">${icon('bot', 23)}</div>
      <div><h1>AgentDesk BD</h1><small>AI Agent Workflow Builder</small></div>
    </div>
    <p class="nav-label">Workspace</p>
    ${Object.entries(ROUTES).map(([key, route]) => `
      <a class="nav-item ${key === active ? 'active' : ''}" href="#/${key}">
        ${icon(route.nav, 19)}<span>${route.label}</span>
      </a>`).join('')}
    <div class="sidebar-foot">
      <div class="mode-badge ${demo ? 'demo' : 'live'}">
        <span class="dot"></span>
        <div>
          <strong>${demo ? 'Offline Demo Mode' : 'Live AI Mode'}</strong>
          ${demo
            ? 'Local tools, no API key needed. Add a key in .env for live AI.'
            : `Connected via ${esc(ctx.health?.provider || 'AI provider')}.`}
        </div>
      </div>
    </div>
  </aside>
  <div class="main">
    <header class="topbar">
      <div>
        <h2 id="page-title"></h2>
        <p class="subtitle" id="page-subtitle"></p>
      </div>
      <div class="topbar-actions">
        <a class="btn primary small" href="#/run">${icon('play', 15)} Run agent</a>
        <button class="icon-btn" id="theme-toggle" aria-label="Toggle dark / light theme"></button>
      </div>
    </header>
    <main class="page" id="page"></main>
  </div>`;
}

function applyThemeIcon() {
  const theme = document.documentElement.getAttribute('data-theme');
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon', 18);
}

async function render() {
  const { path, params } = parseRoute();
  const app = document.getElementById('app');
  app.innerHTML = shellHtml(path);
  document.getElementById('page-title').textContent = ROUTES[path].title;
  document.getElementById('page-subtitle').textContent = ROUTES[path].subtitle;
  document.title = `${ROUTES[path].title} · AgentDesk BD`;
  applyThemeIcon();
  document.getElementById('theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('agentdesk-theme', next); } catch { /* ignore */ }
    applyThemeIcon();
  });

  const page = document.getElementById('page');
  try {
    if (path === 'dashboard') await renderDashboard(page, ctx);
    else if (path === 'agents') await renderAgents(page, ctx);
    else if (path === 'builder') await renderBuilder(page, ctx, params.get('edit'));
    else if (path === 'run') await renderRun(page, ctx, params.get('agent'));
    else if (path === 'tools') await renderTools(page, ctx);
    else if (path === 'history') await renderHistory(page, ctx);
  } catch (err) {
    page.innerHTML = errorState(err.message);
  }
  window.scrollTo({ top: 0 });
}

async function boot() {
  try {
    const [health, tools] = await Promise.all([api.health(), api.listTools()]);
    ctx.health = health;
    ctx.toolNames = Object.fromEntries(tools.map((t) => [t.id, t.name]));
  } catch {
    ctx.health = { demoMode: true, provider: 'demo' };
  }
  window.addEventListener('hashchange', render);
  await render();
}

boot();
