import { alCambiarPendientes } from './main.js';
import { pelotitasDe } from './recorte.js';
import { TEMATICAS, tiempoEnPalabras } from './respuestas.js';

/*
 * Los abalorios a la derecha del registro: tres columnas de dos, un grupo por temática con todos los
 * testimonios acumulados y, bajo cada uno, su nombre. Cada semana pospuesta es una pelotita (mínimo una por testimonio), así que el grupo más grande es la
 * temática en que más tiempo se ha postergado. Cuando llega un testimonio nuevo, sus pelotitas aparecen una a una.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const COLUMNAS = 3;
const CELDA = 228; // ancho de cada grupo con su aire
const FILA = 280; // alto de cada fila: las pelotitas y, debajo, su nombre
const ANCHO = CELDA * COLUMNAS;
const ALTO = FILA * Math.ceil(TEMATICAS.length / COLUMNAS);
const ROTULO = 64; // alto reservado bajo las pelotitas para el nombre
const AREA = 196; // lado del cuadrado donde caben las pelotitas de cada temática
const DIAMETRO_MAX = 22; // pelotita más grande (con pocas semanas)
const ENTRADA = 0.06; // segundos entre una pelotita nueva y la siguiente

const svg = document.querySelector('#panel-abalorios');
svg.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);
const el = (name, attrs = {}, parent) => {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent?.appendChild(node);
  return node;
};

// El brillo de cada pelotita: un degradado blanco encima de su color.
const defs = el('defs', {}, svg);
// Madera pintada: un brillo mate y cálido (no de vidrio), y la sombra hacia el borde.
const brillo = el('radialGradient', { id: 'abalorio-brillo', cx: '0.38', cy: '0.32', r: '0.75' }, defs);
el('stop', { offset: '0', 'stop-color': '#fff6e6', 'stop-opacity': '0.4' }, brillo);
el('stop', { offset: '0.5', 'stop-color': '#fff6e6', 'stop-opacity': '0' }, brillo);
el('stop', { offset: '1', 'stop-color': '#3a220f', 'stop-opacity': '0.4' }, brillo);
// Las vetas de la madera: líneas curvas finas que atraviesan cada pelotita.
const veta = el('pattern', { id: 'abalorio-veta', width: 1, height: 1, patternContentUnits: 'objectBoundingBox' }, defs);
['M0 .18Q.5 .1 1 .22', 'M0 .38Q.45 .3 1 .4', 'M0 .6Q.55 .52 1 .63', 'M0 .8Q.5 .74 1 .84'].forEach((d) =>
  el('path', { d, fill: 'none', stroke: '#3a220f', 'stroke-opacity': '0.22', 'stroke-width': '0.035' }, veta));
// El agujero por donde pasa el hilo.
const agujero = el('radialGradient', { id: 'abalorio-agujero', cx: '0.5', cy: '0.5', r: '0.5' }, defs);
el('stop', { offset: '0', 'stop-color': '#1e1208', 'stop-opacity': '0.85' }, agujero);
el('stop', { offset: '0.7', 'stop-color': '#1e1208', 'stop-opacity': '0.6' }, agujero);
el('stop', { offset: '1', 'stop-color': '#1e1208', 'stop-opacity': '0.15' }, agujero);
const capa = el('g', { class: 'tejido' }, svg);

const recorte = document.querySelector('#recorte');

/** Muestra las pelotitas nuevas una a una, cuando ya se cerró la grilla de recorte. */
function aparecer(nodos) {
  if (!recorte.hidden) {
    nodos.forEach((n) => (n.style.visibility = 'hidden'));
    setTimeout(() => aparecer(nodos), 300);
    return;
  }
  nodos.forEach((n, i) => {
    n.style.visibility = '';
    n.style.animationDelay = `${0.4 + i * ENTRADA}s`;
    n.classList.add('abalorio-nuevo');
  });
}

function dibujar(pendientes, nuevo) {
  capa.replaceChildren();

  const grupos = TEMATICAS.map((tema) => {
    const lista = pendientes.filter((p) => p.temas[0].id === tema.id);
    return { tema, lista, semanas: lista.reduce((s, p) => s + pelotitasDe(p.dias), 0) };
  });
  // Todas las temáticas usan el mismo tamaño de pelotita: el que hace caber al grupo más grande.
  const mayor = Math.max(1, ...grupos.map((g) => g.semanas));
  // En un puñado redondo (girasol), el radio crece con la raíz de la cantidad de pelotitas.
  const d = Math.min(DIAMETRO_MAX, AREA / (1.25 * Math.sqrt(mayor) + 1));
  const r = d * 0.5;
  const paso = d * 0.6; // separación del girasol: las pelotitas casi se tocan, con un poco de aire
  // Un desorden fijo para cada pelotita (siempre el mismo, para que no salten al redibujar).
  const azar = (n) => {
    const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v) - 0.5;
  };

  grupos.forEach((grupo, i) => {
    const fila = Math.floor(i / COLUMNAS);
    const enFila = Math.min(COLUMNAS, grupos.length - fila * COLUMNAS);
    const cx = (i % COLUMNAS) * CELDA + CELDA / 2 + ((COLUMNAS - enFila) * CELDA) / 2;
    const cy = fila * FILA + (FILA - ROTULO) / 2; // centro del puñado
    const base = cy + AREA / 2; // bajo el puñado van los rótulos
    const g = el('g', { class: 'abalorios' }, capa);

    if (!grupo.semanas) {
      el('circle', { class: 'abalorio-vacio', cx, cy, r, style: `stroke: ${grupo.tema.color}` }, g);
    }
    // Las pelotitas se amontonan desde el centro hacia afuera (ángulo de oro), un testimonio tras otro,
    // cada una un poco corrida y de tamaño un poco distinto: un puñado, no una grilla.
    let k = 0;
    for (const p of grupo.lista) {
      const nuevas = [];
      const tp = el('g', { 'data-temas': grupo.tema.id }, g);
      el('title', {}, tp).textContent = `${grupo.tema.nombre} · pospuesto ${p.dias == null ? '1 semana' : tiempoEnPalabras(p.dias)}`;
      for (let s = 0; s < pelotitasDe(p.dias); s++, k++) {
        const radio = paso * Math.sqrt(k + 0.5);
        const angulo = k * 2.39996 + azar(k + i * 1000) * 0.5;
        const x = cx + radio * Math.cos(angulo) + azar(k * 3 + 1) * d * 0.25;
        const y = cy + radio * Math.sin(angulo) + azar(k * 7 + 2) * d * 0.25;
        const rb = r * (1 + azar(k * 5 + 3) * 0.2);
        const fuera = el('g', { class: 'abalorio', style: `transform-origin: ${x}px ${y}px` }, tp);
        // Dentro, la pelotita se mece y gira un poquito, con el ritmo de su categoría (cada una desfasada).
        const b = el('g', { class: `abalorio-gira vaiven-${grupo.tema.id}`, style: `animation-delay:${(azar(k * 23 + 8) * 6).toFixed(2)}s` }, fuera);
        el('circle', { cx: x, cy: y, r: rb, fill: grupo.tema.color, class: 'abalorio-cuerpo' }, b);
        el('circle', { cx: x, cy: y, r: rb, fill: 'url(#abalorio-veta)', transform: `rotate(${(azar(k * 11 + 4) * 120).toFixed(0)} ${x} ${y})` }, b);
        el('circle', { cx: x, cy: y, r: rb, fill: 'url(#abalorio-brillo)' }, b);
        // El agujero, según cómo cayó la pelotita: a veces tapado (no se ve) y si no, hacia un lado,
        // achatado por la perspectiva (más achatado mientras más cerca del borde).
        if (azar(k * 13 + 5) > -0.1) {
          const lado = azar(k * 17 + 6) * 2 * Math.PI;
          const hacia = 0.35 + (azar(k * 19 + 7) + 0.5) * 0.35; // de 0.35 a 0.7 del radio
          const hx = x + Math.cos(lado) * rb * hacia;
          const hy = y + Math.sin(lado) * rb * hacia;
          el('ellipse', {
            cx: hx, cy: hy, rx: rb * 0.24 * (1 - hacia * 0.8), ry: rb * 0.24,
            fill: 'url(#abalorio-agujero)',
            transform: `rotate(${((lado * 180) / Math.PI).toFixed(0)} ${hx.toFixed(1)} ${hy.toFixed(1)})`,
          }, b);
        }
        if (p === nuevo) nuevas.push(fuera);
      }
      if (nuevas.length) aparecer(nuevas);
    }

    // Bajo las pelotitas: su temática, cuántas veces se repite y cuántas semanas suma.
    const veces = grupo.lista.length;
    const datos = veces
      ? [`${veces} ${veces === 1 ? 'vez' : 'veces'} · ${grupo.semanas} ${grupo.semanas === 1 ? 'semana' : 'semanas'}`]
      : ['sin testimonios'];
    [grupo.tema.nombre, ...datos].forEach((linea, j) => {
      const texto = el('text', { class: j ? 'panel-rotulo panel-rotulo-dato' : 'panel-rotulo', x: cx, y: base + 22 + j * 17 }, g);
      texto.style.fill = grupo.tema.color;
      texto.textContent = linea;
    });
  });
}

alCambiarPendientes((pendientes, nuevo) => dibujar(pendientes, nuevo));
