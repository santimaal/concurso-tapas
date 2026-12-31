// Musica original de concurso, tocada en directo por el navegador (sin archivos de audio).
// Cada compas tiene 8 corcheas; los numeros son notas MIDI y 0 es silencio.
const TEMA = {
  acordes: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62], [57, 60, 64], [50, 53, 57], [52, 56, 59], [57, 60, 64]],
  a: [[69, 0, 72, 69, 0, 76, 0, 74], [72, 0, 69, 0, 67, 69, 0, 0], [65, 0, 69, 72, 0, 77, 0, 76], [74, 0, 71, 0, 67, 71, 74, 0],
    [76, 0, 72, 76, 0, 81, 0, 79], [77, 76, 74, 0, 69, 0, 74, 0], [71, 0, 74, 0, 80, 0, 76, 74], [72, 0, 69, 0, 69, 0, 0, 0]],
  b: [[81, 0, 0, 76, 0, 0, 72, 0], [0, 0, 74, 76, 0, 72, 0, 0], [77, 0, 0, 72, 0, 0, 69, 0], [0, 0, 71, 74, 0, 79, 0, 0],
    [81, 0, 0, 84, 0, 0, 81, 0], [77, 0, 74, 0, 77, 0, 74, 0], [76, 0, 80, 0, 83, 0, 80, 0], [81, 0, 76, 0, 69, 0, 0, 0]],
};
function orquesta(ctx, salida) {
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const soplo = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate), datos = soplo.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  function tono(t, f, vol, dura, tipo = 'sine', hasta = f) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    if (hasta !== f) o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dura);
    o.connect(g).connect(salida); o.start(t); o.stop(t + dura + .02);
  }
  function ruido(t, f, vol, dura) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = soplo; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.4;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dura);
    s.connect(b).connect(g).connect(salida); s.start(t); s.stop(t + dura);
  }
  // ---- caja: se calcula muestra a muestra, con parche, bordones y baqueta ----
  const sr = ctx.sampleRate;
  function baquetazo(fuerza) {
    const d = new Float32Array(Math.floor(sr * .3)), afina = 1 + (Math.random() - .5) * .03, cola = .035 + .05 * fuerza;
    let grave = 0, fase = 0, fase2 = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr, r = Math.random() * 2 - 1;
      grave += (r - grave) * .22; // lo que queda al restarlo es el siseo de los bordones
      fase += 2 * Math.PI * (186 + 70 * Math.exp(-t / .009)) * afina / sr; fase2 += 2 * Math.PI * 334 * afina / sr;
      const bordon = (r - grave) * (.6 * Math.exp(-t / .012) + .8 * Math.exp(-t / cola)) * Math.min(1, t / .0015);
      const parche = Math.sin(fase) * Math.exp(-t / .04) * .2 + Math.sin(fase2) * Math.exp(-t / .025) * .12;
      d[i] = bordon + parche + r * Math.exp(-t / .0012) * .3 * fuerza;
    }
    return d;
  }
  let sala;
  function conSala(nodo, cuanto) {
    if (!sala) {
      const largo = Math.floor(sr * 1.1), ir = ctx.createBuffer(2, largo, sr);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 0; for (let i = 0; i < largo; i++) { s += (Math.random() * 2 - 1 - s) * .45; d[i] = s * Math.exp(-i / sr / .24) * Math.min(1, i / sr / .008); } }
      sala = ctx.createConvolver(); sala.buffer = ir; sala.connect(salida);
    }
    const g = ctx.createGain(); g.gain.value = cuanto;
    nodo.connect(salida); nodo.connect(g).connect(sala);
  }
  function sonar(t, datos, vol, cuanto) {
    const b = ctx.createBuffer(1, datos.length, sr), s = ctx.createBufferSource(), g = ctx.createGain();
    b.copyToChannel(datos, 0); s.buffer = b; g.gain.value = vol;
    s.connect(g); conSala(g, cuanto); s.start(t);
    return { s, g };
  }
  const marimba = (t, m, v = .3) => { tono(t, hz(m), v, .42); tono(t, hz(m) * 4, v * .22, .09); };
  const bajo = (t, m, v = .32) => tono(t, hz(m - 12), v, .3, 'triangle');
  const bombo = t => tono(t, 130, .5, .17, 'sine', 42);
  const palmas = t => ruido(t, 1700, .34, .13);
  const cascabel = (t, v) => { ruido(t, 8200, v, .07); tono(t, 5300, v * .1, .06); };
  return {
    // Toca la corchea n que empieza en t.
    paso(n, t, seg, tenso) {
      const compas = Math.floor(n / 8), c = n % 8, ac = TEMA.acordes[compas % 8], nota = (Math.floor(compas / 8) % 2 ? TEMA.b : TEMA.a)[compas % 8][c];
      if (tenso) {
        bajo(t, 57 + (c % 2 ? 1 : 0), .3); cascabel(t, .12);
        if (c % 2 === 0) bombo(t);
        return;
      }
      if (nota) marimba(t, nota);
      if (c === 0 || c === 3 || c === 6) bajo(t, c === 6 ? ac[2] : ac[0]);
      if (c % 2) for (const m of ac) marimba(t, m + 12, .05);
      if (c === 0 || c === 4) bombo(t);
      if (c === 2 || c === 6) palmas(t);
      cascabel(t, c % 2 ? .07 : .13); cascabel(t + seg / 2, .04);
    },
    pitido(t, ultimo) { tono(t, ultimo ? 1175 : 784, .3, ultimo ? .5 : .16, 'triangle'); },
    // Redoble cerrado: dos manos que se alternan y cada baqueta rebota varias veces, cada vez mas junto y mas flojo.
    rollo(t, dura) {
      const mezcla = new Float32Array(Math.ceil(sr * (dura + .4)));
      const manos = [0, 1].map(() => [.35, .6, .85].map(f => [0, 1, 2].map(() => baquetazo(f))));
      const poner = (d, k, v) => { const i0 = Math.max(0, Math.floor(d * sr)); for (let i = 0; i < k.length && i0 + i < mezcla.length; i++) mezcla[i0 + i] += k[i] * v; };
      for (let d = 0, mano = 0; d < dura; mano ^= 1) {
        const p = d / dura, fuerza = (.13 + .87 * p ** 1.9) * (mano ? .88 : 1) * (.88 + Math.random() * .24);
        const capa = manos[mano][p < .45 ? 0 : p < .8 ? 1 : 2];
        let hueco = .027 + Math.random() * .005, r = d, v = fuerza;
        for (let k = 0; k < 6 && r < dura; k++) {
          poner(r, capa[Math.floor(Math.random() * 3)], v * (.9 + Math.random() * .2));
          r += hueco; hueco *= .84; v *= .74;
        }
        d += (.088 - .02 * p) * (.93 + Math.random() * .14);
      }
      let pico = 0; for (const x of mezcla) pico = Math.max(pico, Math.abs(x));
      const datos = mezcla.map(x => x / pico), b = ctx.createBuffer(1, datos.length, sr);
      b.copyToChannel(datos, 0);
      const s = ctx.createBufferSource(), brillo = ctx.createBiquadFilter(), g = ctx.createGain();
      brillo.type = 'lowpass'; brillo.Q.value = .3;
      brillo.frequency.setValueAtTime(4800, t); brillo.frequency.exponentialRampToValueAtTime(14000, t + dura); // flojo suena mas apagado
      s.buffer = b; g.gain.value = .85;
      s.connect(brillo).connect(g); conSala(g, .3); s.start(t);
    },
    golpe(t) {
      sonar(t, baquetazo(1), .75, .5);
      tono(t, 120, .8, .4, 'sine', 38); ruido(t, 6200, .4, 1.5); ruido(t, 9500, .3, 1.1);
      for (const m of [60, 64, 67, 72]) tono(t, hz(m), .13, .8, 'triangle');
    },
    fanfarria(t) {
      [[0, 67], [.13, 67], [.26, 67], [.39, 72], [.65, 71], [.78, 72], [.91, 76]].forEach(([d, m]) => { tono(t + d, hz(m), .2, .3, 'triangle'); tono(t + d, hz(m - 12), .12, .3, 'square'); });
      for (const m of [60, 67, 72, 76, 79]) tono(t + 1.17, hz(m), .13, 1.5, 'triangle');
      for (let i = 0; i < 10; i++) cascabel(t + 1.17 + i * .09, .16);
      bombo(t); bombo(t + .39); bombo(t + 1.17); palmas(t + 1.17);
    },
  };
}
const VOLUMEN = .8;
// Redoble y golpe grabados: «Assorted Rimshots», de Kevin MacLeod (incompetech.com), CC BY 3.0, recortado en dos.
const GRABADO = {};
for (const n of ['redoble', 'golpe']) GRABADO[n] = fetch(n + '.wav').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
const musica = (() => {
  let ctx, fondo, efectos, toca, reloj, n = 0, cuando = 0, tenso = false, callada = false, cinta = {}, rollo = null, quiere = guarda.leer('musica') !== false, avisar = () => {};
  const suena = () => quiere && ctx?.state === 'running';
  function programar() {
    if (!suena() || callada) return;
    if (cuando < ctx.currentTime) cuando = ctx.currentTime + .06;
    const margen = document.hidden ? 1.6 : .35; // en segundo plano el navegador frena los relojes
    while (cuando < ctx.currentTime + margen) {
      const seg = 60 / (tenso ? 156 : 122) / 2;
      toca.paso(n++, cuando, seg, tenso);
      cuando += seg;
    }
  }
  async function arrancar() {
    if (!quiere) return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const freno = ctx.createDynamicsCompressor();
        freno.connect(ctx.destination);
        fondo = ctx.createGain(); efectos = ctx.createGain();
        fondo.gain.value = callada ? 0 : VOLUMEN; efectos.gain.value = 1;
        fondo.connect(freno); efectos.connect(freno);
        toca = orquesta(ctx, fondo); toca.efectos = orquesta(ctx, efectos);
        for (const n of ['redoble', 'golpe']) GRABADO[n].then(b => b && ctx.decodeAudioData(b)).then(b => { if (b) cinta[n] = b; }).catch(() => {}); // si falla, suena el sintetizado
        ctx.onstatechange = () => avisar();
        reloj = setInterval(programar, 90);
      }
      await ctx.resume();
      programar();
    } catch { /* sin audio en este navegador */ }
    avisar();
  }
  return {
    suena, arrancar,
    alCambiar(f) { avisar = f; f(); },
    alternar() {
      quiere = !suena();
      guarda.poner('musica', quiere);
      if (quiere) return arrancar();
      ctx?.suspend().then(avisar);
    },
    tension(si) { if (si !== tenso) { tenso = si; n = 0; } },
    pitido(ultimo) { if (suena()) toca.efectos.pitido(ctx.currentTime + .02, ultimo); },
    fanfarria() {
      if (!suena()) return;
      toca.efectos.fanfarria(ctx.currentTime + .08);
    },
    // En la presentacion no hay musica de fondo, solo efectos.
    fondo(si) {
      callada = !si;
      if (!ctx) return;
      const g = fondo.gain, t = ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(si ? VOLUMEN : 0, t + .3);
      programar();
    },
    redoble(dura) {
      if (!suena()) return;
      rollo = ctx.createGain(); rollo.connect(efectos);
      const t = ctx.currentTime + .03, b = cinta.redoble;
      if (!b) return orquesta(ctx, rollo).rollo(t, dura);
      const s = ctx.createBufferSource(), g = ctx.createGain(), d = Math.min(dura, b.duration);
      s.buffer = b; s.connect(g).connect(rollo);
      g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(3, t + d); // va creciendo hasta el golpe
      s.start(t, b.duration - d);
    },
    // Corta el redoble; si se descubre un plato, con golpe y, si gana, fanfarria.
    cortar(golpe, gana) {
      if (rollo) { const g = rollo.gain, t = ctx.currentTime; g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + .04); rollo = null; }
      if (!golpe || !suena()) return;
      if (cinta.golpe) { const s = ctx.createBufferSource(); s.buffer = cinta.golpe; s.connect(efectos); s.start(ctx.currentTime + .02); }
      else toca.efectos.golpe(ctx.currentTime + .03);
      if (gana) toca.efectos.fanfarria(ctx.currentTime + .45);
    },
  };
})();
// Voz del presentador: la mas natural que traiga el navegador en espanol, o la elegida en Ajustes. Si no hay, todo sigue igual pero sin voz.
const voz = (() => {
  const s = window.speechSynthesis, pausa = ms => new Promise(r => setTimeout(r, ms));
  let frase = null, turno = 0; // la frase se guarda para que el navegador no la descarte a medias
  const nota = v => (/natural|neural|premium/i.test(v.name) ? 8 : /enhanced|mejorada/i.test(v.name) ? 6 : /google/i.test(v.name) ? 4 : /m[oó]nica|jorge|marisol|elvira|[aá]lvaro|helena|laura|pablo/i.test(v.name) ? 3 : 0) + (/^es[-_]ES/i.test(v.lang) ? 3 : 0);
  // Las voces de broma del Mac (Eddy, Flo, Grandma...) no se ofrecen.
  const voces = () => { const l = (s?.getVoices() || []).filter(v => /^es\b/i.test(v.lang.replace('_', '-')) && !/^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i.test(v.name)), e = guarda.leer('voz'); return l.sort((a, b) => (b.voiceURI === e) - (a.voiceURI === e) || nota(b) - nota(a)); };
  voces(); // la lista se carga al pedirla por primera vez
  // Se resuelve con lo que ha durado, o pasado un tiempo prudente si el navegador no avisa.
  const una = (texto, v) => new Promise(listo => {
    const f = frase = new SpeechSynthesisUtterance(texto), t = Date.now(), fin = () => { clearTimeout(tope); listo(Date.now() - t); }, tope = setTimeout(fin, 2500 + texto.length * 110);
    f.voice = v; f.lang = v.lang; f.onend = f.onerror = fin;
    s.speak(f);
  });
  return {
    voces,
    hay: () => musica.suena() && voces().length > 0,
    callar() { turno++; frase = null; s?.cancel(); },
    async decir(...frases) {
      this.callar();
      const mio = turno;
      for (const [i, x] of frases.entries()) {
        if (i) await pausa(280);
        // Si se corta al instante es que ha fallado: se reintenta con la siguiente voz.
        for (let k = 0; k < 3 && mio === turno; k++) { const l = voces(); if (!l.length || await una(x, l[k % l.length]) > 200) break; await pausa(120); }
      }
    },
  };
})();
