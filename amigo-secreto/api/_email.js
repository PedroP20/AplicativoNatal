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

// "da Vó Bia", "de Pedro"
const daDe = (n) => `${/^v[óo](\s|$)/i.test(n) ? 'da' : 'de'} ${n}`;

// Um bloco numerado com o seu próprio botão (usado no e-mail de quem recebe também por outra pessoa).
function giftBox({ num, color, light, title, sub, btn, link }) {
  return `<tr><td style="padding:14px 24px 0 24px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${light};border:3px solid ${color};border-radius:16px;">
<tr><td style="padding:18px 18px 20px 18px;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" style="width:46px;"><div style="width:42px;height:42px;line-height:42px;border-radius:21px;background:${color};color:#ffffff;font-size:24px;font-weight:bold;text-align:center;">${num}</div></td>
<td valign="middle" style="padding-left:12px;font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.2;font-weight:bold;color:${color};">${title}</td>
</tr></table>
<p style="font-size:16px;line-height:1.55;margin:12px 0 16px 0;color:#1d2433;">${sub}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td align="center" style="background:${color};border-radius:999px;">
<a href="${link}" style="display:block;padding:16px 12px;font-family:Arial,Helvetica,sans-serif;font-size:19px;font-weight:bold;color:#ffffff;text-decoration:none;">${btn}</a>
</td></tr></table>
</td></tr></table>
</td></tr>`;
}

export function emailHTML({ nome, link, site, wards = [] }) {
  const multi = wards.length > 0;
  const outros = wards.map((w) => esc(w.nome)).join(' e ');
  const outrosDaDe = wards.map((w) => daDe(esc(w.nome))).join(' e ');
  const total = wards.length + 1;
  const numWord = ['', 'UM', 'DOIS', 'TRÊS', 'QUATRO'][total] || String(total);
  return `<div style="margin:0;padding:0;background:#0b1a33;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#0b1a33;">${multi ? `${esc(nome)}, aqui estão o seu amigo secreto e o ${outrosDaDe}. Cada um tem o seu botão.` : 'O sorteio foi feito! Toque no presente para descobrir quem você tirou.'}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0b1a33;">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

<tr><td align="center" style="padding:0 0 18px 0;font-family:Georgia,'Times New Roman',serif;font-size:15px;font-style:italic;color:#f4c448;">Natal 2026</td></tr>

<tr><td style="background:#fffaf0;border-radius:18px;overflow:hidden;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">

<tr><td style="background:#c8162e;padding:22px 28px 20px 28px;border-radius:18px 18px 0 0;">
<div style="font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:1.15;font-weight:bold;color:#ffffff;">Amigo Secreto</div>
<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#ffd9de;padding-top:4px;">${multi ? `Este e-mail tem <b style="color:#ffffff;">${numWord} presentes</b>: o seu e o ${outrosDaDe}.` : 'O sorteio foi feito e o seu presente já está embrulhado.'}</div>
</td></tr>

<tr><td style="padding:0;line-height:0;font-size:0;">
<a href="${multi ? `${site}/#como-funciona` : link}" style="display:block;"><img src="cid:presente@natal" width="600" alt="Um presente vermelho com laço dourado pulando na neve, numa noite de Natal" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></a>
</td></tr>

<tr><td style="padding:0;line-height:0;font-size:0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td><td height="8" style="background:#c8162e;">&nbsp;</td><td height="8" style="background:#ffffff;">&nbsp;</td>
</tr></table>
</td></tr>

${multi ? `<tr><td style="padding:30px 32px 4px 32px;font-family:Arial,Helvetica,sans-serif;color:#1d2433;">
<div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#0b1a33;font-weight:bold;">Olá, ${esc(nome)}!</div>
<p style="font-size:16px;line-height:1.6;margin:12px 0 0 0;color:#3a4256;">Como ${wards.length === 1 && /^v[óo](\s|$)/i.test(wards[0].nome) ? 'a ' : ''}${outros} não ${wards.length > 1 ? 'têm' : 'tem'} celular, o amigo secreto ${wards.length > 1 ? 'deles' : outrosDaDe} também veio para você. <b style="color:#1d2433;">São ${total === 2 ? 'dois sorteios diferentes' : `${total} sorteios diferentes`}, cada um com o seu botão.</b> Não misture!</p>
</td></tr>
${giftBox({ num: 1, color: '#c8162e', light: '#fff0f2', title: `O SEU amigo secreto`, sub: `Este é <b>só para você, ${esc(nome)}</b>. Abra quando ninguém estiver olhando.`, btn: `Abrir o MEU presente (${esc(nome)})`, link })}
${wards.map((w, i) => giftBox({ num: i + 2, color: '#145c3c', light: '#eef8f1', title: `O amigo secreto ${daDe(esc(w.nome).toUpperCase())}`, sub: `Este <b>não é o seu</b>: é o de <b>${esc(w.nome)}</b>. Abra junto com ${esc(w.nome)} e conte o nome só para ${/^v[óo]/i.test(w.nome) ? 'ela' : 'essa pessoa'}.`, btn: `Abrir o presente ${daDe(esc(w.nome).toUpperCase())}`, link: w.link })).join('\n')}
<tr><td style="padding:16px 32px 4px 32px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#3a4256;">
<b style="color:#1d2433;">Dica:</b> cada presente abre uma página que mostra, em letras grandes, de quem ele é. Se aparecer o nome de outra pessoa, é só fechar.
</td></tr>
<tr><td align="center" style="padding:10px 32px 28px 32px;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#6b7386;">
Ainda sem ideia? <a href="${site}/#participantes" style="color:#c8162e;font-weight:bold;text-decoration:underline;">Veja a lista de desejos de todo mundo</a>
</td></tr>

` : `<tr><td style="padding:30px 32px 8px 32px;font-family:Arial,Helvetica,sans-serif;color:#1d2433;">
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

`}<tr><td style="padding:0 32px;"><div style="border-top:1px dashed #e6d9bf;height:1px;line-height:1px;font-size:0;">&nbsp;</div></td></tr>

<tr><td style="padding:18px 32px 24px 32px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#8a8f9c;">
<b style="color:#3a4256;">Guarde este e-mail.</b> ${multi ? `Para ver de novo, é só abrir este e-mail e tocar outra vez no botão certo: o vermelho (1) é o seu, o verde é o ${outrosDaDe}. Os links são só de vocês: não encaminhe.` : 'Para ver de novo quem você tirou, é só abrir este e-mail e tocar outra vez em "Abrir meu presente". O link é só seu: não encaminhe.'} E nada de contar pra ninguém até o dia da troca!
</td></tr>

</table>
</td></tr>

<tr><td align="center" style="padding:20px 0 0 0;font-family:Georgia,'Times New Roman',serif;font-size:14px;font-style:italic;color:#8fa3c4;">Feliz Natal e boas festas</td></tr>

</table>
</td></tr>
</table>
</div>`;
}

export async function sendRevealEmail({ to, nome, link, site, wards = [], teste = false, prefix = '' }) {
  const multi = wards.length > 0;
  const outros = wards.map((w) => daDe(w.nome)).join(' e ');
  const text = multi
    ? `Olá, ${nome}! O sorteio do Amigo Secreto de Natal foi feito. Este e-mail tem ${wards.length + 1} presentes, cada um com o seu link.\n\n1) O SEU amigo secreto (só para você, ${nome}): ${link}\n${wards.map((w, i) => `${i + 2}) O amigo secreto ${daDe(w.nome)} (abra junto com ${w.nome}): ${w.link}`).join('\n')}\n\nOs nomes não aparecem neste e-mail.`
    : `Olá, ${nome}! O sorteio do Amigo Secreto de Natal foi feito. Para manter o segredo, o nome de quem você tirou não aparece neste e-mail. Abra seu presente aqui: ${link}`;
  const subject = multi ? `🎁 ${nome}, seu amigo secreto e o ${outros} foram sorteados!` : '🎁 Seu amigo secreto foi sorteado!';
  return getTransport().sendMail({
    from: { name: 'Amigo Secreto de Natal', address: process.env.GMAIL_USER },
    to,
    subject: prefix + (teste ? `${subject} (teste)` : subject),
    text,
    html: emailHTML({ nome, link, site, wards }),
    attachments: [gifAttachment(site)],
  });
}

// Relatório da simulação: só para o organizador.
export async function sendSimReport({ to, rows, checks, emails, site }) {
  const ok = checks.every((c) => c.ok);
  const li = checks.map((c) => `<li style="margin:4px 0;">${c.ok ? '✅' : '❌'} ${esc(c.t)}</li>`).join('');
  const tr = rows.map((r, i) => `<tr style="background:${i % 2 ? '#fff' : '#fbf5e8'};">
<td style="padding:8px;border-bottom:1px solid #eee;color:#8a8f9c;">${i + 1}</td>
<td style="padding:8px;border-bottom:1px solid #eee;"><b>${esc(r.giver)}</b></td>
<td style="padding:8px;border-bottom:1px solid #eee;">➜</td>
<td style="padding:8px;border-bottom:1px solid #eee;color:#c8162e;"><b>${esc(r.target)}</b></td>
<td style="padding:8px;border-bottom:1px solid #eee;font-size:13px;color:#5d6578;">${esc(r.inbox)}</td>
<td style="padding:8px;border-bottom:1px solid #eee;font-size:13px;"><a href="${r.link}" style="color:#145c3c;font-weight:bold;">abrir</a></td></tr>`).join('');
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#1d2433;max-width:680px;margin:0 auto;padding:16px;">
<div style="background:#0b1a33;color:#f4c448;border-radius:14px;padding:18px 20px;"><div style="font-size:22px;font-weight:bold;">Simulação do sorteio</div>
<div style="color:#a9b8d3;font-size:14px;margin-top:4px;">Só você recebeu isto. Nada foi gravado: o sorteio de verdade continua por fazer e vai sair diferente.</div></div>
<h3 style="margin:18px 0 6px;color:${ok ? '#145c3c' : '#b00020'};">${ok ? 'Tudo certo' : 'Algo deu errado'}</h3><ul style="padding-left:18px;margin:0;">${li}</ul>
<h3 style="margin:18px 0 6px;">Quem tirou quem (nesta simulação)</h3>
<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:15px;">
<tr style="text-align:left;color:#5d6578;font-size:13px;"><th style="padding:8px;">#</th><th style="padding:8px;">Pessoa</th><th></th><th style="padding:8px;">tirou</th><th style="padding:8px;">e-mail que receberia</th><th style="padding:8px;">página</th></tr>${tr}</table>
<p style="font-size:14px;color:#5d6578;margin-top:16px;">${emails} e-mails seriam enviados (quem recebe por outra pessoa vai junto no e-mail dela). A ordem da tabela segue a corrente do sorteio: cada um tira o próximo, e o último tira o primeiro. Os links "abrir" mostram a página de revelação desta simulação.</p></div>`;
  return getTransport().sendMail({
    from: { name: 'Amigo Secreto de Natal', address: process.env.GMAIL_USER },
    to, subject: `${ok ? '✅' : '❌'} Simulação do sorteio: relatório`, html,
    text: rows.map((r) => `${r.giver} -> ${r.target}`).join('\n'),
  });
}
