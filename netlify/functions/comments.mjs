import { store, currentUser, json, parse } from '../lib/shared.mjs';

const MAX_LEN = 1000;
const clean = (s) => String(s || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
const slugOk = (s) => /^[a-z0-9-]{1,60}$/.test(s);

// GET    /.netlify/functions/comments?game=misheel        -> public list
// POST   { game, text }                                   -> signed-in users
// DELETE { game, id }                                     -> author or admin
export const handler = async (event, context) => {
  const db = store(event, 'comments');
  const user = currentUser(context);

  if (event.httpMethod === 'GET') {
    const game = (event.queryStringParameters || {}).game || '';
    if (!slugOk(game)) return json(400, { error: 'bad game' });
    const list = (await db.get(game, { type: 'json' })) || [];
    return json(200, {
      comments: list.map((c) => ({ id: c.id, name: c.name, text: c.text, at: c.at, mine: !!user && (user.id === c.uid || user.isAdmin) })),
    });
  }

  if (!user) return json(401, { error: 'login required' });
  const body = parse(event);
  const game = String(body.game || '');
  if (!slugOk(game)) return json(400, { error: 'bad game' });

  if (event.httpMethod === 'POST') {
    const text = clean(body.text).slice(0, MAX_LEN);
    if (!text) return json(400, { error: 'empty' });
    const list = (await db.get(game, { type: 'json' })) || [];
    const recent = list.filter((c) => c.uid === user.id && Date.now() - Date.parse(c.at) < 30000);
    if (recent.length) return json(429, { error: 'slow down' });
    const c = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), uid: user.id, name: user.name, text, at: new Date().toISOString() };
    list.unshift(c);
    await db.setJSON(game, list.slice(0, 500));
    return json(201, { ok: true, comment: { id: c.id, name: c.name, text: c.text, at: c.at, mine: true } });
  }

  if (event.httpMethod === 'DELETE') {
    const list = (await db.get(game, { type: 'json' })) || [];
    const c = list.find((x) => x.id === body.id);
    if (!c) return json(404, { error: 'not found' });
    if (c.uid !== user.id && !user.isAdmin) return json(403, { error: 'forbidden' });
    await db.setJSON(game, list.filter((x) => x.id !== body.id));
    return json(200, { ok: true });
  }

  return json(405, { error: 'method' });
};
