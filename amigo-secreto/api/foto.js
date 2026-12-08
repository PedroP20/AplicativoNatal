import { loadPhoto } from './_lib.js';

// GET /api/foto?f=ID -> a foto de um presente (os ids são aleatórios e nunca mudam)
export default async function handler(req, res) {
  const id = new URL(req.url, 'http://x').searchParams.get('f');
  const r = await loadPhoto(id);
  if (!r) {
    res.statusCode = 404;
    res.setHeader('Cache-Control', 'no-store');
    return res.end('Foto não encontrada');
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  for await (const chunk of r.stream) res.write(chunk);
  res.end();
}
