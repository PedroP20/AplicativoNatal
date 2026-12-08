import crypto from 'node:crypto';
import {
  acquireLock, checkPairs, cleanWishes, isAdmin, loadPair, loadState, mailHolder, makePairs,
  newToken, savePhoto, saveSimPair, wardsOf, readBody, saveState, savePair, send, siteUrl,
} from './_lib.js';
import { emailConfigured, sendRevealEmail, sendSimReport } from './_email.js';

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

// Envia o e-mail de uma pessoa. Se ela recebe por outra (ex.: Vó Bia -> Érica), vai o e-mail
// combinado do responsável, com um botão para cada um. O status vale para todos desse e-mail.
async function sendTo(s, id, site) {
  const holder = mailHolder(s, s.participants.find((x) => x.id === id));
  const wards = wardsOf(s, holder.id).filter((w) => s.draw.givers[w.id]);
  const group = [holder, ...wards].map((x) => s.draw.givers[x.id]);
  try {
    await sendRevealEmail({
      to: holder.email,
      nome: holder.name,
      link: `${site}/presente/${s.draw.givers[holder.id].token}`,
      wards: wards.map((w) => ({ nome: w.name, link: `${site}/presente/${s.draw.givers[w.id].token}` })),
      site,
    });
    for (const g of group) { g.sentAt = new Date().toISOString(); g.error = null; }
  } catch (e) {
    console.error('email', holder.email, e?.message);
    for (const g of group) g.error = 'Falha no envio';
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
          if (email ? !EMAIL_RE.test(email) : (s.draw && p.email)) return send(res, 400, { error: email ? 'E-mail inválido.' : 'Depois do sorteio o e-mail não pode ficar vazio.' });
          p.email = email;
        }
        if (body.wishes !== undefined) p.wishes = cleanWishes(body.wishes);
        if (body.family !== undefined) p.family = String(body.family).trim().slice(0, 40);
        if (body.guardian !== undefined) {
          if (s.draw) return send(res, 409, { error: 'Depois do sorteio não dá para mudar quem recebe o e-mail.' });
          const g = body.guardian ? find(body.guardian) : null;
          if (body.guardian && (!g || g.id === p.id || g.guardian)) return send(res, 400, { error: 'Escolha outra pessoa para receber o e-mail.' });
          if (g && wardsOf(s, p.id).length) return send(res, 400, { error: `${p.name} já recebe por outra pessoa; não pode receber por ${g.name}.` });
          if (g) p.guardian = g.id; else delete p.guardian;
        }
        await saveState(s);
        return send(res, 200, adminView(s));
      }

      case 'draw': {
        if (s.draw) return send(res, 409, { error: 'O sorteio já foi feito.' });
        if (!emailConfigured()) return send(res, 400, { error: 'Configure a senha de app do Gmail no Vercel antes de sortear.' });
        const ids = s.participants.map((p) => p.id);
        if (ids.length < 3) return send(res, 400, { error: 'Precisa de pelo menos 3 pessoas.' });
        const missing = s.participants.filter((p) => !EMAIL_RE.test(mailHolder(s, p).email || '')).map((p) => p.name);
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

        // Um e-mail por caixa de entrada: quem recebe por outra pessoa vai junto no e-mail dela.
        for (const p of s.participants) if (mailHolder(s, p) === p) await sendTo(s, p.id, site);
        await saveState(s);
        return send(res, 200, adminView(s));
      }

      case 'simulate': {
        // Sorteio de mentira com as pessoas de verdade: nada é gravado no estado e tudo vai só para o organizador.
        if (!emailConfigured()) return send(res, 400, { error: 'Configure a senha de app do Gmail no Vercel.' });
        const ids = s.participants.map((p) => p.id);
        if (ids.length < 3) return send(res, 400, { error: 'Precisa de pelo menos 3 pessoas.' });
        const me = process.env.GMAIL_USER;
        const pairs = makePairs(ids);
        const tokens = {};
        for (const id of ids) {
          tokens[id] = `sim-${newToken()}`;
          await saveSimPair(tokens[id], { giverId: id, giverName: find(id).name, targetId: pairs[id], targetName: find(pairs[id]).name });
        }
        const holders = s.participants.filter((p) => mailHolder(s, p) === p);
        const missing = s.participants.filter((p) => !EMAIL_RE.test(mailHolder(s, p).email || ''));
        const targets = Object.values(pairs);
        // Ordem da corrente: começa em alguém e segue quem cada um tirou.
        const chain = [ids[0]];
        while (chain.length < ids.length && pairs[chain.at(-1)] !== ids[0]) chain.push(pairs[chain.at(-1)]);
        const checks = [
          { t: `${ids.length} pessoas no sorteio, cada uma tirou exatamente 1 pessoa`, ok: ids.every((id) => pairs[id]) },
          { t: `${new Set(targets).size} pessoas diferentes foram tiradas: ninguém foi tirado duas vezes`, ok: new Set(targets).size === ids.length },
          { t: 'Ninguém tirou a si mesmo', ok: ids.every((id) => pairs[id] !== id) },
          { t: 'Todo mundo está numa única corrente (ninguém fica num grupinho fechado)', ok: chain.length === ids.length },
          { t: 'Verificação automática do sistema aprovou', ok: checkPairs(ids, pairs) },
          { t: missing.length ? `Falta e-mail de: ${missing.map((p) => p.name).join(', ')}` : 'Todo mundo tem um e-mail para receber', ok: !missing.length },
        ];
        const rows = chain.map((id) => ({ giver: find(id).name, target: find(pairs[id]).name, inbox: mailHolder(s, find(id)).email || '(sem e-mail)', link: `${site}/presente/${tokens[id]}` }));
        await sendSimReport({ to: me, rows, checks, emails: holders.length, site });
        let copies = 0;
        if (body.copies) {
          for (const h of holders) {
            if (!h.email) continue;
            await sendRevealEmail({
              to: me, nome: h.name, link: `${site}/presente/${tokens[h.id]}`, site,
              wards: wardsOf(s, h.id).map((w) => ({ nome: w.name, link: `${site}/presente/${tokens[w.id]}` })),
              prefix: `[SIMULAÇÃO para ${h.email}] `,
            });
            copies++;
          }
        }
        return send(res, 200, { ok: true, sentTo: me, copies, allOk: checks.every((c) => c.ok), ...adminView(s) });
      }

      case 'photo': {
        // Foto de um presente, já reduzida no navegador para JPEG.
        const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
        const buf = m ? Buffer.from(m[1], 'base64') : null;
        if (!buf || buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8) return send(res, 400, { error: 'Não consegui ler essa foto. Tente outra.' });
        if (buf.length > 3 * 1024 * 1024) return send(res, 400, { error: 'Foto grande demais.' });
        return send(res, 200, { img: await savePhoto(buf) });
      }

      case 'verify': {
        // Confere o sorteio gravado sem revelar nada: só contagens e sim/não.
        if (!s.draw) return send(res, 400, { error: 'O sorteio ainda não foi feito.' });
        const ids = s.participants.map((p) => p.id);
        const pairs = {};
        let files = 0, consistent = true;
        for (const id of ids) {
          const g = s.draw.givers[id];
          const pair = g ? await loadPair(g.token) : null;
          if (!pair) continue;
          files++;
          if (pair.giverId !== id) consistent = false;
          pairs[id] = pair.targetId;
        }
        const targets = Object.values(pairs);
        let len = 1, cur = ids[0];
        while (pairs[cur] && pairs[cur] !== ids[0] && len <= ids.length) { cur = pairs[cur]; len++; }
        const sent = ids.filter((id) => s.draw.givers[id]?.sentAt).length;
        const checks = [
          { t: `${files} de ${ids.length} pessoas têm o seu sorteio guardado`, ok: files === ids.length && consistent },
          { t: 'Cada pessoa tirou exatamente 1 pessoa da lista', ok: targets.length === ids.length && targets.every((t) => ids.includes(t)) },
          { t: `${new Set(targets).size} pessoas diferentes foram tiradas: ninguém foi tirado duas vezes`, ok: new Set(targets).size === ids.length },
          { t: 'Ninguém tirou a si mesmo', ok: ids.every((id) => pairs[id] && pairs[id] !== id) },
          { t: 'Todo mundo está numa única corrente (ninguém fica num grupinho fechado)', ok: len === ids.length && pairs[cur] === ids[0] },
          { t: `${sent} de ${ids.length} e-mails marcados como enviados`, ok: sent === ids.length },
        ];
        return send(res, 200, { checks, allOk: checks.every((c) => c.ok), ...adminView(s) });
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
        // Se a pessoa também recebe por alguém (ex.: Érica pela Vó Bia), o teste já vai no formato combinado.
        const person = s.participants.find((p) => p.email.toLowerCase() === to);
        const wards = person ? wardsOf(s, person.id) : [];
        await sendRevealEmail({
          to,
          nome: person ? person.name : to.split('@')[0],
          link: `${site}/presente/${person ? `demo-${person.id}` : 'demo'}`,
          wards: wards.map((w) => ({ nome: w.name, link: `${site}/presente/demo-${w.id}` })),
          site,
          teste: true,
        });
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
