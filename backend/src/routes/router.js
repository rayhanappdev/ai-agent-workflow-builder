'use strict';

/**
 * A tiny Express-style router on top of node:http.
 * Patterns look like '/api/agents/:id/runs'.
 */
class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, handler) {
    const keys = [];
    const regex = new RegExp(
      '^' + pattern.replace(/:[^/]+/g, (match) => {
        keys.push(match.slice(1));
        return '([^/]+)';
      }) + '/?$',
    );
    this.routes.push({ method, pattern, regex, keys, handler });
    return this;
  }

  get(pattern, handler) { return this.add('GET', pattern, handler); }
  post(pattern, handler) { return this.add('POST', pattern, handler); }
  put(pattern, handler) { return this.add('PUT', pattern, handler); }
  delete(pattern, handler) { return this.add('DELETE', pattern, handler); }

  /** Returns { handler, params } or null when nothing matches. */
  match(method, pathname) {
    for (const route of this.routes) {
      if (route.method !== method) continue;
      const found = pathname.match(route.regex);
      if (!found) continue;
      const params = {};
      route.keys.forEach((key, i) => { params[key] = decodeURIComponent(found[i + 1]); });
      return { handler: route.handler, params };
    }
    return null;
  }

  /** All registered routes — handy for the API index endpoint. */
  list() {
    return this.routes.map((r) => ({ method: r.method, path: r.pattern }));
  }
}

module.exports = { Router };
