import { timingSafeEqual } from 'node:crypto';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const expected = process.env.VIEW_PASSWORD;
  if (!expected) return res.status(503).end('Visor pendiente de configuración');
  const auth = req.headers.authorization || '';
  const credentials = auth.startsWith('Basic ') ? Buffer.from(auth.slice(6), 'base64').toString() : '';
  const password = Buffer.from(credentials.slice(credentials.indexOf(':') + 1));
  const wanted = Buffer.from(expected);
  if (password.length !== wanted.length || !timingSafeEqual(password, wanted)) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Camara"');
    return res.status(401).end('Acceso requerido');
  }
  if (!process.env.BRIDGE_URL || !process.env.BRIDGE_TOKEN) return res.status(503).end('Puente pendiente');
  try {
    const upstream = await fetch(new URL('/capture', process.env.BRIDGE_URL), {
      headers: { Authorization: `Bearer ${process.env.BRIDGE_TOKEN}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok) return res.status(502).end('Cámara no disponible');
    const bytes = Buffer.from(await upstream.arrayBuffer());
    if (!upstream.headers.get('content-type')?.includes('image/jpeg') || bytes.length > 2000000) return res.status(502).end('Imagen inválida');
    res.setHeader('Content-Type', 'image/jpeg');
    return res.status(200).send(bytes);
  } catch { return res.status(502).end('Revisa que el PC y la cámara estén encendidos'); }
}
