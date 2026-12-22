/**
 * API client for the AgentDesk BD backend.
 * Every method resolves with the `data` payload or throws an Error
 * carrying the server's message.
 */

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is `npm start` running?');
  }
  let payload = null;
  try { payload = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok || !payload?.success) {
    throw new Error(payload?.error || `Request failed (${res.status})`);
  }
  return payload.data;
}

export const api = {
  health: () => request('GET', '/api/health'),
  stats: () => request('GET', '/api/stats'),

  listTemplates: () => request('GET', '/api/templates'),
  cloneTemplate: (id, body = {}) => request('POST', `/api/templates/${id}/clone`, body),

  listAgents: () => request('GET', '/api/agents'),
  getAgent: (id) => request('GET', `/api/agents/${id}`),
  createAgent: (body) => request('POST', '/api/agents', body),
  updateAgent: (id, body) => request('PUT', `/api/agents/${id}`, body),
  deleteAgent: (id) => request('DELETE', `/api/agents/${id}`),

  listTools: () => request('GET', '/api/tools'),
  executeTool: (id, input) => request('POST', `/api/tools/${id}/execute`, { input }),

  createRun: (body) => request('POST', '/api/runs', body),
  listRuns: (params = '') => request('GET', `/api/runs${params}`),
  getRun: (id) => request('GET', `/api/runs/${id}`),
  deleteRun: (id) => request('DELETE', `/api/runs/${id}`),
};
