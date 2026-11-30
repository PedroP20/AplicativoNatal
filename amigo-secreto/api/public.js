import { loadState, publicPerson, send } from './_lib.js';

// Dados que qualquer pessoa pode ver: nomes e listas de desejos. Nunca e-mails nem pares.
export default async function handler(req, res) {
  try {
    const s = await loadState();
    send(res, 200, {
      participants: s.participants.map(publicPerson),
      drawn: Boolean(s.draw),
      when: s.draw?.when || null,
    });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Não foi possível carregar os dados.' });
  }
}
