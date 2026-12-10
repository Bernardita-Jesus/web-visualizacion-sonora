import { DIAS_SIN_DATO, cargarRespuestas, diasDeRespuesta, palabrasDeRespuesta, temaDeRespuesta, temaPorId, tiempoEnPalabras } from './respuestas.js';

/*
 * Las instrucciones: después de dar su testimonio, la persona ve a pantalla completa en qué temática quedó
 * y de qué color es, cuántas pelotitas (abalorios) tomar: una por cada semana que lleva pospuesto (mínimo
 * una, máximo 52: menos de una semana cuenta como una y más de un año como un año), y dónde van. Se
 * ensartan desde arriba en el palo principal, que se llena con todos los testimonios, uno tras otro. Cuando llega a 52 pelotitas (un año), esa tira se saca y se cuelga horizontal, como una
 * guirnalda, y se sigue en el palo vacío, que pasa a ser el principal.
 */

const RECORTE = {
  diasPorPelotita: 7, // una pelotita por semana pospuesta
  porPalo: 52, // un palo es un año: 52 semanas
  transicion: 0.7, // segundos en que el rectángulo de arriba sube y las instrucciones ocupan la pantalla
  cerrarSola: 240, // segundos tras los que las instrucciones se cierran solas, si nadie aprieta el botón
};

/** Pelotitas para un pendiente: una por semana pospuesta, mínimo 1 (una semana) y máximo 52 (un año). */
export function pelotitasDe(dias) {
  const semanas = Math.round((dias ?? DIAS_SIN_DATO) / RECORTE.diasPorPelotita);
  return Math.min(RECORTE.porPalo, Math.max(1, semanas));
}

/** "1 año y 13 pelotitas", "40 pelotitas", "2 años": las pelotitas contadas en años (palos llenos). */
function enAnios(n) {
  const anios = Math.floor(n / RECORTE.porPalo);
  const resto = n % RECORTE.porPalo;
  const partes = [];
  if (anios) partes.push(`${anios} ${anios === 1 ? 'año' : 'años'}`);
  if (resto || !anios) partes.push(`${resto} ${resto === 1 ? 'pelotita' : 'pelotitas'}`);
  return partes.join(' y ');
}

/* ---------- La capa a pantalla completa ---------- */

const capa = document.querySelector('#recorte');
const mensaje = capa.querySelector('#recorte-mensaje');
const pasoTomar = capa.querySelector('#paso-tomar');
const pasoCuenta = capa.querySelector('#paso-cuenta');
const pasoPalo = capa.querySelector('#paso-palo');
const pasoPaloDetalle = capa.querySelector('#paso-palo-detalle');
const paloActual = capa.querySelector('#palo-actual');
const filita = capa.querySelector('#paso-filita');
let cierre = null;

const SVG_NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, parent) => {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent?.appendChild(node);
  return node;
};


const cabecera = document.querySelector('.cabecera');

/**
 * Medidas de la capa de recorte: ocupa todo el lienzo (el rectángulo de arriba sube y se esconde), con los
 * mismos márgenes laterales que el registro. La capa va fuera del lienzo escalado, así que se mide dónde
 * quedó el lienzo en la pantalla.
 */
function medidas() {
  const lienzo = document.querySelector('#lienzo').getBoundingClientRect();
  const escala = lienzo.width / 1600; // el lienzo está diseñado a 1600 px de ancho
  return {
    lienzo,
    escala,
    bajoCabecera: lienzo.top + cabecera.offsetHeight * escala, // donde termina el rectángulo de arriba
    margen: 88 * escala, // el mismo margen que el registro y la pregunta
  };
}

/** Ubica la capa: `arriba` es dónde empieza (bajo el rectángulo de arriba, o arriba de todo). */
function ubicarCapa(arriba = medidas().lienzo.top) {
  const { lienzo, escala, margen } = medidas();
  capa.style.setProperty('--escala', escala.toFixed(4));
  Object.assign(capa.style, {
    top: `${arriba}px`,
    left: `${lienzo.left}px`,
    width: `${lienzo.width}px`,
    bottom: `${window.innerHeight - lienzo.bottom}px`,
    right: 'auto',
    paddingTop: `${40 * escala}px`,
    paddingLeft: `${margen}px`,
    paddingRight: `${margen}px`,
  });
}

/* ---------- Las guirnaldas y el palo principal: dónde van las pelotitas nuevas ---------- */

const palos = capa.querySelector('#palos');
const negrita = (texto) => Object.assign(document.createElement('strong'), { textContent: texto });
const GUIRNALDAS_VISIBLES = 16; // las guirnaldas más recientes que se dibujan

/**
 * Dibuja las guirnaldas: todos los registros, en el orden en que llegaron, en filas de un año (52 pelotitas),
 * una guirnalda por fila; la última, si no está completa, es la que se arma en el palo principal (con sus
 * lugares vacíos). Las pelotitas nuevas parpadean.
 * Devuelve cuántas había antes en el palo principal y cuántas guirnaldas completa este registro.
 */
function dibujarPalos(respuesta) {
  const registros = cargarRespuestas();
  if (respuesta && !registros.some((r) => r.id === respuesta.id)) registros.push(respuesta);
  const pelotitas = [];
  for (const r of registros) {
    const color = temaPorId(temaDeRespuesta(r)).color;
    const nueva = r.id === respuesta?.id;
    for (let i = pelotitas.length, n = i + pelotitasDe(diasDeRespuesta(r)); i < n; i++) pelotitas.push({ color, nueva });
    pelotitas[pelotitas.length - 1].tope = true; // después de cada registro, un tope negro
  }
  const porPalo = RECORTE.porPalo;
  const primeraNueva = pelotitas.findIndex((b) => b.nueva);
  const antes = primeraNueva < 0 ? pelotitas.length : primeraNueva;
  const guirnaldas = Math.floor(pelotitas.length / porPalo);
  const nuevasGuirnaldas = guirnaldas - Math.floor(antes / porPalo);

  const d = 14; // diámetro de cada pelotita
  const izq = 70; // a la izquierda, el año de cada guirnalda
  const largo = porPalo * d; // largo de una guirnalda: un año
  const filaG = 46; // alto de cada guirnalda (con su caída)
  const caida = 14;
  let ancho = izq + largo + 20; // crece con los topes de la guirnalda más larga
  // Cada fila es un año: los registros van uno tras otro y, cuando
  // una fila llega a 52, se sigue en la de abajo. Cada fila es una guirnalda; la última, si no está completa,
  // es la que se está armando en el palo principal.
  const filas = Math.ceil(pelotitas.length / porPalo);
  const desde = Math.max(0, filas - GUIRNALDAS_VISIBLES);
  const alto = (filas - desde) * filaG + 10;
  palos.replaceChildren();
  const defs = el('defs', {}, palos);
  const brillo = el('radialGradient', { id: 'palo-brillo', cx: '0.38', cy: '0.32', r: '0.75' }, defs);
  el('stop', { offset: '0', 'stop-color': '#fff6e6', 'stop-opacity': '0.45' }, brillo);
  el('stop', { offset: '0.5', 'stop-color': '#fff6e6', 'stop-opacity': '0' }, brillo);
  el('stop', { offset: '1', 'stop-color': '#3a220f', 'stop-opacity': '0.4' }, brillo);
  const gNuevas = el('g', { class: 'mini-nueva' }, null); // se agrega al final, encima de todo
  const texto = (x, y, contenido, clase = 'palo-numero') => {
    el('text', { x, y, class: clase }, palos).textContent = contenido;
  };

  if (desde) texto(izq + largo / 2, -12, `… y ${desde} ${desde === 1 ? 'guirnalda' : 'guirnaldas'} más arriba`, 'palo-nota');
  const TOPE = 0.45; // ancho del tope, en pelotitas
  for (let g = desde; g < filas; g++) {
    const y0 = (g - desde) * filaG + 10;
    const fila = Array.from({ length: porPalo }, (_, j) => pelotitas[g * porPalo + j]);
    // Lo que mide esta guirnalda: sus pelotitas (y los lugares que le faltan) más sus topes.
    const largoFila = d * (porPalo + TOPE * fila.filter((b) => b?.tope).length);
    ancho = Math.max(ancho, izq + largoFila + 20);
    const yDe = (x) => { const t = (x - izq) / largoFila; return y0 + caida * 4 * t * (1 - t); };
    const completa = (g + 1) * porPalo <= pelotitas.length;
    el('path', {
      d: `M${izq - 6} ${y0 - 6}Q${izq + largoFila / 2} ${y0 + caida * 2} ${izq + largoFila + 6} ${y0 - 6}`,
      class: completa ? 'guirnalda-hilo' : 'guirnalda-hilo guirnalda-en-curso',
    }, palos);
    el('circle', { cx: izq - 6, cy: y0 - 6, r: 3, class: 'guirnalda-clavo' }, palos);
    el('circle', { cx: izq + largoFila + 6, cy: y0 - 6, r: 3, class: 'guirnalda-clavo' }, palos);
    texto(izq - 36, y0 + 5, `Año ${g + 1}`);
    let x = izq;
    for (const b of fila) {
      const cx = x + d / 2;
      const cy = yDe(cx);
      x += d;
      // Lo que le falta a la guirnalda en curso: sus lugares vacíos.
      if (!b) { el('circle', { cx, cy, r: d * 0.3, class: 'guirnalda-hueco' }, palos); continue; }
      const padre = b.nueva ? gNuevas : palos;
      el('circle', { cx, cy, r: d * 0.48, fill: b.color, class: 'palo-pelotita' }, padre);
      el('circle', { cx, cy, r: d * 0.48, fill: 'url(#palo-brillo)' }, padre);
      if (b.tope) {
        // El tope: un cilindro negro medio plano, visto de lado.
        const w = d * TOPE;
        const tx = x + w / 2;
        el('rect', { x: tx - w / 2, y: yDe(tx) - d * 0.55, width: w, height: d * 1.1, rx: w * 0.35, class: 'tope' }, padre);
        x += w;
      }
    }
  }
  palos.appendChild(gNuevas);
  palos.setAttribute('viewBox', `0 -30 ${ancho} ${alto + 30}`);
  return { pelotitas, enPalo: antes % porPalo, nuevasGuirnaldas, primeraGuirnalda: Math.floor(antes / porPalo) + 1, quedan: pelotitas.length % porPalo };
}

/* ---------- Visualizar abalorios: el hilo de un año ---------- */

const HILO = {
  ancho: 1600, // el hilo ocupa casi todo el ancho
  margen: 50,
  y: 400, // dónde va el hilo; arriba, las palabras clave
  caida: 16, // cuánto cuelga al centro
  tope: 0.45, // ancho del tope, en pelotitas
  pausa: 5, // segundos entre un registro y el siguiente (lo que demora en entrar, más un respiro)
};
// Respuestas simuladas, para ver el hilo cuando todavía no hay registros (no son datos reales).
const SIMULADAS = [
  { tema: 'vinculos', dias: 35, palabras: ['llamar', 'abuela'] },
  { tema: 'salud', dias: 60, palabras: ['exámenes', 'sangre'] },
  { tema: 'estudios', dias: 21, palabras: ['entregar', 'informe'] },
  { tema: 'trabajo', dias: 90, palabras: ['actualizar', 'currículum'] },
  { tema: 'hobbies', dias: 14, palabras: ['guitarra'] },
  { tema: 'vinculos', dias: 28, palabras: ['visitar', 'hermano'] },
  { tema: 'salud', dias: 7, palabras: ['dentista'] },
  { tema: 'estudios', dias: 42, palabras: ['terminar', 'tesis'] },
  { tema: 'hobbies', dias: 21, palabras: ['pintar', 'cuadro'] },
  { tema: 'trabajo', dias: 14, palabras: ['pedir', 'aumento'] },
  { tema: 'vinculos', dias: 21, palabras: ['perdón', 'amiga'] },
  { tema: 'salud', dias: 30, palabras: ['gimnasio'] },
];
const MAX_PALABRAS = 3; // las palabras clave que se muestran sobre cada registro
let anioVisto = null; // el año que se está mirando (null: el último, el que se está armando)

/**
 * Un año en un hilo horizontal: sus registros entran uno tras otro por la derecha y se deslizan hacia la
 * izquierda (el primero del año queda en el extremo izquierdo), cada uno con sus pelotitas y su tope negro, y arriba sus palabras clave. Un registro que
 * empezó el año anterior sigue en este con las pelotitas que le quedaban. Lo que falta para 52 se ve vacío.
 */
function dibujarHilo() {
  const porPalo = RECORTE.porPalo;
  // Todos los registros en orden, con el lugar de sus pelotitas en la cuenta total.
  // Si todavía no hay registros, se simulan.
  const reales = cargarRespuestas();
  const simulado = !reales.length;
  const fuente = simulado
    ? SIMULADAS
    : reales.map((r) => ({ tema: temaDeRespuesta(r), dias: diasDeRespuesta(r), palabras: palabrasDeRespuesta(r) }));
  const registros = [];
  let total = 0;
  for (const r of fuente) {
    const n = pelotitasDe(r.dias);
    const tema = temaPorId(r.tema);
    registros.push({ desde: total, hasta: total + n, tema: tema.id, color: tema.color, palabras: r.palabras });
    total += n;
  }
  const anios = Math.max(1, Math.ceil(total / porPalo));
  // Parte en el año que se está armando; en la simulación, en el primero.
  const anio = Math.min(anioVisto ?? (simulado ? 0 : anios - 1), anios - 1);
  const inicio = anio * porPalo;
  const fin = inicio + porPalo;
  // Los registros de este año, cada uno con las pelotitas que caen en él.
  const delAnio = registros
    .filter((r) => r.hasta > inicio && r.desde < fin)
    .map((r) => ({ ...r, n: Math.min(r.hasta, fin) - Math.max(r.desde, inicio), cierra: r.hasta <= fin, sigue: r.desde < inicio }));
  const usadas = delAnio.reduce((sum, r) => sum + r.n, 0);

  const { ancho, margen, y, caida, tope, pausa } = HILO;
  const largo = ancho - 2 * margen;
  const topes = delAnio.filter((r) => r.cierra).length;
  const d = Math.min(28, (largo - 12) / (porPalo + tope * Math.max(topes, 8)));
  const yDe = (x) => { const t = (x - margen) / largo; return y + caida * 4 * t * (1 - t); };

  palos.replaceChildren();
  const defs = el('defs', {}, palos);
  const brillo = el('radialGradient', { id: 'hilo-brillo', cx: '0.38', cy: '0.32', r: '0.75' }, defs);
  el('stop', { offset: '0', 'stop-color': '#fff6e6', 'stop-opacity': '0.45' }, brillo);
  el('stop', { offset: '0.5', 'stop-color': '#fff6e6', 'stop-opacity': '0' }, brillo);
  el('stop', { offset: '1', 'stop-color': '#3a220f', 'stop-opacity': '0.4' }, brillo);

  // Arriba, centrado, el título: qué año es; a sus lados, flechas para ver los otros años.
  const cabeza = el('g', { class: 'hilo-cabeza' }, palos);
  const titulo = el('text', { x: ancho / 2, y: 48, class: 'hilo-anio' }, cabeza);
  titulo.textContent = `Año ${anio + 1} de ${anios} · ${usadas} de ${porPalo} semanas · ${delAnio.length} ${delAnio.length === 1 ? 'registro' : 'registros'}${simulado ? ' (simulación)' : ''}`;
  const mitad = (titulo.getComputedTextLength?.() || titulo.textContent.length * 16) / 2 + 36;
  const flecha = (x, texto, destino) => {
    const f = el('text', { x, y: 50, class: destino == null ? 'hilo-flecha apagada' : 'hilo-flecha' }, cabeza);
    f.textContent = texto;
    if (destino != null) f.addEventListener('click', () => { anioVisto = destino; dibujarHilo(); });
  };
  flecha(ancho / 2 - mitad, '‹', anio > 0 ? anio - 1 : null);
  flecha(ancho / 2 + mitad, '›', anio < anios - 1 ? anio + 1 : null);

  // El hilo, de clavo a clavo.
  el('path', { d: `M${margen} ${y}Q${margen + largo / 2} ${y + caida * 2} ${margen + largo} ${y}`, class: 'guirnalda-hilo hilo-largo' }, palos);
  el('circle', { cx: margen, cy: y, r: 4, class: 'guirnalda-clavo' }, palos);
  el('circle', { cx: margen + largo, cy: y, r: 4, class: 'guirnalda-clavo' }, palos);

  // Los registros entran uno tras otro por la derecha y se deslizan por el hilo hacia la izquierda, como
  // pelotitas que caen por un palo: el primero del año llega hasta el extremo izquierdo y cada uno siguiente
  // se detiene junto al anterior.
  const derechaHilo = margen + largo - 8;
  let x = margen + 8;
  delAnio.forEach((r, i) => {
    const izquierdaRegistro = x;
    // Parte con su borde izquierdo en el extremo derecho del hilo.
    const desde = (derechaHilo - izquierdaRegistro).toFixed(0);
    const g = el('g', { class: 'hilo-registro', style: `--desde:${desde}px;animation-delay:${(i * pausa).toFixed(2)}s` }, palos);
    for (let k = 0; k < r.n; k++) {
      const cx = x + d / 2;
      // Cada pelotita se mece un poquito, con el ritmo de su categoría (y en ola, según dónde está).
      const vaiven = el('g', { class: `hilo-vaiven vaiven-${r.tema}`, style: `animation-delay:${(-cx / 90).toFixed(2)}s` }, g);
      el('circle', { cx, cy: yDe(cx), r: d * 0.47, fill: r.color, class: 'palo-pelotita' }, vaiven);
      el('circle', { cx, cy: yDe(cx), r: d * 0.47, fill: 'url(#hilo-brillo)' }, vaiven);
      x += d;
    }
    if (r.cierra) {
      const w = d * tope;
      el('rect', { x, y: yDe(x + w / 2) - d * 0.55, width: w, height: d * 1.1, rx: w * 0.35, class: 'tope' }, g);
      x += w;
    }
    // Arriba, sus palabras clave: inclinadas, desde el centro del registro. Viajan con él y van apareciendo
    // mientras entra.
    const centro = (izquierdaRegistro + x) / 2;
    const palabras = r.palabras.slice(0, MAX_PALABRAS).join(' · ') + (r.sigue ? ' (sigue)' : '');
    if (palabras.trim()) {
      const p = el('g', { class: 'hilo-palabras', style: `animation-delay:${(i * pausa + 0.3).toFixed(2)}s` }, g);
      el('line', { x1: centro, y1: yDe(centro) - d * 0.7, x2: centro, y2: yDe(centro) - d * 0.7 - 14, class: 'hilo-marca' }, p);
      el('text', { x: centro, y: yDe(centro) - d * 0.7 - 20, transform: `rotate(-55 ${centro} ${yDe(centro) - d * 0.7 - 20})`, class: 'hilo-palabra' }, p).textContent = palabras;
    }
  });
  // Lo que falta para completar el año: lugares vacíos, a la derecha.
  for (let k = usadas; k < porPalo && x + d < margen + largo; k++) {
    const cx = x + d / 2;
    el('circle', { cx, cy: yDe(cx), r: d * 0.3, class: 'guirnalda-hueco' }, palos);
    x += d;
  }
  palos.setAttribute('viewBox', `0 0 ${ancho} ${y + caida * 2 + 40}`);
}

const izquierda = capa.querySelector('.recorte-pasos'); // los pasos (el botón queda siempre)
const botonListo = capa.querySelector('#btn-recorte-listo');

/** Abre la capa: aparece bajo el rectángulo de arriba y, mientras ese rectángulo sube, la capa sube con él. */
function abrirCapa() {
  // Si ya está abierta (del compromiso a las instrucciones), no vuelve a subir: solo se reinicia la espera.
  if (document.body.classList.contains('instrucciones')) {
    clearTimeout(cierre);
    cierre = setTimeout(cerrarRecorte, RECORTE.cerrarSola * 1000);
    return;
  }
  ubicarCapa(medidas().bajoCabecera);
  capa.getBoundingClientRect();
  capa.style.transition = `top ${RECORTE.transicion}s ease`;
  document.body.classList.add('instrucciones');
  ubicarCapa();
  clearTimeout(cierre);
  cierre = setTimeout(cerrarRecorte, RECORTE.cerrarSola * 1000);
}

/** Bajo el paso 1: las pelotitas que hay que tomar, en una filita (de a 26 por fila, si son muchas). */
function dibujarFilita(n, color) {
  const porFila = 26;
  const d = 20;
  const filas = Math.ceil(n / porFila);
  const columnas = Math.min(n, porFila);
  filita.setAttribute('viewBox', `0 0 ${columnas * d} ${filas * d}`);
  filita.style.width = `calc(${columnas * 22}px * var(--escala, 1))`;
  filita.replaceChildren();
  const defs = el('defs', {}, filita);
  const brillo = el('radialGradient', { id: 'filita-brillo', cx: '0.38', cy: '0.32', r: '0.75' }, defs);
  el('stop', { offset: '0', 'stop-color': '#fff6e6', 'stop-opacity': '0.45' }, brillo);
  el('stop', { offset: '0.5', 'stop-color': '#fff6e6', 'stop-opacity': '0' }, brillo);
  el('stop', { offset: '1', 'stop-color': '#3a220f', 'stop-opacity': '0.4' }, brillo);
  for (let i = 0; i < n; i++) {
    const cx = (i % porFila + 0.5) * d;
    const cy = (Math.floor(i / porFila) + 0.5) * d;
    el('circle', { cx, cy, r: d * 0.45, fill: color, class: 'palo-pelotita' }, filita);
    el('circle', { cx, cy, r: d * 0.45, fill: 'url(#filita-brillo)' }, filita);
  }
}

/**
 * A la izquierda, el palo de un año: sus registros apilados de abajo hacia arriba, cada uno cerrado con su
 * tope negro, y los lugares que faltan para llegar a 52. Las pelotitas nuevas parpadean.
 */
function dibujarPalo(pelotitas, desde, hasta) {
  const porPalo = RECORTE.porPalo;
  const d = 12;
  const alto = d * 0.5; // alto del tope (plano)
  const paso = 84; // separación entre palos, cuando el registro ocupa más de uno
  const anios = Array.from({ length: hasta - desde + 1 }, (_, k) => desde + k);
  const delAnio = (anio) => Array.from({ length: porPalo }, (_, j) => pelotitas[anio * porPalo + j]);
  // Todos los palos con la misma altura: la del que tiene más topes.
  const altoPalo = d * porPalo + alto * Math.max(...anios.map((a) => delAnio(a).filter((b) => b?.tope).length)) + 16;
  paloActual.setAttribute('viewBox', `-42 -28 ${anios.length * paso + 96} ${altoPalo + 70}`); // a la derecha, el rótulo de tu registro // justo: así se ve lo más grande posible
  paloActual.replaceChildren();
  const defs = el('defs', {}, paloActual);
  const brillo = el('radialGradient', { id: 'palo-actual-brillo', cx: '0.38', cy: '0.32', r: '0.75' }, defs);
  el('stop', { offset: '0', 'stop-color': '#fff6e6', 'stop-opacity': '0.45' }, brillo);
  el('stop', { offset: '0.5', 'stop-color': '#fff6e6', 'stop-opacity': '0' }, brillo);
  el('stop', { offset: '1', 'stop-color': '#3a220f', 'stop-opacity': '0.4' }, brillo);
  const gNuevas = el('g', { class: 'mini-nueva' }, null);
  anios.forEach((anio, k) => {
    const x = k * paso;
    const cuentas = delAnio(anio);
    const tuyas = cuentas.filter((b) => b?.nueva).length;
    el('rect', { x: x - 2.5, y: 0, width: 5, height: altoPalo, rx: 2.5, class: 'palo-madera' }, paloActual);
    el('rect', { x: x - 26, y: altoPalo, width: 52, height: 6, rx: 2, class: 'palo-base' }, paloActual);
    el('path', { d: `M${x} -26v14m-6 -6l6 6l6 -6`, class: 'palo-flecha' }, paloActual);
    el('text', { x, y: altoPalo + 22, class: 'palo-numero' }, paloActual).textContent = `Año ${anio + 1}`;
    // Cuántas de tus pelotitas van en este palo.
    const cuantas = el('text', { x, y: altoPalo + 40, class: 'palo-numero palo-tuyas' }, paloActual);
    cuantas.textContent = `${tuyas} ${tuyas === 1 ? 'tuya' : 'tuyas'}`;
    let y = altoPalo;
    let [arriba, abajo] = [Infinity, -Infinity]; // dónde quedan tus pelotitas en este palo
    for (const b of cuentas) {
      const cy = y - d / 2;
      y -= d;
      if (b?.nueva) [arriba, abajo] = [Math.min(arriba, cy - d / 2), Math.max(abajo, cy + d / 2)];
      if (!b) { el('circle', { cx: x, cy, r: d * 0.3, class: 'guirnalda-hueco' }, paloActual); continue; }
      const padre = b.nueva ? gNuevas : paloActual;
      el('circle', { cx: x, cy, r: d * 0.48, fill: b.color, class: 'palo-pelotita' }, padre);
      el('circle', { cx: x, cy, r: d * 0.48, fill: 'url(#palo-actual-brillo)' }, padre);
      if (b.tope) {
        // El tope negro, visto de lado: un cilindro ancho y plano sobre la última pelotita del registro.
        el('rect', { x: x - d * 0.6, y: y - alto, width: d * 1.2, height: alto, rx: alto * 0.4, class: 'tope' }, padre);
        y -= alto;
      }
    }
    // Al lado de tus pelotitas: una llave y, en el último palo, "Estos abalorios son tu registro".
    if (tuyas) {
      const lx = x + d;
      el('path', { d: `M${lx} ${arriba}h4V${abajo}h-4`, class: 'palo-llave' }, paloActual);
      if (k === anios.length - 1) {
        const rotulo = el('text', { x: lx + 9, y: (arriba + abajo) / 2, class: 'palo-tu-registro' }, paloActual);
        el('tspan', { x: lx + 9, dy: '-0.2em' }, rotulo).textContent = 'Estos abalorios';
        el('tspan', { x: lx + 9, dy: '1.2em' }, rotulo).textContent = 'son tu registro';
      }
    }
  });
  paloActual.appendChild(gNuevas);
}

/** Muestra solo las guirnaldas con los registros que ya hay, sin registrar nada nuevo. */
export function verGuirnaldas() {
  const n = cargarRespuestas().reduce((suma, r) => suma + pelotitasDe(diasDeRespuesta(r)), 0);
  capa.style.removeProperty('--color-tema');
  capa.dataset.cm = String(n);
  mensaje.replaceChildren(); // el título va sobre el hilo
  izquierda.hidden = true;
  paloActual.setAttribute('hidden', '');
  capa.classList.add('viendo-guirnaldas');
  capa.classList.remove('en-compromiso');
  compromiso.hidden = true;
  palos.removeAttribute('hidden');
  botonListo.hidden = false;
  botonListo.textContent = 'Cerrar';
  capa.style.transition = 'none';
  capa.hidden = false;
  anioVisto = null; // parte en el año que se está armando
  dibujarHilo();
  abrirCapa();
}

/** "Tu pendiente de 7 días fue clasificado como Pasatiempos, ↵ que corresponde al color verde." */
function textoClasificado(tema, dias, corte) {
  const tiempo = negrita(tiempoEnPalabras(dias ?? 0));
  tiempo.className = 'recorte-tiempo';
  const deTiempo = dias == null ? [] : [' de ', tiempo];
  const br = () => document.createElement('br');
  // 'como': en dos líneas, cortadas antes de "como", con el color; 'sin-color': una línea, solo la temática.
  return corte === 'como'
    ? ['Tu pendiente', ...deTiempo, ' fue clasificado', br(), 'como ', negrita(tema.nombre), ', que corresponde al color ', negrita(tema.colorNombre), '.']
    : ['Tu pendiente', ...deTiempo, ' fue clasificado como ', negrita(tema.nombre), '.']; // sin el color (va en las instrucciones)
}

/* ---------- Antes de las instrucciones: ¿participa? ---------- */

const compromiso = capa.querySelector('#compromiso');
let respuestaCompromiso = null; // { si, no }: lo que pasa según lo que elija

/**
 * Muestra, al centro, en qué temática quedó el pendiente y dos botones: comprometerse (se guarda y pasa a
 * las instrucciones) o no participar (no se guarda nada). Cerrar sin elegir cuenta como no participar.
 */
export function pedirCompromiso(tema, dias, { si, no }) {
  respuestaCompromiso = { si, no };
  capa.style.setProperty('--color-tema', tema.color);
  capa.querySelector('#compromiso-mensaje').replaceChildren(...textoClasificado(tema, dias, 'sin-color'));
  capa.classList.add('en-compromiso');
  capa.classList.remove('viendo-guirnaldas');
  compromiso.hidden = false;
  capa.style.transition = 'none';
  capa.hidden = false;
  abrirCapa();
}

function elegir(participa) {
  const eleccion = respuestaCompromiso;
  respuestaCompromiso = null;
  if (!eleccion) return;
  if (participa && eleccion.si() !== false) return; // pasa a las instrucciones
  if (!participa) eleccion.no();
  cerrarRecorte();
}

capa.querySelector('#btn-comprometo').addEventListener('click', (event) => {
  event.stopPropagation();
  elegir(true);
});
capa.querySelector('#btn-no-participar').addEventListener('click', (event) => {
  event.stopPropagation();
  elegir(false);
});

/** Muestra las instrucciones para un testimonio recién enviado. */
export function mostrarRecorte(respuesta) {
  capa.classList.remove('en-compromiso');
  compromiso.hidden = true;
  izquierda.hidden = false;
  paloActual.removeAttribute('hidden');
  capa.classList.remove('viendo-guirnaldas');
  palos.setAttribute('hidden', ''); // solo el palo en que va este registro, no todas las guirnaldas
  botonListo.hidden = false;
  botonListo.textContent = 'Ya agregué mis abalorios y el tope del final'; // y vuelve al registro
  const tema = temaPorId(temaDeRespuesta(respuesta));
  const dias = diasDeRespuesta(respuesta);
  const n = pelotitasDe(dias);
  capa.style.setProperty('--color-tema', tema.color);
  capa.dataset.cm = String(n);

  // En dos líneas, cortadas siempre en el mismo lugar.
  mensaje.replaceChildren(...textoClasificado(tema, dias, 'como'));

  // Paso 1: cuántas pelotitas tomar. Paso 2: en qué palo ensartarlas.
  pasoTomar.replaceChildren('Toma ', negrita(`${n} ${n === 1 ? 'pelotita' : 'pelotitas'}`), ' de color ', negrita(tema.colorNombre));
  dibujarFilita(n, tema.color);
  const tope = Math.round((dias ?? 0) / RECORTE.diasPorPelotita) > RECORTE.porPalo ? ' (máximo un año)' : '';
  pasoCuenta.textContent = `${dias == null ? '1 semana' : tiempoEnPalabras(dias)} · una por semana${tope} · ${enAnios(n)}`;

  capa.style.transition = 'none';
  capa.hidden = false;
  const { pelotitas } = dibujarPalos(respuesta);
  const porPalo = RECORTE.porPalo;
  // Los palos que ocupa este registro: desde el año en que empieza hasta el año en que termina.
  const desde = Math.floor(pelotitas.findIndex((b) => b.nueva) / porPalo);
  const hasta = Math.floor((pelotitas.length - 1) / porPalo);
  const enEsteAnio = pelotitas.length - hasta * porPalo;
  dibujarPalo(pelotitas, desde, hasta);
  if (hasta === desde) {
    pasoPalo.replaceChildren('Agrégalas desde arriba al ', negrita('palo'), ', sobre los registros anteriores');
    pasoPaloDetalle.textContent = `Año ${hasta + 1}: ${enEsteAnio} de ${porPalo}.`;
  } else {
    const primeras = porPalo - (pelotitas.findIndex((b) => b.nueva) % porPalo);
    pasoPalo.replaceChildren('Agrégalas desde arriba a los ', negrita(`${hasta - desde + 1} palos`), ', sobre los registros anteriores');
    pasoPaloDetalle.textContent = `Completa el año ${desde + 1} con ${primeras} y sigue con el resto en ${
      hasta - desde === 1 ? `el palo del año ${hasta + 1}` : `los palos de los años ${desde + 2} a ${hasta + 1}`}. Cada palo lleno se cuelga como guirnalda.`;
  }

  abrirCapa();
}

export function cerrarRecorte() {
  clearTimeout(cierre);
  if (capa.hidden) return;
  // Si se cierra sin elegir (sola, tras la espera), cuenta como no participar: no se guarda nada.
  if (respuestaCompromiso) {
    const { no } = respuestaCompromiso;
    respuestaCompromiso = null;
    no();
  }
  // El rectángulo de arriba vuelve a bajar y la capa baja con él; recién entonces se esconde.
  document.body.classList.remove('instrucciones');
  ubicarCapa(medidas().bajoCabecera);
  setTimeout(() => {
    capa.hidden = true;
  }, RECORTE.transicion * 1000);
}

botonListo.addEventListener('click', cerrarRecorte);
// Sin botón: las instrucciones se cierran tocando cualquier parte de la pantalla (o con Escape).
capa.addEventListener('click', () => {
  if (!capa.classList.contains('viendo-guirnaldas') && !capa.classList.contains('en-compromiso')) cerrarRecorte();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !capa.classList.contains('en-compromiso')) cerrarRecorte();
});

// Al cambiar el tamaño de la ventana, se vuelve a ubicar después de que el lienzo se reescale.
window.addEventListener('resize', () => {
  setTimeout(() => {
    if (capa.hidden || !capa.dataset.cm) return;
    capa.style.transition = 'none';
    ubicarCapa();
  }, 50);
});
