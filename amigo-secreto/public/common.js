window.AS = (() => {
  const COLORS = ['#c8162e', '#145c3c', '#1f5fae', '#b8790a', '#7b2d8e', '#d4572a', '#0f7a78', '#a3143a'];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const col = (i) => COLORS[i % COLORS.length];
  const initial = (n) => esc((String(n).trim()[0] || '?').toUpperCase());
  const safeLink = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

  function lights(el) {
    if (!el) return;
    el.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="--c:${['#ff5a64', '#ffd65a', '#78e696', '#7cc4ff'][i % 4]};--d:${(i % 5) * 0.35}s"></i>`).join('');
  }

  const wishHTML = (wishes) => `<ul class="wish">${wishes && wishes.length
    ? wishes.map((w) => `<li><span class="t">${esc(w.t)}${w.d ? `<small style="display:block;color:#5d6578;white-space:pre-line">${esc(w.d)}</small>` : ''}${safeLink(w.link) ? ` <a href="${esc(w.link)}" target="_blank" rel="noopener noreferrer">ver</a>` : ''}</span><span class="p">${esc(w.p || '')}</span></li>`).join('')
    : '<li class="empty">Lista de desejos ainda não chegou.</li>'}</ul>`;

  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    const p = (d) => `${(150 + 260 * Math.cos(a + d)).toFixed(1)} ${(150 + 260 * Math.sin(a + d)).toFixed(1)}`;
    return `<path d="M150 150 L${p(-0.08)} L${p(0.08)}Z" fill="#ffcf4a" opacity=".2"/>`;
  }).join('');
  const dots = [[56, 170], [90, 206], [56, 250], [110, 268], [176, 180], [240, 214], [230, 270]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#e8404f"/>`).join('');
  const GIFT = `<svg viewBox="0 -60 300 380" aria-hidden="true">
 <g id="rays">${rays}</g>
 <ellipse cx="150" cy="306" rx="130" ry="12" fill="#000" opacity=".25"/>
 <g id="box">
  <rect x="30" y="130" width="240" height="172" rx="10" fill="#c8162e"/>
  <rect x="200" y="130" width="70" height="172" fill="#8f0e22"/>${dots}
  <rect x="132" y="130" width="36" height="172" fill="#f4c448"/><rect x="156" y="130" width="12" height="172" fill="#c99418"/>
  <g id="lid">
   <rect x="16" y="88" width="268" height="52" rx="10" fill="#e8404f"/>
   <rect x="16" y="124" width="268" height="16" fill="#c8162e"/><rect x="212" y="92" width="72" height="48" fill="#c8162e"/>
   <rect x="132" y="88" width="36" height="52" fill="#f4c448"/>
   <ellipse cx="108" cy="62" rx="46" ry="34" fill="#f4c448" transform="rotate(-18 108 62)"/><ellipse cx="112" cy="66" rx="22" ry="16" fill="#c99418" transform="rotate(-18 112 66)"/>
   <ellipse cx="192" cy="62" rx="46" ry="34" fill="#f4c448" transform="rotate(18 192 62)"/><ellipse cx="188" cy="66" rx="22" ry="16" fill="#c99418" transform="rotate(18 188 66)"/>
   <path d="M140 84 L118 128 L132 124 L146 90Z M160 84 L182 128 L168 124 L154 90Z" fill="#c99418"/>
   <circle cx="150" cy="82" r="18" fill="#ffd666"/>
  </g>
 </g></svg>`;

  const fmtDate = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

  return { esc, col, initial, lights, wishHTML, GIFT, fmtDate };
})();
