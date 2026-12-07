import nodemailer from 'nodemailer';
import fs from 'node:fs';
import path from 'node:path';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function emailConfigured() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

let transport;
function getTransport() {
  if (!transport) {
    transport = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: String(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '') },
    });
  }
  return transport;
}

function gifAttachment(site) {
  const local = path.join(process.cwd(), 'public', 'presente.gif');
  const base = { filename: 'presente.gif', cid: 'presente@natal', contentType: 'image/gif' };
  return fs.existsSync(local) ? { ...base, path: local } : { ...base, path: `${site}/presente.gif` };
}

export function emailHTML({ nome, link, site }) {
  return `<div style="margin:0;padding:0;background:#0b1a33;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#0b1a33;">O sorteio foi feito! Toque no presente para descobrir quem você tirou.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0b1a33;">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

<tr><td align="center" style="padding:0 0 18px 0;font-family:Georgia,'Times New Roman',serif;font-size:15px;font-style:italic;color:#f4c448;">Natal 2026</td></tr>

<tr><td style="background:#fffaf0;border-radius:18px;overflow:hidden;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">

<tr><td style="background:#c8162e;padding:22px 28px 20px 28px;border-radius:18px 18px 0 0;">
<div style="font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:1.15;font-weight:bold;color:#ffffff;">Amigo Secreto</div>
<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#ffd9de;padding-top:4px;">O sorteio foi feito e o seu presente já está embrulhado.</div>
</td></tr>

<tr><td style="padding:0;line-height:0;font-size:0;">
<a href="${link}" style="display:block;"><img src="cid:presente@natal" width="600" alt="Um presente vermelho com laço dourado pulando na neve, numa noite de Natal" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></a>
</td></tr>

<tr><td style="padding:0;line-height:0;font-size:0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td>
</tr></table>
</td></tr>

<tr><td style="padding:30px 32px 8px 32px;font-family:Arial,Helvetica,sans-serif;color:#1d2433;">
<div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#0b1a33;font-weight:bold;">Olá, ${esc(nome)}!</div>
<p style="font-size:16px;line-height:1.6;margin:12px 0 0 0;color:#3a4256;">Para manter o segredo, <b style="color:#1d2433;">o nome de quem você tirou não aparece neste e-mail</b>. Ele está guardado dentro do presente: toque no botão quando ninguém estiver olhando e o laço se desfaz na sua tela.</p>
</td></tr>

<tr><td align="center" style="padding:24px 32px 8px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td align="center" style="background:#f4c448;border-radius:999px;border-bottom:4px solid #c99418;">
<a href="${link}" style="display:inline-block;padding:16px 36px;font-family:Arial,Helvetica,sans-serif;font-size:18px;font-weight:bold;color:#5a1010;text-decoration:none;">Abrir meu presente</a>
</td></tr></table>
</td></tr>

<tr><td align="center" style="padding:10px 32px 28px 32px;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#6b7386;">
Ainda sem ideia? <a href="${site}/#participantes" style="color:#c8162e;font-weight:bold;text-decoration:underline;">Veja a lista de desejos de todo mundo</a>
</td></tr>

<tr><td style="padding:0 32px;"><div style="border-top:1px dashed #e6d9bf;height:1px;line-height:1px;font-size:0;">&nbsp;</div></td></tr>

<tr><td style="padding:18px 32px 24px 32px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#8a8f9c;">
<b style="color:#3a4256;">Guarde este e-mail.</b> Para ver de novo quem você tirou, é só abrir este e-mail e tocar outra vez em "Abrir meu presente". O link é só seu: não encaminhe. E nada de contar pra ninguém até o dia da troca!
</td></tr>

</table>
</td></tr>

<tr><td align="center" style="padding:20px 0 0 0;font-family:Georgia,'Times New Roman',serif;font-size:14px;font-style:italic;color:#8fa3c4;">Feliz Natal e boas festas</td></tr>

</table>
</td></tr>
</table>
</div>`;
}

export async function sendRevealEmail({ to, nome, link, site, teste = false }) {
  const text = `Olá, ${nome}! O sorteio do Amigo Secreto de Natal foi feito. Para manter o segredo, o nome de quem você tirou não aparece neste e-mail. Abra seu presente aqui: ${link}`;
  return getTransport().sendMail({
    from: { name: 'Amigo Secreto de Natal', address: process.env.GMAIL_USER },
    to,
    subject: teste ? '🎁 Seu amigo secreto foi sorteado! (teste)' : '🎁 Seu amigo secreto foi sorteado!',
    text,
    html: emailHTML({ nome, link, site }),
    attachments: [gifAttachment(site)],
  });
}
