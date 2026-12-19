import { store, currentUser, json, parse } from '../lib/shared.mjs';

// GET            -> { subscribed } for the signed-in user
// POST {on}      -> subscribe / unsubscribe the signed-in user
// GET ?export=1  -> CSV of all subscribers (admin only)
export const handler = async (event, context) => {
  const user = currentUser(context);
  if (!user) return json(401, { error: 'login required' });
  const db = store(event, 'subscribers');

  if (event.httpMethod === 'GET') {
    if ((event.queryStringParameters || {}).export) {
      if (!user.isAdmin) return json(403, { error: 'forbidden' });
      const { blobs } = await db.list();
      const rows = [['name', 'email', 'since']];
      for (const b of blobs) {
        const s = await db.get(b.key, { type: 'json' });
        if (s) rows.push([s.name, s.email, s.since]);
      }
      const csv = rows.map((r) => r.map((v) => '"' + String(v || '').replace(/"/g, '""') + '"').join(',')).join('\n');
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="subscribers.csv"', 'Cache-Control': 'no-store' },
        body: '\uFEFF' + csv,
      };
    }
    const s = await db.get(user.id, { type: 'json' });
    return json(200, { subscribed: !!s });
  }

  if (event.httpMethod === 'POST') {
    const { on } = parse(event);
    if (on) await db.setJSON(user.id, { name: user.name, email: user.email, since: new Date().toISOString() });
    else await db.delete(user.id);
    return json(200, { subscribed: !!on });
  }

  return json(405, { error: 'method' });
};
