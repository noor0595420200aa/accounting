// Draws a stylised abaya silhouette (placeholder for real product photos)
function abaya(color, opt = {}) {
  const trim = opt.trim || 'none';
  const id = 'g' + Math.random().toString(36).slice(2, 8);
  const body = `M88 26 Q100 34 112 26 L134 36 Q156 46 164 72 L182 158 Q184 168 172 170 L160 128 L152 104 L168 290 Q100 304 32 290 L48 104 L40 128 L28 170 Q16 168 18 158 L36 72 Q44 46 66 36 Z`;
  const trimEl = trim === 'gold'
    ? `<path d="M100 32 L100 296" stroke="#c9a46b" stroke-width="3"/><path d="M160 128 L172 170 M40 128 L28 170" stroke="#c9a46b" stroke-width="3"/>
       <path d="M92 60 q8 6 16 0 M92 80 q8 6 16 0 M92 100 q8 6 16 0" stroke="#c9a46b" stroke-width="1.6" fill="none"/>`
    : trim === 'lace'
    ? `<path d="M34 286 Q100 300 166 286" stroke="${opt.trimColor || '#fff'}" stroke-width="5" stroke-dasharray="3 3" fill="none" opacity=".8"/>
       <path d="M30 164 L42 124 M170 164 L158 124" stroke="${opt.trimColor || '#fff'}" stroke-width="4" stroke-dasharray="3 3" opacity=".8"/>`
    : trim === 'belt'
    ? `<path d="M50 130 Q100 140 150 130" stroke="${opt.trimColor || '#000'}" stroke-width="7" fill="none" opacity=".55"/>`
    : `<path d="M100 32 L100 296" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>`;
  return `<svg viewBox="0 0 200 310" xmlns="http://www.w3.org/2000/svg" class="${opt.cls || ''}">
    <defs><linearGradient id="${id}" x1="0" x2="1">
      <stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".3" stop-color="#fff" stop-opacity=".10"/>
      <stop offset=".55" stop-color="#000" stop-opacity=".05"/><stop offset=".75" stop-color="#fff" stop-opacity=".08"/>
      <stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
    <ellipse cx="100" cy="300" rx="80" ry="7" fill="rgba(0,0,0,.12)"/>
    <path d="${body}" fill="${color}"/>
    <path d="${body}" fill="url(#${id})"/>
    <path d="M70 120 Q66 210 58 288 M130 120 Q134 210 142 288 M100 110 Q96 200 92 294" stroke="rgba(0,0,0,.12)" stroke-width="1.4" fill="none"/>
    ${trimEl}
  </svg>`;
}
document.querySelectorAll('[data-abaya]').forEach(el => {
  const [c, trim, tc] = el.dataset.abaya.split('|');
  el.insertAdjacentHTML('beforeend', abaya(c, { trim, trimColor: tc, cls: el.dataset.cls || '' }));
});
