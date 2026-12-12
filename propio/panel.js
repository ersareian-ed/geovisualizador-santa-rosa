// Regla de cota y recorrido de cuatro pasos. Cifras en datos.js; elevación y lotes en cota.js.
(function () {
  const d = INDICADORES, g = n => window['layer_' + n];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const num = t => parseFloat(String(t).replace(/\s/g, '').replace(',', '.'));
  const es = (v, n = 1) => v.toFixed(n).replace('.', ',');
  const el = (t, a, h) => { const e = document.createElement(t); Object.assign(e, a); if (h) e.innerHTML = h; return e; };
  const ZONA = [[-3.44525, -79.97756], [-3.42896, -79.95742]], OFICIAL = 4.5;
  const EQ = { 'Educación': '#0057FF', 'Salud': '#FF0033', 'Emergencias': '#FF9500', 'Seguridad': '#00D8C8', 'Gasolinera': '#FF2BD6' };
  const QUE = {
    'Zona urbana': 'Manzanas, equipamientos y edificaciones.', 'Pastizal y herbazal': 'Vegetación baja, en su mayoría seca en octubre.',
    'Vegetación arbustiva y arbórea': 'Matorral, árboles y vegetación de ribera.', 'Suelo desnudo': 'Suelo expuesto, rellenos y lotes vacíos.',
    'Vías e infraestructura de transporte': 'Calles, caminos, bermas y pista aérea.', 'Cultivo de banano y plátano': 'Plantaciones activas en 2026.',
    'Camaronera': 'Piscinas, diques y canales internos.', 'Cuerpos de agua': 'Ríos, esteros y canales.', 'Área verde y recreativa': 'Redondeles, césped recreativo y cancha.'
  };

  // ---------- terreno por debajo de cualquier cota
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const z = bytes(COTA.z), u = bytes(COTA.u), hz = new Float64Array(256), hu = new Float64Array(256);
  for (let i = 0; i < z.length; i++) if (z[i] < 255) { hz[z[i]]++; if (u[i >> 3] >> (7 - (i & 7)) & 1) hu[z[i]]++; }
  const parte = (h, c) => { let a = 0, t = 0; for (let i = 0; i < 255; i++) { t += h[i]; if (i < Math.round(c * 20)) a += h[i]; } return a / t * 100; };
  const lienzo = el('canvas', { width: COTA.w, height: COTA.h }), ctx = lienzo.getContext('2d'), img = ctx.createImageData(COTA.w, COTA.h);
  map.createPane('cota').style.zIndex = 408;
  map.getPane('cota').style.pointerEvents = 'none';
  const agua = L.svgOverlay(lienzo, COTA.limites, { pane: 'cota', interactive: false });
  function pinta(c) {
    const q = img.data, n = c * 20;
    for (let i = 0, k = 0; i < z.length; i++, k += 4) {
      const p = n - z[i];
      if (z[i] === 255 || p <= 0) { q[k + 3] = 0; continue; }
      if (p < 1.6) { q[k] = 225; q[k + 1] = 250; q[k + 2] = 255; q[k + 3] = 235; continue; }   // orilla
      const f = Math.min(1, p / 60);
      q[k] = 92 - 82 * f; q[k + 1] = 225 - 190 * f; q[k + 2] = 255; q[k + 3] = 150 + 18 * f;
    }
    ctx.putImageData(img, 0, 0);
  }

  // ---------- estructura
  const pos = c => c / 10 * 100;
  const rotulo = el('header', { id: 'rotulo', className: 'vidrio' }, '<h1>Santa Rosa</h1><p>Geovisualizador urbano del norte de la ciudad</p>');
  const sellos = el('div', { id: 'sellos' }, '<img src="propio/utmach.png" alt="Universidad Técnica de Machala"><img src="propio/fic.png" alt="Facultad de Ingeniería Civil">');
  const regla = el('section', { id: 'regla', className: 'vidrio' }, `
    <div class="cota"><span id="v-cota">0,0</span> m<small>sobre el mar</small></div>
    <div class="cana">
      <div class="marcas">${[0, 2, 4.5, 6, 8, 10].map(m => `<span class="${m === 4.5 ? 'guia' : ''}" style="bottom:${pos(m)}%">${String(m).replace('.', ',')}</span>`).join('')}</div>
      <input type="range" min="0" max="10" step="0.1" value="0" aria-label="Cota en metros sobre el nivel del mar">
      <div class="tubo"><div class="liquido"><svg viewBox="0 0 80 9" preserveAspectRatio="none"><path d="M0 9V5q10-5 20 0t20 0 20 0 20 0V9z" fill="#5ce1ff"/></svg></div></div>
    </div>
    <button type="button" class="volver">Volver a 4,5</button>`);
  const nodos = [[8, 66], [35, 80], [63, 38], [92, 22]];
  const curva = 'M0 60 C4 62 5 66 8 66 S24 82 35 80 52 46 63 38 82 24 92 22 98 20 100 20';
  const rec = el('main', { id: 'recorrido', className: 'vidrio' }, `
    <div id="frase" aria-live="polite"></div><div id="dato"></div>
    <div id="pasos">
      <nav id="perfil" aria-label="Recorrido"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${curva} V100 H0Z" fill="rgba(92,225,255,.14)"/><path d="${curva}" fill="none" stroke="#5ce1ff" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
      ${nodos.map((p, i) => `<button type="button" style="left:${p[0]}%;top:${p[1]}%">${i + 1}</button>`).join('')}</nav>
      <div class="mandos"><button type="button" class="ant">Anterior</button><button type="button" class="sig">Siguiente</button></div>
    </div>`);
  const CAPAS = [
    ['Usodelsuelo2026_3', 'Uso del suelo', '#F63100', d.uso.map(x => [x[0], x[3]])], ['Equipamientos_12', 'Equipamientos', '#0057FF', Object.entries(EQ)],
    ['Distanciaaescuelas_7', 'Distancia a escuelas', '#B45CFF', [['250 m', '#7A00FF'], ['500 m', '#B45CFF'], ['1000 m', '#E3B8FF']]],
    ['Distanciaalcentrodesalud_8', 'Distancia a salud', '#FF8A00', [['250 m', '#FF2A00'], ['500 m', '#FF8A00'], ['1000 m', '#FFD000']]],
    ['reasverdesyrecreativas_4', 'Áreas verdes', '#F825D8'], ['Curvasdenivel_6', 'Curvas de nivel', '#D7191C', [['Cota 4,5 m', '#D7191C'], ['Cada 5 m', '#C9A27E'], ['Cada 1 m', '#8a6d55']]],
    ['Redvial_11', 'Red vial', '#FFD966', [['Principal', '#F28E2B'], ['Secundaria', '#FFD966'], ['Local', '#fff'], ['Camino', '#b08d70']]],
    ['Redhdrica_10', 'Ríos y esteros', '#0B3EE3'], ['Cuencahidrogrfica_2', 'Cuenca', '#0099FF'], ['Zonadeestudio_9', 'Límite de la zona', '#777']];
  const abrir = el('button', { id: 'abrir', className: 'vidrio', type: 'button' }, 'Elegir capas');
  const cajon = el('section', { id: 'cajon', className: 'vidrio', hidden: true }, `<h3>Capas del mapa</h3>
    <div class="fichas">${CAPAS.map(c => `<label class="ficha" style="--c:${c[2]}"><input type="checkbox" data-c="${c[0]}"><span>${c[1]}</span></label>`).join('')}</div><div id="clave"></div>
    <h3>Fondo</h3><div class="fichas"><label class="ficha" style="--c:#4d7a4a"><input type="radio" name="f" value="ImagensatelitalEsri_1" checked><span>Satélite</span></label><label class="ficha" style="--c:#e8c58b"><input type="radio" name="f" value="OpenStreetMap_0"><span>Calles</span></label></div>`);
  document.body.prepend(rotulo, sellos, regla, abrir, cajon, rec);
  const $ = s => document.querySelector(s), frase = $('#frase'), dato = $('#dato'), barra = regla.querySelector('input'), volver = regla.querySelector('.volver');
  const nodosB = [...rec.querySelectorAll('#perfil button')];

  // ---------- encuadre
  const margen = () => {
    const w = innerWidth, alto = rec.offsetHeight + 34;
    return { animate: false, paddingTopLeft: w > 720 ? [70, 18] : [12, 140], paddingBottomRight: w > 720 ? [128, alto] : [98, alto] };
  };
  const encuadra = () => map.fitBounds(ZONA, margen());

  // ---------- capas
  const casilla = id => cajon.querySelector(`[data-c="${id}"]`);
  const crecer = L.geoJSON(CRECER.geo, { pane: 'cota', interactive: false, style: { color: '#A2FE5D', weight: 2, fillColor: '#A2FE5D', fillOpacity: .6 } });
  function clave() {
    $('#clave').innerHTML = CAPAS.filter(c => c[3] && casilla(c[0]).checked).map(c => `<div><b>${c[1]}</b>${c[3].map(x => `<span><i style="--c:${x[1]}"></i>${x[0]}</span>`).join('')}</div>`).join('');
  }
  function on(id, v) { v ? map.addLayer(g(id)) : map.removeLayer(g(id)); casilla(id).checked = v; }
  cajon.querySelectorAll('[data-c]').forEach(i => i.onchange = () => {
    on(i.dataset.c, i.checked); clave();
    if (i.dataset.c.startsWith('Cuenca')) i.checked ? map.fitBounds(g(i.dataset.c).getBounds(), margen()) : encuadra();
  });
  cajon.querySelectorAll('[name=f]').forEach(i => i.onchange = () => ['ImagensatelitalEsri_1', 'OpenStreetMap_0'].forEach(n => n === i.value ? map.addLayer(g(n)) : map.removeLayer(g(n))));
  abrir.onclick = () => { cajon.hidden = !cajon.hidden; abrir.textContent = cajon.hidden ? 'Elegir capas' : 'Cerrar capas'; abrir.setAttribute('aria-expanded', !cajon.hidden); };

  // ---------- regla
  let cota = 0, turno = 0, paso = -1;
  function nivel(c, enMapa = true) {
    cota = Math.round(c * 10) / 10;
    barra.value = cota; $('#v-cota').textContent = es(cota); regla.style.setProperty('--nivel', pos(c) + '%'); volver.disabled = cota === OFICIAL;
    if (enMapa) { pinta(c); if (!map.hasLayer(agua)) map.addLayer(agua); }
    const of = cota === OFICIAL;                          // en 4,5 m se usan las cifras publicadas en el informe
    for (const [k, v] of [['zona', of ? num(d.riesgo_pct) : parte(hz, cota)], ['urb', of ? num(d.urbano_bajo) : parte(hu, cota)]]) {
      const n = $('#n-' + k); if (n) { n.textContent = es(v) + ' %'; $('#b-' + k).style.setProperty('--w', v + '%'); }
    }
    const h = $('#n-cota'); if (h) h.textContent = es(cota);
  }
  function subir(hasta, ms) {
    const id = ++turno, de = cota, t0 = performance.now();
    if (quieto) return nivel(hasta);
    setTimeout(() => { if (id === turno && cota !== hasta) { turno++; nivel(hasta); } }, ms + 250);   // por si la pestaña está oculta
    (function p(t) {
      if (id !== turno) return;
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      nivel(k < 1 ? de + (hasta - de) * e : hasta);
      if (k < 1) requestAnimationFrame(p);
    })(t0);
  }
  barra.oninput = () => { const v = +barra.value; turno++; if (paso !== 0) ir(0, false); nivel(v); };
  volver.onclick = () => { if (paso !== 0) ir(0, false); subir(OFICIAL, 700); };

  // ---------- pasos
  const BASE = ['Redhdrica_10', 'Zonadeestudio_9'];
  const PASOS = [
    { t: 'La ciudad creció en lo alto', p: 'Mueve la regla: el azul marca el terreno por debajo de esa cota. No simula inundaciones; solo muestra qué tan bajo es el suelo.', c: ['Equipamientos_12', 'Redvial_11'], agua: 1,
      h: () => `<div class="dos"><div class="entra"><div class="num" id="n-zona"></div><div class="medida"><i id="b-zona" style="--c:#0099ff"></i></div><div class="pie">de toda la zona está bajo <span id="n-cota"></span> m</div></div>
        <div class="entra" style="--n:1"><div class="num" id="n-urb"></div><div class="medida"><i id="b-urb" style="--c:#F63100"></i></div><div class="pie">de la zona urbana está bajo esa cota</div></div></div>
        <div class="pie entra" style="--n:2">La guía del proyecto usa 4,5 m. El modelo de elevación es de 30 m: con otro modelo, el terreno bajo sería el 38 %.</div>` },
    { t: 'Alrededor hay camaroneras, banano y pastizal', p: 'La ciudad ocupa la quinta parte del sector. Toca un color para ver cada uso.', c: ['Usodelsuelo2026_3'],
      h: () => `<div class="mosaico">${d.uso.map((x, i) => `<button type="button" data-i="${i}" style="--p:${x[4]};--c:${x[3]}" aria-label="${x[0]}: ${x[2]} %"></button>`).join('')}</div><div class="ficha-uso entra" id="uso"></div>` },
    { t: 'Faltan áreas verdes y hay un solo centro de salud', p: 'Los anillos muestran la distancia en línea recta al centro de salud 29 de Noviembre.', c: ['Distanciaalcentrodesalud_8', 'Equipamientos_12', 'reasverdesyrecreativas_4'],
      h: () => `<div class="tres">${[[d.verde + ' m²', num(d.verde) / 9 * 100, '#F825D8', 'de área verde por habitante; la referencia es 9 m²'], [d.salud500 + ' %', num(d.salud500), '#FF8A00', 'vive a 500 m o menos del centro de salud'], [d.edu500 + ' %', num(d.edu500), '#B45CFF', 'vive a 500 m o menos de una escuela']]
        .map((x, i) => `<div class="entra" style="--n:${i}"><div class="num cuenta">${x[0]}</div><div class="medida crece"><i style="--w:${x[1]}%;--c:${x[2]}"></i></div><div class="pie">${x[3]}</div></div>`).join('')}</div>
        <div class="pie entra" style="--n:3">Contando solo los espacios públicos seguros, el área verde baja a ${d.verde_publica} m² por habitante.</div>` },
    { t: 'Puede crecer hacia el suroeste', p: 'En verde, suelo desnudo y pastizal por encima de 4,5 m. Es una primera lectura: no considera propiedad, normas ni topografía de detalle.', c: ['Redvial_11'], agua: 1, crecer: 1,
      h: () => `<div class="dos"><div class="entra"><div class="num cuenta">${es(CRECER.ha, 0)} ha</div><div class="medida crece"><i style="--w:100%;--c:#A2FE5D"></i></div><div class="pie">sin construir sobre 4,5 m, en lotes de más de 0,25 ha</div></div>
        <div class="entra" style="--n:1"><div class="num cuenta">${es(CRECER.so, 0)} ha</div><div class="medida crece"><i style="--w:${CRECER.so / CRECER.ha * 100}%;--c:#A2FE5D"></i></div><div class="pie">de ellas están al suroeste</div></div></div>
        <div class="pie entra" style="--n:2">Erick Reyes y Adrian Saya. Geomática, Universidad Técnica de Machala, 2026. Docente: Dr. Carlos E. Sánchez-Mendieta. Datos: Sentinel-2, Esri, ANADEM, Copernicus, INEC y © colaboradores de OpenStreetMap.</div>` }];
  function contar() {
    if (quieto) return;
    dato.querySelectorAll('.cuenta').forEach(n => {
      const f = n.textContent, m = f.match(/^([\d,]+)([^]*)$/), v = num(m[1]), k = (m[1].split(',')[1] || '').length, t0 = performance.now();
      setTimeout(() => { n.textContent = f; }, 1200);
      (function p(t) { const q = Math.min(1, Math.max(0, (t - t0) / 1000)), e = 1 - Math.pow(1 - q, 3); n.textContent = q < 1 ? es(v * e, k) + m[2] : f; if (q < 1 && n.isConnected) requestAnimationFrame(p); })(t0);
    });
  }
  function uso(i) {
    const x = d.uso[i];
    $('#uso').innerHTML = `<div class="num">${x[2]} %</div><div><b>${x[0]}</b><span>${QUE[x[0]]} ${x[1]} ha.</span></div>`;
    dato.querySelectorAll('.mosaico button').forEach((b, k) => b.classList.toggle('activa', k === i));
  }
  function ir(n, mueve = true) {
    const primera = paso < 0, s = PASOS[n];
    paso = n;
    frase.innerHTML = `<h2 class="entra">${s.t}</h2><p class="entra" style="--n:1">${s.p}</p>`;
    dato.innerHTML = s.h(); dato.scrollTop = rec.scrollTop = 0; map.closePopup();
    CAPAS.forEach(c => on(c[0], BASE.includes(c[0]) || s.c.includes(c[0]))); clave();
    s.crecer ? map.addLayer(crecer) : map.removeLayer(crecer);
    nodosB.forEach((b, i) => { i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    $('.ant').style.visibility = n ? '' : 'hidden'; $('.sig').textContent = n === 3 ? 'Ver de nuevo' : 'Siguiente';
    if (!s.agua) { turno++; nivel(OFICIAL, false); map.removeLayer(agua); }
    else if (mueve) { nivel(cota); if (primera) subir(OFICIAL, 2600); else if (cota !== OFICIAL) subir(OFICIAL, 600); }
    if (n === 1) { uso(0); dato.querySelectorAll('.mosaico button').forEach(b => { b.onmouseenter = b.onfocus = b.onclick = () => uso(+b.dataset.i); }); }
    contar(); if (mueve) encuadra();
  }
  nodosB.forEach((b, i) => { b.title = PASOS[i].t; b.setAttribute('aria-label', `Paso ${i + 1}: ${PASOS[i].t}`); b.onclick = () => ir(i); });
  $('.sig').onclick = () => ir((paso + 1) % 4);
  $('.ant').onclick = () => ir(Math.max(0, paso - 1));
  [rotulo, regla, rec, cajon, abrir].forEach(x => { L.DomEvent.disableScrollPropagation(x); L.DomEvent.disableClickPropagation(x); });
  for (const [s, t] of [['.leaflet-control-zoom-in', 'Acercar'], ['.leaflet-control-zoom-out', 'Alejar']]) { const b = $(s); if (b) { b.title = t; b.setAttribute('aria-label', t); } }
  map.options.zoomSnap = 0.25;
  setTimeout(() => { map.invalidateSize(); ir(0); }, 350);
  addEventListener('resize', () => { map.invalidateSize(); encuadra(); });
})();
