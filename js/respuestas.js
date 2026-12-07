/**
 * Pendientes del modo registro. Son anónimos: no se guarda quién habla, ni su voz, ni lo que dice. Del
 * texto dictado solo se saca su temática y cuánto tiempo lleva pospuesto, y el texto se descarta. Se
 * guardan en el navegador (localStorage): solo se ven en el mismo computador o tablet.
 */
const KEY = 'diseno-abierto:respuestas';

// Borra las respuestas de prueba guardadas antes con la clave anterior.
try {
  localStorage.removeItem('entrada-faad:respuestas');
} catch {
  // Sin acceso al almacenamiento: no hay nada que borrar.
}

/** Un registro: su temática y cuántos días lleva pospuesto, sacados del texto (que no se guarda). */
function registroDe(texto, fecha) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    fecha,
    tema: tematicaDe(texto),
    dias: diasPospuesto(texto),
  };
}

export function cargarRespuestas() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

/** Guarda un registro: la temática, el tiempo pospuesto y la fecha. El texto se usa y se descarta. */
export function guardarRespuesta(texto) {
  const respuestas = cargarRespuestas();
  const respuesta = registroDe(texto, new Date().toISOString());
  respuestas.push(respuesta);
  try {
    localStorage.setItem(KEY, JSON.stringify(respuestas));
    return respuesta;
  } catch {
    return null;
  }
}

/** Temática de un registro (la que se detectó en su texto al registrarlo). */
export const temaDeRespuesta = (respuesta) => temasDeRespuesta(respuesta)[0];
export const temasDeRespuesta = (respuesta) => [respuesta.tema];
/** Cuántos días lleva pospuesto (null si no lo dijo). */
export const diasDeRespuesta = (respuesta) => respuesta.dias ?? null;

/* ---------- Borrador: lo dictado y aún no enviado no se pierde ---------- */

const CLAVE_BORRADOR = 'diseno-abierto:borrador';

export function guardarBorrador(texto) {
  try {
    if (texto) localStorage.setItem(CLAVE_BORRADOR, texto);
    else localStorage.removeItem(CLAVE_BORRADOR);
  } catch {
    // Sin almacenamiento: el borrador solo vive en la página.
  }
}

export function leerBorrador() {
  try {
    return localStorage.getItem(CLAVE_BORRADOR) ?? '';
  } catch {
    return '';
  }
}

/** Borra todos los registros reales guardados en este navegador. */
export function borrarRespuestas() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Sin acceso al almacenamiento: no hay nada que borrar.
  }
}

/** Hora del día (con decimales) en que se registró una respuesta. */
export function horaDe(respuesta) {
  const fecha = new Date(respuesta.fecha);
  return fecha.getHours() + fecha.getMinutes() / 60;
}

/* ---------- Temática del pendiente ---------- */

/**
 * Temáticas de la bitácora (Escala 02), con su nombre, su color y raíces de palabras
 * que la delatan; se compara
 * sin tildes y por comienzo de palabra ("estudi" reconoce estudiar, estudios, estudiando…).
 * Es una clasificación simple por palabras clave: lo que no calza con ninguna va a la más cercana.
 * Incluye palabras del habla chilena (pega, pituto, pololo, tata, guagua, carrete, la u, solemne…).
 */
// En este orden se desempata la clasificación (cuando un texto calza igual con dos temáticas).
const POR_PRIORIDAD = [
  { id: 'estudios', nombre: 'Estudios', color: '#e4572e', colorNombre: 'naranjo', raices: ['estudi', 'tesis', 'ramo', 'prueb', 'solemne', 'ayudantia', 'facu', 'u', 'certamen', 'carrera', 'titul', 'universidad', 'clase', 'curso', 'entrega', 'taller', 'tarea', 'nota', 'semestre', 'profe', 'apunte', 'inform', 'investig', 'portafolio', 'bitacora', 'beca', 'intercambio'] },
  { id: 'trabajo', nombre: 'Trabajo', color: '#1f5fd1', colorNombre: 'azul', raices: ['trabaj', 'pega', 'jef', 'pituto', 'pegita', 'chamba', 'turno', 'boleta', 'honorario', 'empleo', 'sueldo', 'cliente', 'oficina', 'contrato', 'renunci', 'practica', 'postul', 'curriculum', 'freelance', 'encargo', 'emprend', 'negocio', 'pyme', 'ahorr'] },
  { id: 'vinculos', nombre: 'Vínculos', color: '#e0317a', colorNombre: 'rosado', raices: ['mama', 'papa', 'padre', 'madre', 'herman', 'abuel', 'tata', 'mami', 'papi', 'mamit', 'papit', 'guagua', 'suegr', 'cunad', 'nieto', 'nieta', 'hijo', 'hija', 'familia', 'tia', 'tio', 'prim', 'sobrin', 'amig', 'pareja', 'polol', 'yunta', 'companer', 'compadre', 'amigui', 'cabros', 'carrete', 'junta', 'perdon', 'disculp', 'convers', 'hablar', 'hable', 'decirle', 'carta', 'llamar', 'llamad', 'relacion', 'amor', 'agradec', 'gracias', 'reencontr', 'visitar', 'escribirle', 'ex'] },
  { id: 'salud', nombre: 'Salud', color: '#0a9a96', colorNombre: 'verde agua', raices: ['salud', 'medic', 'doctor', 'dentist', 'muela', 'kine', 'consultorio', 'cesfam', 'remedio', 'pastilla', 'ejercicio', 'gimnasio', 'gym', 'deporte', 'correr', 'nadar', 'natacion', 'dormir', 'dieta', 'comer', 'terapia', 'psicolog', 'cuerpo', 'peso', 'enferm', 'fumar', 'sangre', 'orina', 'hemograma', 'laboratori', 'chequeo', 'vacun', 'hospital', 'clinic', 'urgencia', 'fonasa', 'isapre', 'tratamiento', 'cirugia', 'operacion', 'operarme', 'dolor', 'espalda', 'rodilla', 'diente', 'ortodonci', 'frenillo', 'bracket', 'oculist', 'oftalmolog', 'lentes', 'ginecolog', 'dermatolog', 'traumatolog', 'cardiolog', 'neurolog', 'otorrino', 'nutri', 'ecograf', 'mamograf', 'radiograf', 'resonancia', 'colesterol', 'glicemia', 'diabet', 'alergi', 'covid', 'pcr', 'ansiedad', 'depresion', 'yoga', 'pilates', 'medita'] },
  { id: 'hobbies', nombre: 'Pasatiempos', color: '#2e9d3f', colorNombre: 'verde', raices: ['hobby', 'hobbies', 'pasatiempo', 'dibuj', 'pintar', 'leer', 'lectura', 'novela', 'libro', 'banda', 'musica', 'tocar', 'guitarra', 'piano', 'instrumento', 'cantar', 'cocin', 'ceramica', 'tejer', 'bordar', 'foto', 'jardin', 'plantas', 'juego', 'serie', 'pelicula', 'bailar', 'baile', 'proyecto', 'construir', 'crear', 'idioma', 'ingles', 'viaj', 'mochile'] },
];

/** Las temáticas en orden alfabético: así se muestran (abalorios). */
export const TEMATICAS = [...POR_PRIORIDAD].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

const sinTildes = (texto) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '');

/**
 * Palabras que sirven para más de una temática ("examen" de cálculo o "exámenes" de sangre): se suman a
 * la temática que el resto del texto ya delata. Antes se revisan sus pistas: si el texto calza con una,
 * va a esa temática ("hacerme exámenes" es de salud: uno no se "hace" un examen de la u). Si nada de eso
 * decide, van a la primera de su lista.
 */
const AMBIGUAS = [
  {
    raiz: 'examen',
    temas: ['estudios', 'salud'],
    // Se compara sin tildes: "hacerme", "hacerse", "me hago", "me hice", "que se haga"…
    pistas: { salud: /\b(hacer(me|te|se|le|les|nos)|(me|te|se|le|les|nos) (hago|haces|hace|hacemos|hacen|haga|hagas|hagan|hice|hizo|hicieron|haria|hacia))\b/ },
  },
];

/**
 * Temática de un pendiente (en una lista de una): la que más raíces reconoce. En empate gana la primera
 * de la lista ("entregar la práctica" queda en Estudios antes que en Trabajo).
 */
export function tematicasDe(texto) {
  const normal = sinTildes(texto.toLowerCase());
  const palabras = normal.split(/[^a-z0-9ñ]+/).filter(Boolean);
  // "ex" y otras raíces de 2 letras solo cuentan como palabra completa, para no confundir "examen" con "ex".
  const coincide = (palabra, raiz) => (raiz.length <= 2 ? palabra === raiz : palabra.startsWith(raiz));
  const conteo = Object.fromEntries(POR_PRIORIDAD.map(({ id, raices }) => [
    id,
    palabras.filter((palabra) => raices.some((raiz) => coincide(palabra, raiz))).length,
  ]));
  // Las ambiguas se suman después: a la temática de su pista, o a la que ya va ganando entre las suyas.
  for (const { raiz, temas, pistas = {} } of AMBIGUAS) {
    const n = palabras.filter((palabra) => coincide(palabra, raiz)).length;
    if (!n) continue;
    const porPista = temas.find((id) => pistas[id]?.test(normal));
    conteo[porPista ?? temas.reduce((mejor, id) => (conteo[id] > conteo[mejor] ? id : mejor))] += n;
  }
  const puntajes = POR_PRIORIDAD.map(({ id }) => ({ id, n: conteo[id] }))
    .filter(({ n }) => n > 0)
    .sort((a, b) => b.n - a.n); // sort es estable: en empate queda el orden de la lista
  if (puntajes.length) return [puntajes[0].id];
  return [tematicaMasCercana(palabras)];
}

// Si nada calza, se va a la temática más cercana.
const TEMATICA_POR_DEFECTO = 'hobbies';

/**
 * Temática más cercana para un texto que no calza con ninguna raíz: la que tenga más palabras que
 * empiecen igual que alguna de sus raíces (las primeras 4 letras: "biblioteca" se acerca a "bibliotec…").
 * Si tampoco hay ninguna, va a Pasatiempos.
 */
function tematicaMasCercana(palabras) {
  const prefijo = (palabra) => palabra.slice(0, 4);
  let mejor = TEMATICA_POR_DEFECTO;
  let puntos = 0;
  for (const { id, raices } of POR_PRIORIDAD) {
    const largas = raices.filter((raiz) => raiz.length >= 4);
    const n = palabras.filter((palabra) => palabra.length >= 4 && largas.some((raiz) => prefijo(raiz) === prefijo(palabra))).length;
    if (n > puntos) {
      mejor = id;
      puntos = n;
    }
  }
  return mejor;
}

/** Temática principal de un pendiente (la primera de tematicasDe). */
export const tematicaDe = (texto) => tematicasDe(texto)[0];

/** Datos de una temática por su id (nombre y color). */
// Temáticas que ya no existen, por si quedó un registro guardado con ellas: "Familia" se sumó a
// "Vínculos", "Sueños y proyectos" y luego "Proyectos" se sumaron a "Pasatiempos" (sus palabras de negocios
// y ahorro pasaron a "Trabajo"), y "Uno mismo" y "Otros" se eliminaron.
const RENOMBRADAS = { suenos: 'hobbies', proyectos: 'hobbies', familia: 'vinculos' };
const ELIMINADAS = ['uno-mismo', 'otros'];

export const temaPorId = (id) =>
  TEMATICAS.find((tema) => tema.id === (RENOMBRADAS[id] ?? id)) ?? TEMATICAS.find((tema) => tema.id === TEMATICA_POR_DEFECTO);

/* ---------- Habla chilena: muletillas ---------- */

// Muletillas que no aportan a la idea del pendiente (se quitan al guardar, como dice la bitácora).
const MULETILLAS = /(^|[\s,.;])(e+h+|e+m+|m{2,}|o sea|cach[aá][iy]|po|poh|puh|pos|we[oó]n|hue[vb]?[oó]n|wn)(?=$|[\s,.;!?])/giu;

/** Quita muletillas del dictado ("eh", "o sea", "cachai", "po", "weón"…) y ordena espacios y comas. */
export function limpiarDictado(texto) {
  let limpio = texto;
  // Se repite porque una muletilla puede quedar pegada a otra ("eh, o sea, po").
  for (let i = 0; i < 3; i++) limpio = limpio.replace(MULETILLAS, '$1');
  return limpio
    .replace(/\s+([,.;!?])/g, '$1') // sin espacio antes de la puntuación
    .replace(/([,;])(\s*[,;])+/g, '$1') // comas repetidas
    .replace(/^[\s,.;]+|[\s,;]+$/g, '') // sin comas sueltas al principio o al final
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/* ---------- Cuánto tiempo lleva pospuesto ---------- */

const NUMEROS = {
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30, medio: 0.5, media: 0.5, par: 2, varios: 3, varias: 3,
};
// Días de cada unidad (sin tildes: "años" se compara como "anos").
const UNIDADES = { dia: 1, semana: 7, mes: 30, semestre: 182, ano: 365 };
const diasDeUnidad = (palabra) => UNIDADES[Object.keys(UNIDADES).find((unidad) => palabra.startsWith(unidad))];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// Si no se dice cuánto, se teje un hilo corto, de un mes.
export const DIAS_SIN_DATO = 30;

/**
 * Cuántos días lleva pospuesto un pendiente, según lo que dice el texto: "lo pospuse dos meses", "hace 3
 * semanas", "un año y medio", "medio año", "desde marzo", "hace años", "toda la vida"… Si menciona varios
 * tiempos, se queda con el más largo. Devuelve null si el texto no dice cuánto.
 */
export function diasPospuesto(texto) {
  const t = sinTildes(texto.toLowerCase());
  const candidatos = [];
  const numero = `(\\d+(?:[.,]\\d+)?|${Object.keys(NUMEROS).join('|')})`;
  const unidad = '(dias?|semanas?|mes(?:es)?|semestres?|anos?)';
  // Un número y una unidad, con "y medio" opcional ("un año y medio").
  for (const [, n, u, medio] of t.matchAll(new RegExp(`\\b${numero}\\s+(?:de\\s+)?${unidad}\\b(\\s+y\\s+medi[oa])?`, 'g'))) {
    const cantidad = (NUMEROS[n] ?? parseFloat(n.replace(',', '.'))) + (medio ? 0.5 : 0);
    candidatos.push(cantidad * diasDeUnidad(u));
  }
  // Sin número: "hace años", "hace meses", "por semanas".
  for (const [, u] of t.matchAll(/\b(?:hace|por|llevo|lleva|desde hace)\s+(anos|meses|semanas|dias)\b/g)) {
    candidatos.push(3 * diasDeUnidad(u));
  }
  if (/\btoda la vida\b|\bdesde siempre\b/.test(t)) candidatos.push(20 * 365);
  if (/\bdesde (chic[oa]|nin[oa]|pequen[oa]|guagua)\b/.test(t)) candidatos.push(15 * 365);
  // "desde marzo": los meses entre ese mes y hoy.
  for (const [, mes] of t.matchAll(new RegExp(`\\bdesde (${MESES.join('|')})\\b`, 'g'))) {
    const hoy = new Date();
    const meses = (hoy.getMonth() - MESES.indexOf(mes) + 12) % 12 || 12;
    candidatos.push(meses * 30);
  }
  return candidatos.length ? Math.max(...candidatos) : null;
}

/** Cuánto lleva pospuesto, en palabras: "3 semanas", "2 meses", "1 año y medio". */
export function tiempoEnPalabras(dias) {
  if (dias == null) return 'sin tiempo dicho';
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  if (dias < 14) return plural(Math.round(dias), 'día', 'días');
  if (dias < 28) return plural(Math.round(dias / 7), 'semana', 'semanas');
  if (dias < 365) return plural(Math.round(dias / 30), 'mes', 'meses');
  const anos = Math.round((dias / 365) * 2) / 2;
  const enteros = Math.floor(anos);
  return enteros === 0 ? 'medio año' : `${plural(enteros, 'año', 'años')}${anos % 1 ? ' y medio' : ''}`;
}

/* ---------- Respaldo: descargar los registros en un documento de texto y volver a subirlos ---------- */

const dosCifras = (n) => String(n).padStart(2, '0');
/** Fecha y hora local en el formato del respaldo: "2026-11-05 18:57". */
const fechaLegible = (iso) => {
  const f = new Date(iso);
  return `${f.getFullYear()}-${dosCifras(f.getMonth() + 1)}-${dosCifras(f.getDate())} ${dosCifras(f.getHours())}:${dosCifras(f.getMinutes())}`;
};
// Un registro es el mismo si tiene la misma fecha (al minuto, como queda en el respaldo), temática y tiempo.
const claveDe = (r) => `${fechaLegible(r.fecha)}|${r.tema}|${r.dias ?? ''}`;

/**
 * Documento de texto con todos los registros guardados en este navegador: uno por línea, con su fecha, su
 * temática y cuánto tiempo lleva pospuesto ("2026-11-05 18:57 | Vínculos | 3 semanas"). No trae lo que
 * dijo cada persona: eso no se guarda. Las líneas que empiezan con # son explicaciones.
 */
export function textoDeRespuestas() {
  const lineas = cargarRespuestas().map((respuesta) =>
    [fechaLegible(respuesta.fecha), temaPorId(temaDeRespuesta(respuesta)).nombre, tiempoEnPalabras(diasDeRespuesta(respuesta))].join(' | '));
  return [
    '# ¿Qué tienes pendiente y hace cuánto lo pospones? · Respaldo de los registros',
    `# Descargado el ${fechaLegible(new Date().toISOString())} · ${lineas.length} ${lineas.length === 1 ? 'registro' : 'registros'}`,
    '# Un registro por línea: fecha | temática | cuánto tiempo lo ha pospuesto.',
    '# Para agregar más, escribe una línea por registro (por ejemplo: "Vínculos | 3 meses", o un pendiente dicho con sus palabras).',
    '',
    ...lineas,
    '',
  ].join('\r\n');
}

/** Lee una línea del respaldo: "fecha | temática | tiempo", "temática | tiempo" o un pendiente con sus palabras. */
function leerLinea(linea) {
  const partes = linea.split(' | ').map((parte) => parte.trim());
  let fecha = null;
  let tema = null;
  const coincide = partes[0].match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/);
  if (partes.length > 1 && coincide) {
    const [, a, m, d, h = '12', min = '00'] = coincide;
    fecha = new Date(+a, +m - 1, +d, +h, +min).toISOString();
    partes.shift();
  }
  if (partes.length > 1 && temaPorNombre(partes[0])) tema = temaPorNombre(partes.shift());
  return { fecha, tema, texto: partes.join(' | ').trim() };
}

/**
 * Suma a los registros de este navegador los de un respaldo: el documento de texto que se descarga (o uno
 * escrito a mano, una línea por testimonio) o una planilla CSV con una columna `texto`. Los datos se van
 * acumulando: los que ya estaban (mismo texto y fecha) no se repiten. Devuelve cuántos se agregaron y
 * cuántos ya estaban.
 */
export function subirRespaldo(contenido) {
  const limpio = contenido.replace(/^\uFEFF/, '');
  const filas = esPlanilla(limpio) ? filasDePlanilla(limpio) : limpio.split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter((linea) => linea && !linea.startsWith('#'))
    .map(leerLinea);

  const respuestas = cargarRespuestas();
  const vistos = new Set(respuestas.map(claveDe));
  let agregados = 0;
  let repetidos = 0;
  for (const { texto, fecha: leida, tema } of filas) {
    if (!texto) continue;
    // Del texto (o del tiempo escrito, "3 meses") se saca el tiempo pospuesto; la temática escrita manda
    // si la hay (es la que se detectó al registrarlo), si no se detecta del texto. El texto no se guarda.
    const respuesta = registroDe(texto, leida ?? new Date().toISOString());
    if (tema) respuesta.tema = tema;
    if (/^sin tiempo dicho$/i.test(texto)) respuesta.dias = null;
    if (vistos.has(claveDe(respuesta))) {
      repetidos += 1;
      continue;
    }
    respuestas.push(respuesta);
    vistos.add(claveDe(respuesta));
    agregados += 1;
  }
  respuestas.sort((a, b) => a.fecha.localeCompare(b.fecha));
  localStorage.setItem(KEY, JSON.stringify(respuestas));
  return { agregados, repetidos };
}

/* También se aceptan planillas CSV (por ejemplo, las que se descargaban antes), con una columna `texto`. */

/** Es una planilla si su primera línea tiene una columna llamada exactamente "texto". */
const esPlanilla = (texto) =>
  texto.split(/\r?\n/, 1)[0].split(/[;,\t]/).some((celda) => sinTildes(celda.replace(/"/g, '').trim().toLowerCase()) === 'texto');

function filasDePlanilla(texto) {
  const [titulos, ...filas] = leerCSV(texto);
  const columna = (nombre) => titulos.findIndex((t) => sinTildes(t.trim().toLowerCase()) === nombre);
  const [cFecha, cTexto, cTema] = ['fecha', 'texto', 'tematica_elegida'].map(columna);
  return filas.map((fila) => {
    const fecha = cFecha === -1 ? NaN : Date.parse(fila[cFecha]);
    return {
      texto: (fila[cTexto] ?? '').trim(),
      fecha: Number.isNaN(fecha) ? null : new Date(fecha).toISOString(),
      tema: cTema === -1 ? null : temaPorNombre(fila[cTema]),
    };
  });
}

/** Lee un CSV (separado por punto y coma, coma o tabulación; con o sin comillas) como lista de filas. */
function leerCSV(texto) {
  const limpio = texto.replace(/^﻿/, '');
  const primera = limpio.split(/\r?\n/, 1)[0];
  const separador = [';', ',', '\t'].reduce((mejor, s) => (primera.split(s).length > primera.split(mejor).length ? s : mejor), ';');
  const filas = [];
  let fila = [];
  let valor = '';
  let entreComillas = false;
  for (let i = 0; i < limpio.length; i++) {
    const c = limpio[i];
    if (entreComillas) {
      if (c === '"' && limpio[i + 1] === '"') {
        valor += '"';
        i++;
      } else if (c === '"') entreComillas = false;
      else valor += c;
    } else if (c === '"') entreComillas = true;
    else if (c === separador) {
      fila.push(valor);
      valor = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && limpio[i + 1] === '\n') i++;
      fila.push(valor);
      filas.push(fila);
      fila = [];
      valor = '';
    } else valor += c;
  }
  if (valor || fila.length) {
    fila.push(valor);
    filas.push(fila);
  }
  return filas.filter((f) => f.some((v) => v.trim()));
}

/** Busca una temática por su id o por su nombre ("Vínculos", "vinculos"…); null si no es ninguna. */
function temaPorNombre(nombre) {
  const buscado = sinTildes(String(nombre ?? '').trim().toLowerCase());
  if (!buscado) return null;
  const tema = TEMATICAS.find((t) => t.id === buscado || sinTildes(t.nombre.toLowerCase()) === buscado);
  return tema?.id ?? null;
}

/* ---------- Los registros guardados antes con su texto: se convierten y el texto se borra ---------- */

try {
  const guardados = JSON.parse(localStorage.getItem(KEY)) ?? [];
  if (guardados.some((r) => 'texto' in r)) {
    const convertidos = guardados.map((r) =>
      'texto' in r ? { id: r.id, fecha: r.fecha, tema: tematicaDe(r.texto), dias: diasPospuesto(r.texto) } : r);
    localStorage.setItem(KEY, JSON.stringify(convertidos));
  }
} catch {
  // Sin almacenamiento o datos ilegibles: no hay nada que convertir.
}
