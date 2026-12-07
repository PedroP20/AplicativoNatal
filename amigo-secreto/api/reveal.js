import { loadPair, loadSimPair, loadState, mailHolder, publicPerson, readBody, send } from './_lib.js';

const DEMO = {
  giver: 'Você',
  target: {
    name: 'Papai Noel',
    wishes: [
      { t: 'Biscoitos de gengibre', p: 'R$ 20', link: '' },
      { t: 'Um copo de leite morno', p: '', link: '' },
      { t: 'Cenouras para as renas', p: 'R$ 10', link: '' },
    ],
  },
};

// GET  /api/reveal?t=TOKEN  -> só o nome de quem recebeu o link (para o aviso "é você?")
// POST /api/reveal {t}      -> quem a pessoa tirou, buscado apenas quando ela toca no presente
export default async function handler(req, res) {
  try {
    const token = req.method === 'POST' ? (await readBody(req)).t : new URL(req.url, 'http://x').searchParams.get('t');
    if (token === 'demo') {
      return send(res, 200, req.method === 'POST' ? { target: DEMO.target, demo: true } : { giver: DEMO.giver, demo: true });
    }
    // Teste personalizado: mostra o nome real de quem recebe (e por quem), mas sorteia sempre o Papai Noel.
    if (/^demo-[a-f0-9]{12}$/.test(token || '')) {
      if (req.method === 'POST') return send(res, 200, { target: DEMO.target, demo: true });
      const s = await loadState();
      const p = s.participants.find((x) => x.id === token.slice(5));
      if (!p) return send(res, 404, { error: 'Este link não é válido.' });
      const h = mailHolder(s, p);
      return send(res, 200, { giver: p.name, via: h !== p ? h.name : null, demo: true });
    }
    const sim = String(token || '').startsWith('sim-');
    const pair = sim ? await loadSimPair(token) : await loadPair(token);
    if (!pair) return send(res, 404, { error: 'Este link não é válido.' });
    const s = await loadState();
    if (req.method !== 'POST') {
      const p = s.participants.find((x) => x.id === pair.giverId);
      const h = p ? mailHolder(s, p) : null;
      return send(res, 200, { giver: pair.giverName, via: h && h !== p ? h.name : null, sim });
    }

    const target = s.participants.find((p) => p.id === pair.targetId);
    send(res, 200, { target: target ? publicPerson(target) : { name: pair.targetName, wishes: [] } });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Não foi possível abrir o presente agora. Tente de novo em instantes.' });
  }
}
