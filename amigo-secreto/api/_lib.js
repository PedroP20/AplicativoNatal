import { get, put } from '@vercel/blob';
import crypto from 'node:crypto';

const STATE = 'db/state.json';
const LOCK = 'db/sorteio.lock';
const pairPath = (token) => `db/pares/${token}.json`;

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}

async function readJSON(path) {
  const r = await get(path, { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text());
}

async function writeJSON(path, data, overwrite = true) {
  await put(path, JSON.stringify(data), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: overwrite,
    contentType: 'application/json',
  });
}

const newId = () => crypto.randomBytes(6).toString('hex');

// Quem não tem e-mail pode receber pelo e-mail de outra pessoa (ex.: Vó Bia pelo da Érica).
// Na lista inicial isso vem como "guardianName"; aqui vira o id dessa pessoa.
function linkGuardians(people, seed) {
  const byName = (n) => people.find((x) => x.name.toLowerCase() === String(n).trim().toLowerCase());
  for (const sp of seed) {
    if (!sp.guardianName) continue;
    const p = byName(sp.name), g = byName(sp.guardianName);
    if (p && g && g.id !== p.id && !p.guardian) p.guardian = g.id;
  }
}

// Quem recebe o e-mail desta pessoa: ela mesma, ou o responsável se ela não tem e-mail próprio.
export function mailHolder(s, p) {
  if (p.guardian) {
    const g = s.participants.find((x) => x.id === p.guardian);
    if (g && g.email) return g;
  }
  return p;
}
export const wardsOf = (s, id) => s.participants.filter((x) => x.guardian === id && x.id !== id);

export async function loadState() {
  let s = null;
  try { s = await readJSON(STATE); } catch (e) { if (!/not found/i.test(String(e))) throw e; }
  let seed = [];
  try { seed = JSON.parse(process.env.SEED_PARTICIPANTS || '[]'); } catch {}
  const seedVersion = process.env.SEED_VERSION || '1';
  const toPerson = (p) => ({ id: newId(), name: String(p.name).trim(), email: String(p.email || '').trim().toLowerCase(), wishes: p.wishes || [], ...(p.family ? { family: String(p.family) } : {}), ...(Number.isFinite(p.ord) ? { ord: p.ord } : {}) });
  const key = (p) => `${String(p.name).trim().toLowerCase()}|${String(p.email || '').trim().toLowerCase()}`;
  if (s) {
    // Nova versão da lista inicial: inclui quem ainda não está (antes do sorteio), sem apagar nada.
    if (!s.draw && (s.seedVersion || '1') !== seedVersion) {
      const have = new Set(s.participants.map(key));
      const sameName = (p) => s.participants.find((x) => x.name.toLowerCase() === String(p.name).trim().toLowerCase());
      // Quem já está na lista sem e-mail recebe o e-mail da nova versão (não cria a pessoa de novo).
      // Entrada com "id" de quem já está na lista: só troca o nome (ex.: "Pedro (2)" -> "Pedro Gomes").
      for (const p of seed.filter((q) => q.id)) {
        const x = s.participants.find((y) => y.id === p.id), name = String(p.name || '').trim().slice(0, 60);
        if (x && name && !s.participants.some((y) => y !== x && y.name.toLowerCase() === name.toLowerCase())) x.name = name;
        if (x && p.family !== undefined) x.family = String(p.family).trim().slice(0, 40);
        if (x && Number.isFinite(p.ord)) x.ord = p.ord;
      }
      seed = seed.filter((q) => !q.id);
      for (const p of seed) {
        const x = sameName(p), email = String(p.email || '').trim().toLowerCase();
        if (x && !x.email && email) x.email = email;
      }
      s.participants.push(...seed.filter((p) => !have.has(key(p)) && !sameName(p)).map(toPerson));
      linkGuardians(s.participants, seed);
      s.seedVersion = seedVersion;
      await saveState(s);
    }
    return s;
  }
  const fresh = { participants: seed.map(toPerson), draw: null, seedVersion };
  linkGuardians(fresh.participants, seed);
  // Grava na primeira leitura para os ids ficarem fixos. Se outra requisição gravou antes, usa a dela.
  try { await writeJSON(STATE, fresh, false); } catch { return (await readJSON(STATE)) || fresh; }
  return fresh;
}

export const saveState = (s) => writeJSON(STATE, s);

export function cleanWishes(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 30).map((w) => ({
    t: String(w.t || '').trim().slice(0, 140),
    p: String(w.p || '').trim().slice(0, 30),
    d: String(w.d || '').trim().slice(0, 600),
    img: PHOTO_RE.test(w.img || '') ? w.img : '',
    link: /^https?:\/\//i.test(String(w.link || '').trim()) ? String(w.link).trim().slice(0, 500) : '',
  })).filter((w) => w.t);
}

export const publicPerson = (p) => ({ id: p.id, name: p.name, wishes: p.wishes || [], family: p.family || '', ord: p.ord ?? null });

// ---------- autenticação do organizador ----------
export function isAdmin(password) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real || typeof password !== 'string') return false;
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

// ---------- sorteio ----------
// Embaralha com gerador criptográfico e liga cada pessoa à próxima da fila (um único ciclo):
// todos tiram exatamente uma pessoa, todos são tirados exatamente uma vez, ninguém tira a si mesmo.
export function makePairs(ids) {
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const pairs = {};
  order.forEach((giver, k) => { pairs[giver] = order[(k + 1) % order.length]; });
  return pairs;
}

export function checkPairs(ids, pairs) {
  const givers = Object.keys(pairs);
  const targets = Object.values(pairs);
  return givers.length === ids.length
    && new Set(targets).size === ids.length
    && ids.every((id) => pairs[id] && pairs[id] !== id && ids.includes(pairs[id]));
}

export async function acquireLock() {
  try {
    await writeJSON(LOCK, { at: new Date().toISOString() }, false);
    return true;
  } catch {
    return false;
  }
}

export const savePair = (token, data) => writeJSON(pairPath(token), data, false);
export async function loadPair(token) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token || '')) return null;
  try { return await readJSON(pairPath(token)); } catch { return null; }
}

// Simulação: pares guardados à parte, nunca usados pelo sorteio de verdade.
export const saveSimPair = (token, data) => writeJSON(`db/simulacao/${token}.json`, data, false);
export async function loadSimPair(token) {
  if (!/^sim-[A-Za-z0-9_-]{20,64}$/.test(token || '')) return null;
  try { return await readJSON(`db/simulacao/${token}.json`); } catch { return null; }
}

// ---------- fotos dos presentes ----------
export const PHOTO_RE = /^[a-f0-9]{24}$/;
export async function savePhoto(buf) {
  const id = crypto.randomBytes(12).toString('hex');
  await put(`fotos/${id}.jpg`, buf, { access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'image/jpeg' });
  return id;
}
export async function loadPhoto(id) {
  if (!PHOTO_RE.test(id || '')) return null;
  try {
    const r = await get(`fotos/${id}.jpg`, { access: 'private' });
    return r && r.statusCode === 200 ? r : null;
  } catch { return null; }
}

export const newToken = () => crypto.randomBytes(18).toString('base64url');

export function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return `https://${req.headers.host}`;
}
