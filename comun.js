// Utilidades compartidas por el movil y la tele.
const $ = (s, r = document) => r.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CAT = { tapa: { uno: 'Tapa', varios: 'Tapas' }, postre: { uno: 'Postre', varios: 'Postres' } };
const PREMIO = {
  sabor: { t: 'Mejor sabor', p: '¿Cuáles están más ricos?' },
  presentacion: { t: 'Mejor presentación', p: '¿Cuáles entran más por los ojos?' },
  originalidad: { t: 'Más original', p: '¿Cuáles te han sorprendido más?' },
  navideno: { t: 'Más navideño', p: '¿Cuáles saben más a Navidad?' },
};
const guarda = {
  leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  poner(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado */ } },
};

const DIBUJO = {
  tapa: `<svg viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="166" rx="92" ry="22" fill="#c9d6df"/><ellipse cx="100" cy="160" rx="92" ry="22" fill="#fff"/><ellipse cx="100" cy="160" rx="66" ry="13" fill="#e6eef3"/><path d="M38 132q0-24 62-24t62 24v14q0 18-62 18t-62-18z" fill="#b8692a"/><ellipse cx="100" cy="130" rx="62" ry="21" fill="#f6cf8b"/><path d="M42 122q18-26 38-12t36-6 42 18q4 16-20 14t-36 4-38 0-22-18z" fill="#d8344a"/><path d="M54 120q16-14 32-3t36-4 26 10" fill="none" stroke="#ffc2c8" stroke-width="5" stroke-linecap="round"/><path d="M100 18v92" stroke="#c98a3d" stroke-width="5" stroke-linecap="round"/><ellipse cx="100" cy="84" rx="25" ry="20" fill="#7f9e2b"/><path d="M78 90a25 20 0 0 0 44 2q-20 10-44-2z" fill="#5f7a1a"/><ellipse cx="92" cy="77" rx="7" ry="4" fill="#c5d977"/><ellipse cx="100" cy="50" rx="21" ry="18" fill="#e8402f"/><path d="M81 55a21 18 0 0 0 38 1q-18 8-38-1z" fill="#b82418"/><ellipse cx="93" cy="44" rx="6" ry="3.5" fill="#ffaa9c"/><circle cx="100" cy="17" r="8" fill="#ffc93c"/></svg>`,
  postre: `<svg viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="166" rx="92" ry="22" fill="#c9d6df"/><ellipse cx="100" cy="160" rx="92" ry="22" fill="#fff"/><ellipse cx="100" cy="158" rx="72" ry="15" fill="#a84c12"/><path d="M58 84h84l14 66q-8 14-56 14t-56-14z" fill="#ffd36b"/><path d="M122 84h20l14 66q-4 10-30 13z" fill="#f0b23e"/><path d="M56 84q0-15 44-15t44 15l5 24q-7 8-11-2t-13 2q-3 16-11 3t-15 0q-6 20-13 1t-13-2-13 4-12-6z" fill="#a84c12"/><ellipse cx="100" cy="82" rx="42" ry="12" fill="#c8641d"/><path d="M72 78q-2-14 14-14 0-14 14-14t14 14q16 0 14 14-8 10-28 10t-28-10z" fill="#fff"/><path d="M104 88q22-2 24-10 0-8-6-12 2 14-18 22z" fill="#e3ebf0"/><circle cx="100" cy="44" r="14" fill="#d3122f"/><circle cx="95" cy="39" r="4" fill="#ff9dbd"/><path d="M101 31q2-16 18-20" fill="none" stroke="#0b5d3b" stroke-width="4" stroke-linecap="round"/></svg>`,
};
const urlFoto = n => n.startsWith('data:') ? n : `${NUBE}/storage/v1/object/public/fotos/${encodeURIComponent(n)}`;
const aleatorio = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const imagen = d => `<div class="plato">${d.foto ? `<img src="${urlFoto(d.foto)}" alt="${esc(d.nombre)}">` : DIBUJO[d.cat]}</div>`;

// Guirnalda de luces: dos capas de bombillas que se alternan.
for (const g of document.querySelectorAll('.luces')) {
  const cols = ['#ffc93c', '#ff9dbd', '#7fd6a6', '#fff'];
  const capa = (viva, cable) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 54">${cable ? '<path d="M0 6Q60 34 120 6T240 6" fill="none" stroke="#5c0615" stroke-width="3"/><path d="M120 6Q180 34 240 6" fill="none" stroke="#5c0615" stroke-width="3"/><path d="M120 6Q180-22 240 6" fill="none" stroke="#d3122f" stroke-width="5"/>' : ''}${cols.map((c, i) => { const x = 30 + i * 60, y = 17; return `<rect x="${x - 4}" y="${y - 2}" width="8" height="9" fill="#5c0615"/><path d="M${x} ${y + 6}c11 6 9 20 0 26c-9-6-11-20 0-26z" fill="${c}" opacity="${viva === i % 2 ? 1 : cable ? .55 : 0}"/>`; }).join('')}</svg>`)}")`;
  g.setAttribute('aria-hidden', 'true');
  g.style.backgroundImage = capa(0, true);
  g.innerHTML = '<i></i>';
  g.firstChild.style.backgroundImage = capa(1, false);
}

// Llama a una funcion del servidor (Supabase).
async function rpc(nombre, datos) {
  let r;
  try {
    r = await fetch(`${NUBE}/rest/v1/rpc/concurso_${nombre}`, { method: 'POST', headers: { apikey: LLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(datos), signal: AbortSignal.timeout?.(15000) });
  } catch { throw new Error('No hay conexión. Comprueba tu cobertura y prueba otra vez.'); }
  if (r.status === 204) return null;
  const j = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(j?.code === 'P0001' ? j.message : 'Algo ha fallado. Prueba otra vez.'), { pista: j?.hint });
  return j;
}
async function subirFoto(dato) {
  const bin = Uint8Array.from(atob(dato.split(',')[1]), c => c.charCodeAt(0)), nombre = aleatorio() + '.jpg';
  let r;
  try { r = await fetch(`${NUBE}/storage/v1/object/fotos/${nombre}`, { method: 'POST', headers: { apikey: LLAVE, 'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=31536000' }, body: bin }); } catch { r = null; }
  if (!r?.ok) throw new Error('No se ha podido subir la foto. Prueba otra vez o quítala.');
  return nombre;
}

// Tiempo real: el servidor avisa por websocket de que algo ha cambiado y se pide la vista.
// Por si el aviso se pierde, tambien se pregunta cada pocos segundos.
function conectar(pedir, alLlegar, alFallar) {
  let version = 0, turno = 0, ocupado = false, otra = false, fallos = 0, ws, latido;
  const aviso = Object.assign(document.createElement('div'), { className: 'corte', hidden: true, textContent: 'Sin conexión. Reconectando…' });
  aviso.setAttribute('role', 'status');
  document.body.append(aviso);
  async function mirar(desdeCero) {
    if (desdeCero === true) { version = 0; turno++; }
    if (ocupado) { otra = true; return; }
    ocupado = true;
    const t = turno;
    try {
      const v = await pedir(version);
      fallos = 0; aviso.hidden = true;
      if (v && t === turno) { version = v.version; alLlegar(v); }
    } catch (e) {
      if (e.pista) alFallar?.(e); else if (++fallos > 1) aviso.hidden = false;
      if (!e.pista && !e.message.startsWith('No hay') && !e.message.startsWith('Algo')) console.error(e);
    }
    ocupado = false;
    if (otra) { otra = false; mirar(); }
  }
  function escuchar() {
    clearInterval(latido);
    let n = 0;
    ws = new WebSocket(`${NUBE.replace('https', 'wss')}/realtime/v1/websocket?apikey=${LLAVE}&vsn=1.0.0`);
    const di = (topic, event, payload) => ws.readyState === 1 && ws.send(JSON.stringify({ topic, event, payload, ref: String(++n), join_ref: '1' }));
    ws.onopen = () => {
      di('realtime:concurso', 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } });
      latido = setInterval(() => di('phoenix', 'heartbeat', {}), 25000);
      mirar();
    };
    ws.onmessage = e => { try { if (JSON.parse(e.data).event === 'broadcast') mirar(); } catch { /* mensaje ajeno */ } };
    const este = ws;
    ws.onclose = () => { if (este === ws) { clearInterval(latido); setTimeout(() => { if (este === ws) escuchar(); }, 4000); } };
  }
  mirar(); escuchar();
  setInterval(() => { if (!document.hidden) mirar(); }, 7000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { mirar(); if (ws.readyState > 1) escuchar(); } });
  return () => mirar(true);
}

// Reduce la foto en el propio movil antes de enviarla.
async function reducir(archivo) {
  const u = URL.createObjectURL(archivo);
  try {
    const im = new Image();
    im.src = u;
    await im.decode();
    const e = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * e)); c.height = Math.max(1, Math.round(im.naturalHeight * e));
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .82);
  } finally { URL.revokeObjectURL(u); }
}

// Formulario: nombre, por libre o en grupo, y los 2 platos (o a que grupo unirse).
// borrador: clave de localStorage para no perder lo escrito. Devuelve ponerGrupos().
let nForm = 0;
function ficha(caja, { valor, grupos, boton, enviar, cancelar, borrador }) {
  const n = ++nForm, mio = valor?.grupo ? valor.equipo : null;
  const v = (valor && { ...valor, modo: valor.grupo ? 'grupo' : 'solo' }) || (borrador && guarda.leer(borrador)) || {};
  const platos = v.platos || [{}, {}], fotos = [0, 1].map(i => platos[i]?.foto || null);
  let leyendo = 0, elegido = mio || v.equipo || null; // null: aun no ha elegido; '': grupo nuevo
  caja.innerHTML = `<form class="ficha" novalidate>
    <label class="campo" for="f${n}n">Nombre<input type="text" id="f${n}n" maxlength="30" autocomplete="off" value="${esc(v.nombre)}"></label>
    <fieldset><legend>¿Cómo participas?</legend><div class="tipo" role="radiogroup" aria-label="Cómo participas">
      ${[['solo', 'Por mi cuenta'], ['grupo', 'En grupo']].map(([k, t]) => `<label><input type="radio" id="f${n}m${k}" name="f${n}modo" value="${k}" ${v.modo === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
      <div class="grupos" role="radiogroup" aria-label="Tu grupo"></div></fieldset>
    <div class="platos ficha">${[0, 1].map(i => `<fieldset><legend>Plato ${i + 1}</legend>
      <div class="tipo" role="radiogroup" aria-label="Tipo de plato ${i + 1}">${['tapa', 'postre'].map(c => `<label><input type="radio" id="f${n}c${i}${c}" name="f${n}c${i}" value="${c}" ${platos[i]?.cat === c ? 'checked' : ''}><span>${CAT[c].uno}</span></label>`).join('')}</div>
      <label class="campo" for="f${n}d${i}">Nombre del plato<input type="text" id="f${n}d${i}" maxlength="50" autocomplete="off" value="${esc(platos[i]?.nombre)}"></label>
      <label class="foto"><span></span><input type="file" id="f${n}f${i}" accept="image/*" aria-label="Foto del plato ${i + 1} (opcional)"></label>
      <button type="button" class="no" data-quitar="${i}">Quitar foto</button></fieldset>`).join('')}</div>
    <p class="error" role="alert"></p>
    <button class="si">${esc(boton)}</button>${cancelar ? '<button type="button" class="no" data-cancelar>Cancelar</button>' : ''}</form>`;
  const f = $('form', caja), err = $('.error', f), ok = $('.si', f);
  const modo = () => $(`[name=f${n}modo]:checked`, f)?.value;
  const seUne = () => modo() === 'grupo' && elegido && elegido !== mio;
  const leer = () => ({ nombre: $(`#f${n}n`).value, modo: modo(), equipo: modo() === 'grupo' ? elegido || null : null,
    platos: [0, 1].map(i => ({ nombre: $(`#f${n}d${i}`).value, cat: $(`[name=f${n}c${i}]:checked`, f)?.value, foto: fotos[i] })) });
  const pinta = i => {
    const s = f.querySelectorAll('.foto span')[i];
    s.innerHTML = fotos[i] ? `<img src="${esc(urlFoto(fotos[i]))}" alt="">` : `${DIBUJO[$(`[name=f${n}c${i}]:checked`, f)?.value || 'tapa']}Añadir foto (opcional)`;
    f.querySelector(`[data-quitar="${i}"]`).hidden = !fotos[i];
  };
  function verModo() {
    $('.grupos', f).hidden = modo() !== 'grupo';
    const falta = !modo() || (modo() === 'grupo' && elegido === null);
    $('.platos', f).hidden = falta || !!seUne();
    ok.disabled = falta || leyendo > 0;
  }
  let antes = '';
  function ponerGrupos(gs) {
    const h = JSON.stringify(gs);
    if (h === antes) return;
    antes = h;
    if (elegido && elegido !== mio && !gs.some(g => g.id === elegido)) elegido = mio;
    const foco = document.activeElement?.id, otros = gs.filter(g => g.id !== mio);
    const op = (id, t, s) => `<label><input type="radio" id="f${n}g${id}" name="f${n}eq" value="${id}" ${elegido === id ? 'checked' : ''}><span><b>${esc(t)}</b><small>${esc(s)}</small></span></label>`;
    $('.grupos', f).innerHTML = (mio ? op(mio, valor.con ? `Mi grupo, con ${valor.con}` : 'Mi grupo', 'Si cambias los platos, cambian para todo el grupo') : '')
      + otros.map(g => op(esc(g.id), `Unirme a ${g.nombres}`, 'Sus platos ya están puestos')).join('')
      + op('', mio ? 'Crear otro grupo' : 'Crear un grupo nuevo', 'Pongo yo los 2 platos y los demás se unen')
      + (otros.length || mio ? '' : '<p>Si alguien de tu grupo ya se está apuntando, espera un momento: su grupo saldrá aquí solo.</p>');
    if (foco) document.getElementById(foco)?.focus({ preventScroll: true });
    verModo();
  }
  pinta(0); pinta(1); ponerGrupos(grupos || []); verModo();
  const recordar = () => { if (borrador) { const d = leer(); d.platos.forEach(p => { p.foto = null; }); guarda.poner(borrador, d); } };
  f.addEventListener('input', recordar);
  f.addEventListener('change', async e => {
    const t = e.target;
    if (t.name === `f${n}modo`) { verModo(); return recordar(); }
    if (t.name === `f${n}eq`) { elegido = t.value; verModo(); return recordar(); }
    if (t.type === 'radio') return pinta(+t.name.slice(-1));
    if (t.type !== 'file' || !t.files[0]) return;
    const i = +t.id.slice(-1);
    err.textContent = ''; leyendo++; verModo();
    try { fotos[i] = await reducir(t.files[0]); pinta(i); } catch { err.textContent = 'No se ha podido abrir esa foto. Prueba con otra.'; }
    t.value = ''; leyendo--; verModo();
  });
  f.addEventListener('click', e => {
    const q = e.target.dataset.quitar;
    if (q != null) { fotos[q] = null; pinta(+q); }
    if ('cancelar' in e.target.dataset) cancelar();
  });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (ok.disabled) return;
    err.textContent = ''; ok.disabled = true; ok.textContent = 'Guardando…';
    try {
      if (!seUne()) for (const i of [0, 1]) if (fotos[i]?.startsWith('data:')) fotos[i] = await subirFoto(fotos[i]);
      const d = leer();
      if (seUne()) delete d.platos;
      await enviar(d);
      if (borrador) guarda.poner(borrador, null);
    } catch (x) { err.textContent = x.message; } finally { ok.textContent = boton; verModo(); }
  });
  return ponerGrupos;
}

// Codigo QR (bytes, correccion L, versiones 1 a 5: hasta 106 bytes).
function qr(texto) {
  const dat = [...new TextEncoder().encode(texto)];
  const DC = [0, 19, 34, 55, 80, 108], EC = [0, 7, 10, 15, 20, 26];
  let v = 1;
  while (v < 6 && dat.length > DC[v] - 2) v++;
  if (v > 5) return '<p>La dirección es demasiado larga para el QR.</p>';
  const bits = [];
  const mete = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); };
  mete(4, 4); mete(dat.length, 8); dat.forEach(b => mete(b, 8));
  mete(0, Math.min(4, DC[v] * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const cw = [];
  for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xEC; cw.length < DC[v]; p ^= 0xEC ^ 0x11) cw.push(p);
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> i & 1) * x; } return z; };
  const div = Array(EC[v]).fill(0); div[EC[v] - 1] = 1;
  for (let i = 0, r = 1; i < EC[v]; i++, r = mul(r, 2)) for (let j = 0; j < div.length; j++) { div[j] = mul(div[j], r); if (j + 1 < div.length) div[j] ^= div[j + 1]; }
  const res = Array(EC[v]).fill(0);
  for (const b of cw) { const k = b ^ res.shift(); res.push(0); div.forEach((c, i) => { res[i] ^= mul(c, k); }); }
  const todo = [...cw, ...res], L = 17 + 4 * v;
  const m = Array.from({ length: L }, () => Array(L).fill(0)), fijo = m.map(f => f.slice());
  const pon = (x, y, b) => { if (x >= 0 && y >= 0 && x < L && y < L) { m[y][x] = +b; fijo[y][x] = 1; } };
  for (let i = 0; i < L; i++) { pon(6, i, i % 2 === 0); pon(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [L - 4, 3], [3, L - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); pon(cx + x, cy + y, d !== 2 && d !== 4); }
  if (v > 1) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) pon(L - 7 + x, L - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  const mascara = 2, dato = 1 << 3 | mascara;
  let r = dato;
  for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537;
  const fo = (dato << 10 | r) ^ 0x5412, b = i => fo >>> i & 1;
  for (let i = 0; i < 6; i++) pon(8, i, b(i));
  pon(8, 7, b(6)); pon(8, 8, b(7)); pon(7, 8, b(8));
  for (let i = 9; i < 15; i++) pon(14 - i, 8, b(i));
  for (let i = 0; i < 8; i++) pon(L - 1 - i, 8, b(i));
  for (let i = 8; i < 15; i++) pon(8, L - 15 + i, b(i));
  pon(8, L - 8, 1);
  let k = 0;
  for (let c = L - 1; c >= 1; c -= 2) {
    if (c === 6) c = 5;
    for (let q = 0; q < L; q++) for (let j = 0; j < 2; j++) {
      const x = c - j, y = (c + 1 & 2) === 0 ? L - 1 - q : q;
      if (fijo[y][x]) continue;
      m[y][x] = (k < todo.length * 8 ? todo[k >>> 3] >>> 7 - (k & 7) & 1 : 0) ^ +(x % 3 === 0);
      k++;
    }
  }
  const d = m.map((f, y) => f.map((on, x) => on ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('');
  return `<svg class="qr" viewBox="0 0 ${L + 8} ${L + 8}" role="img" aria-label="Código QR" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${L + 8}v${L + 8}H0z"/><path fill="#1c0308" d="${d}"/></svg>`;
}
