import { loadPair, loadState, publicPerson, readBody, send } from './_lib.js';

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
    const pair = await loadPair(token);
    if (!pair) return send(res, 404, { error: 'Este link não é válido.' });
    if (req.method !== 'POST') return send(res, 200, { giver: pair.giverName });

    const s = await loadState();
    const target = s.participants.find((p) => p.id === pair.targetId);
    send(res, 200, { target: target ? publicPerson(target) : { name: pair.targetName, wishes: [] } });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Não foi possível abrir o presente agora. Tente de novo em instantes.' });
  }
}
