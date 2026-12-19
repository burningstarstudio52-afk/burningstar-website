import { connectLambda, getStore } from '@netlify/blobs';

export function store(event, name) {
  connectLambda(event);
  return getStore({ name, consistency: 'strong' });
}

export function currentUser(context) {
  const u = context && context.clientContext && context.clientContext.user;
  if (!u || !u.email) return null;
  const roles = (u.app_metadata && u.app_metadata.roles) || [];
  const meta = u.user_metadata || {};
  return {
    id: u.sub,
    email: u.email,
    name: (meta.full_name || u.email.split('@')[0]).slice(0, 60),
    isAdmin: roles.includes('admin'),
  };
}

export function json(status, body, extra = {}) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
    body: JSON.stringify(body),
  };
}

export function parse(event) {
  try { return JSON.parse(event.body || '{}'); } catch (e) { return {}; }
}
