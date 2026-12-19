import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { currentUser, json } from '../lib/shared.mjs';

// Members-only content: private/members.json is bundled with this function
// and blocked from direct public access in netlify.toml.
export const handler = async (event, context) => {
  const user = currentUser(context);
  if (!user) return json(401, { error: 'login required' });
  const candidates = [
    path.join(process.cwd(), 'private', 'members.json'),
    path.join(process.env.LAMBDA_TASK_ROOT || '', 'private', 'members.json'),
  ];
  for (const p of candidates) {
    try { return json(200, { user: { name: user.name, isAdmin: user.isAdmin }, ...JSON.parse(await readFile(p, 'utf8')) }); } catch (e) {}
  }
  return json(200, { user: { name: user.name, isAdmin: user.isAdmin }, posts: [] });
};
