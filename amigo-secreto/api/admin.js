import crypto from 'node:crypto';
import {
  acquireLock, checkPairs, cleanWishes, isAdmin, loadState, makePairs,
  newToken, readBody, saveState, savePair, send, siteUrl,
} from './_lib.js';
import { emailConfigured, sendRevealEmail } from './_email.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// O que o organizador vê: participantes, e-mails e se cada e-mail saiu. Nunca os pares nem os links.
function adminView(s) {
  return {
    participants: s.participants,
    draw: s.draw ? {
      when: s.draw.when,
      status: Object.fromEntries(Object.entries(s.draw.givers).map(([id, g]) => [id, { sentAt: g.sentAt, error: g.error }])),
    } : null,
    emailReady: emailConfigured(),
    emailFrom: process.env.GMAIL_USER || null,
  };
}

async function sendTo(s, id, site) {
  const p = s.participants.find((x) => x.id === id);
  const g = s.draw.givers[id];
  try {
    await sendRevealEmail({ to: p.email, nome: p.name, link: `${site}/presente/${g.token}`, site });
    g.sentAt = new Date().toISOString();
    g.error = null;
  } catch (e) {
    console.error('email', p.email, e?.message);
    g.error = 'Falha no envio';
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  const body = await readBody(req);
  if (!isAdmin(body.password)) {
    await new Promise((r) => setTimeout(r, 800));
    return send(res, 401, { error: 'Senha incorreta.' });
  }
  try {
    const s = await loadState();
    const site = siteUrl(req);
    const find = (id) => s.participants.find((p) => p.id === id);

    switch (body.action) {
      case 'state':
        return send(res, 200, adminView(s));

      case 'add': {
        if (s.draw) return send(res, 409, { error: 'O sorteio já foi feito; não dá para incluir pessoas.' });
        const name = String(body.name || '').trim().slice(0, 60);
        const email = String(body.email || '').trim().toLowerCase();
        if (!name) return send(res, 400, { error: 'Preencha o nome.' });
        if (email && !EMAIL_RE.test(email)) return send(res, 400, { error: 'E-mail inválido. Se ainda não tiver, deixe em branco.' });
        if (s.participants.some((p) => p.name.toLowerCase() === name.toLowerCase())) return send(res, 400, { error: 'Já existe alguém com esse nome. Use um sobrenome ou apelido.' });
        s.participants.push({ id: crypto.randomBytes(6).toString('hex'), name, email, wishes: [] });
        await saveState(s);
        return send(res, 200, adminView(s));
      }

      case 'remove': {
        if (s.draw) return send(res, 409, { error: 'O sorteio já foi feito; não dá para remover pessoas.' });
        s.participants = s.participants.filter((p) => p.id !== body.id);
        await saveState(s);
        return send(res, 200, adminView(s));
      }

      case 'update': {
        const p = find(body.id);
        if (!p) return send(res, 404, { error: 'Pessoa não encontrada.' });
        if (body.name !== undefined) {
          const name = String(body.name).trim().slice(0, 60);
          if (!name) return send(res, 400, { error: 'O nome não pode ficar vazio.' });
          p.name = name;
        }
        if (body.email !== undefined) {
          const email = String(body.email).trim().toLowerCase();
          if (email ? !EMAIL_RE.test(email) : s.draw) return send(res, 400, { error: email ? 'E-mail inválido.' : 'Depois do sorteio o e-mail não pode ficar vazio.' });
          p.email = email;
        }
        if (body.wishes !== undefined) p.wishes = cleanWishes(body.wishes);
        await saveState(s);
        return send(res, 200, adminView(s));
      }

      case 'draw': {
        if (s.draw) return send(res, 409, { error: 'O sorteio já foi feito.' });
        if (!emailConfigured()) return send(res, 400, { error: 'Configure a senha de app do Gmail no Vercel antes de sortear.' });
        const ids = s.participants.map((p) => p.id);
        if (ids.length < 3) return send(res, 400, { error: 'Precisa de pelo menos 3 pessoas.' });
        const missing = s.participants.filter((p) => !EMAIL_RE.test(p.email || '')).map((p) => p.name);
        if (missing.length) return send(res, 400, { error: `Falta o e-mail de: ${missing.join(', ')}.` });
        if (!(await acquireLock())) return send(res, 409, { error: 'O sorteio já foi feito.' });

        const pairs = makePairs(ids);
        if (!checkPairs(ids, pairs)) return send(res, 500, { error: 'Falha na verificação do sorteio. Nada foi enviado.' });

        const givers = {};
        for (const id of ids) {
          const token = newToken();
          const target = find(pairs[id]);
          await savePair(token, { giverId: id, giverName: find(id).name, targetId: target.id, targetName: target.name });
          givers[id] = { token, sentAt: null, error: null };
        }
        s.draw = { when: new Date().toISOString(), givers };
        await saveState(s);

        for (const id of ids) await sendTo(s, id, site);
        await saveState(s);
        return send(res, 200, adminView(s));
      }

      case 'resend': {
        if (!s.draw || !s.draw.givers[body.id]) return send(res, 400, { error: 'Ainda não há sorteio para essa pessoa.' });
        if (!emailConfigured()) return send(res, 400, { error: 'Configure a senha de app do Gmail no Vercel.' });
        await sendTo(s, body.id, site);
        await saveState(s);
        return send(res, 200, adminView(s));
      }

      case 'test': {
        if (!emailConfigured()) return send(res, 400, { error: 'Configure a senha de app do Gmail no Vercel.' });
        // Escolha de quem recebe o teste: qualquer e-mail válido (padrão: o próprio organizador).
        const to = String(body.to || process.env.GMAIL_USER).trim().toLowerCase();
        if (!EMAIL_RE.test(to)) return send(res, 400, { error: 'E-mail de teste inválido.' });
        const person = s.participants.find((p) => p.email.toLowerCase() === to);
        await sendRevealEmail({ to, nome: person ? person.name : to.split('@')[0], link: `${site}/presente/demo`, site, teste: true });
        return send(res, 200, { ok: true, sentTo: to, ...adminView(s) });
      }

      default:
        return send(res, 400, { error: 'Ação desconhecida.' });
    }
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: 'Erro no servidor. Tente de novo.' });
  }
}
