/**
 * Pendientes del modo registro. Son anónimos: no se guarda quién habla, ni su voz, ni lo que dice. Del
 * texto dictado solo se saca su temática, cuánto tiempo lleva pospuesto y sus palabras clave (sin nombres
 * propios ni palabras de relleno), y el texto se descarta. Se guardan en el navegador (localStorage): solo
 * se ven en el mismo computador o tablet.
 */
import { REGISTROS_BASE, VERSION_BASE } from './registros-base.js';

const KEY = 'diseno-abierto:respuestas';
/** Si se detuvieron los registros porque se acabaron los abalorios: el motivo (se borra con los registros). */
export const CLAVE_CERRADO = 'diseno-abierto:registros-cerrados';

// Borra las respuestas de prueba guardadas antes con la clave anterior.
try {
  localStorage.removeItem('entrada-faad:respuestas');
} catch {
  // Sin acceso al almacenamiento: no hay nada que borrar.
}

/** Un registro: su temática, cuántos días lleva pospuesto y sus palabras clave, sacados del texto (que no se guarda). */
function registroDe(texto, fecha) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    fecha,
    tema: tematicaDe(texto),
    dias: diasPospuesto(texto),
    palabras: palabrasClaveDe(texto),
  };
}

/** Los registros guardados, siempre en el orden en que se hicieron (por fecha): así se ensartan los abalorios. */
export function cargarRespuestas() {
  try {
    const lista = JSON.parse(localStorage.getItem(KEY)) ?? [];
    return lista.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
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
/** Sus palabras clave (los registros anteriores a guardarlas no tienen). */
export const palabrasDeRespuesta = (respuesta) => respuesta.palabras ?? [];

/**
 * Todas las palabras clave de los registros guardados, para la visualización final: cuántas veces se dijo
 * cada una, en total y por temática, de la más dicha a la menos.
 * [{ palabra: 'mamá', veces: 4, porTema: { vinculos: 4 } }, …]
 */
export function palabrasClave() {
  const cuenta = new Map();
  for (const r of cargarRespuestas()) {
    const tema = temaPorId(temaDeRespuesta(r)).id;
    for (const palabra of palabrasDeRespuesta(r)) {
      const item = cuenta.get(palabra) ?? { palabra, veces: 0, porTema: {} };
      item.veces += 1;
      item.porTema[tema] = (item.porTema[tema] ?? 0) + 1;
      cuenta.set(palabra, item);
    }
  }
  return [...cuenta.values()].sort((a, b) => b.veces - a.veces || a.palabra.localeCompare(b.palabra, 'es'));
}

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
    localStorage.removeItem(CLAVE_CERRADO); // con los registros borrados, los abalorios vuelven a estar todos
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
  { id: 'estudios', nombre: 'Estudios', color: '#e0a800', colorNombre: 'amarillo', raices: ['estudi', 'tesis', 'ramo', 'prueb', 'solemne', 'ayudantia', 'facu', 'u', 'certamen', 'carrera', 'titul', 'universidad', 'clase', 'curso', 'entrega', 'taller', 'tarea', 'nota', 'semestre', 'profe', 'apunte', 'inform', 'investig', 'portafolio', 'bitacora', 'beca', 'intercambio'] },
  { id: 'trabajo', nombre: 'Trabajo', color: '#1d2f7a', colorNombre: 'azul oscuro', raices: ['trabaj', 'pega', 'jef', 'pituto', 'pegita', 'chamba', 'turno', 'boleta', 'honorario', 'empleo', 'sueldo', 'cliente', 'oficina', 'contrato', 'renunci', 'practica', 'postul', 'curriculum', 'freelance', 'encargo', 'emprend', 'negocio', 'pyme', 'ahorr'] },
  { id: 'vinculos', nombre: 'Vínculos', color: '#f07c1a', colorNombre: 'naranja', raices: ['mama', 'papa', 'padre', 'madre', 'herman', 'abuel', 'tata', 'mami', 'papi', 'mamit', 'papit', 'guagua', 'suegr', 'cunad', 'nieto', 'nieta', 'hijo', 'hija', 'familia', 'tia', 'tio', 'prim', 'sobrin', 'amig', 'pareja', 'polol', 'yunta', 'companer', 'compadre', 'amigui', 'cabros', 'carrete', 'junta', 'perdon', 'disculp', 'convers', 'hablar', 'hable', 'decirle', 'carta', 'llamar', 'llamad', 'relacion', 'amor', 'agradec', 'gracias', 'reencontr', 'visitar', 'escribirle', 'ex'] },
  { id: 'salud', nombre: 'Salud', color: '#3aa6e0', colorNombre: 'celeste', raices: ['salud', 'medic', 'doctor', 'dentist', 'muela', 'kine', 'consultorio', 'cesfam', 'remedio', 'pastilla', 'ejercicio', 'gimnasio', 'gym', 'deporte', 'correr', 'nadar', 'natacion', 'dormir', 'dieta', 'comer', 'terapia', 'psicolog', 'cuerpo', 'peso', 'enferm', 'fumar', 'sangre', 'orina', 'hemograma', 'laboratori', 'chequeo', 'vacun', 'hospital', 'clinic', 'urgencia', 'fonasa', 'isapre', 'tratamiento', 'cirugia', 'operacion', 'operarme', 'dolor', 'espalda', 'rodilla', 'diente', 'ortodonci', 'frenillo', 'bracket', 'oculist', 'oftalmolog', 'lentes', 'ginecolog', 'dermatolog', 'traumatolog', 'cardiolog', 'neurolog', 'otorrino', 'nutri', 'ecograf', 'mamograf', 'radiograf', 'resonancia', 'colesterol', 'glicemia', 'diabet', 'alergi', 'covid', 'pcr', 'ansiedad', 'depresion', 'yoga', 'pilates', 'medita'] },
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

/* ---------- Palabras clave ---------- */

// Palabras que no dicen de qué se trata el pendiente (se comparan sin tildes): artículos, pronombres,
// verbos de relleno, cómo se dice que se pospone y el tiempo ("hace", "meses", "dos"…), que ya se guarda aparte.
const VACIAS = new Set(`
  a al algo alguien algun alguna algunas alguno algunos ante antes aqui asi aun bien cada casi como con contra
  cual cuando cuanto de del desde donde dos durante el ella ellas ello ellos en entre era eran eres es esa esas
  ese eso esos esta estaba estado estan estar estas este esto estos estoy fue fueron ha hace hacen hacer hacia
  hago han has hasta hay he hecho hemos la las le les lo los mas me mi mis mismo mucho muchos muy nada ni
  no nos nosotros nunca o otra otras otro otros para pero poco por porque pues que quien quiero se sea
  ser si sido siempre sin sobre solo son su sus tal tambien tan tanto te tener tengo tenia ti tiene tienen
  todavia todo todos tu tus un una unas uno unos usted ya yo y e u

  debo deberia debia puedo pude podido quisiera queria quiere necesito necesitaba voy vas va iba ir
  sigo sigue seguir tenido dejo deje dejado dejando cosa cosas tema temas vez veces ahora luego despues
  hoy ayer manana igual bueno nose sabe se creo pendiente pendientes pospongo pospuse pospuesto posponer
  posponiendo postergo postergue postergado postergar postergando aplazo aplazado atrasado llevo lleva
  llevaba llevamos hacerme hacerlo hacerla hice dijo dice dicen dije fuera tenga tuve sido

  dia dias semana semanas mes meses semestre semestres ano anos medio media vida rato tiempo par varios varias
  una uno dos tres cuatro cinco seis siete ocho nueve diez once doce quince veinte treinta
  enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre
`.trim().split(/\s+/));

/**
 * Palabras clave de un pendiente: las que dicen de qué se trata ("llamar", "mamá", "exámenes", "sangre"),
 * en minúscula, sin repetirse y en el orden en que se dijeron. Se quitan las palabras de relleno, los
 * números y los nombres propios (con mayúscula en medio de una frase), para que el registro siga anónimo.
 */
export function palabrasClaveDe(texto) {
  const claves = [];
  const limpio = limpiarDictado(texto);
  for (const m of limpio.matchAll(/\p{L}+/gu)) {
    const original = m[0];
    // Un nombre propio: con mayúscula y no al comienzo de una frase.
    const antes = limpio.slice(0, m.index).trimEnd();
    if (/^\p{Lu}/u.test(original) && antes && !/[.!?¿¡]$/.test(antes)) continue;
    const palabra = original.toLowerCase();
    if (palabra.length < 3 || VACIAS.has(sinTildes(palabra)) || claves.includes(palabra)) continue;
    claves.push(palabra);
  }
  return claves;
}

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
/**
 * Fecha y hora local en el formato del respaldo: "2026-11-05 18:57:32". Con los segundos, los registros vuelven
 * a quedar en el mismo orden al subir el respaldo (y los abalorios se ensartan igual).
 */
const fechaLegible = (iso, segundos = true) => {
  const f = new Date(iso);
  const hora = `${dosCifras(f.getHours())}:${dosCifras(f.getMinutes())}${segundos ? `:${dosCifras(f.getSeconds())}` : ''}`;
  return `${f.getFullYear()}-${dosCifras(f.getMonth() + 1)}-${dosCifras(f.getDate())} ${hora}`;
};
// Un registro es el mismo si tiene la misma fecha (al minuto), temática y tiempo, tal como quedan escritos en el
// respaldo: así un registro y su copia leída de un archivo no se repiten.
const claveDe = (r) => `${fechaLegible(r.fecha, false)}|${temaPorId(r.tema).id}|${tiempoEnPalabras(r.dias ?? null)}`;

/**
 * Documento de texto con todos los registros guardados en este navegador: uno por línea, con su fecha, su
 * temática, cuánto tiempo lleva pospuesto y sus palabras clave ("2026-11-05 18:57 | Vínculos | 3 semanas |
 * llamar, mamá"). No trae lo que dijo cada persona: eso no se guarda. Las líneas que empiezan con # son
 * explicaciones.
 */
export function textoDeRespuestas(lista = cargarRespuestas()) {
  const lineas = lista.map((respuesta) =>
    [fechaLegible(respuesta.fecha), temaPorId(temaDeRespuesta(respuesta)).nombre, tiempoEnPalabras(diasDeRespuesta(respuesta)), palabrasDeRespuesta(respuesta).join(', ')].filter(Boolean).join(' | '));
  return [
    '# ¿Qué tienes pendiente y hace cuánto lo pospones? · Respaldo de los registros',
    `# Descargado el ${fechaLegible(new Date().toISOString(), false)} · ${lineas.length} ${lineas.length === 1 ? 'registro' : 'registros'}`,
    '# Un registro por línea, en el orden en que se hicieron: fecha y hora | temática | cuánto tiempo lo ha pospuesto | palabras clave.',
    '# Para agregar más, escribe una línea por registro (por ejemplo: "Vínculos | 3 meses", o un pendiente dicho con sus palabras).',
    '',
    ...lineas,
    '',
  ].join('\r\n');
}

/**
 * Lee una línea del respaldo: "fecha | temática | tiempo | palabras clave", "temática | tiempo" o un
 * pendiente con sus palabras. Las palabras clave son la última columna, cuando hay una después del tiempo.
 */
function leerLinea(linea) {
  const partes = linea.split(' | ').map((parte) => parte.trim());
  let fecha = null;
  let tema = null;
  const coincide = partes[0].match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (partes.length > 1 && coincide) {
    const [, a, m, d, h = '12', min = '00', seg = '00'] = coincide;
    fecha = new Date(+a, +m - 1, +d, +h, +min, +seg).toISOString();
    partes.shift();
  }
  if (partes.length > 1 && temaPorNombre(partes[0])) tema = temaPorNombre(partes.shift());
  const palabras = tema && partes.length > 1 ? partes.pop().split(',').map((p) => p.trim().toLowerCase()).filter(Boolean) : null;
  return { fecha, tema, palabras, texto: partes.join(' | ').trim() };
}

/**
 * Los registros de un respaldo: el documento de texto que se descarga (o uno escrito a mano, una línea por
 * testimonio) o una planilla CSV con una columna `texto`. Del texto (o del tiempo escrito, "3 meses") se saca
 * el tiempo pospuesto y las palabras clave; la temática y las palabras escritas mandan si las hay (son las que
 * se detectaron al registrarlo). El texto no se guarda.
 */
export function registrosDeTexto(contenido) {
  const limpio = contenido.replace(/^\uFEFF/, '');
  const filas = esPlanilla(limpio) ? filasDePlanilla(limpio) : limpio.split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter((linea) => linea && !linea.startsWith('#'))
    .map(leerLinea);
  return filas.filter(({ texto }) => texto).map(({ texto, fecha, tema, palabras }) => {
    const respuesta = registroDe(texto, fecha ?? new Date().toISOString());
    if (tema) respuesta.tema = tema;
    if (palabras) respuesta.palabras = palabras;
    if (/^sin tiempo dicho$/i.test(texto)) {
      respuesta.dias = null;
      if (!palabras) respuesta.palabras = []; // "sin tiempo dicho" no son palabras clave
    }
    return respuesta;
  });
}

/**
 * Junta dos listas de registros sin repetir (mismo minuto, temática y tiempo), en orden de fecha. Devuelve la
 * lista y cuántos de `nuevos` se agregaron y cuántos ya estaban.
 */
export function combinarRegistros(base, nuevos) {
  const lista = [...base];
  const vistos = new Set(lista.map(claveDe));
  let agregados = 0;
  let repetidos = 0;
  for (const r of nuevos) {
    if (vistos.has(claveDe(r))) {
      repetidos += 1;
      continue;
    }
    lista.push(r);
    vistos.add(claveDe(r));
    agregados += 1;
  }
  lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
  return { lista, agregados, repetidos };
}

/**
 * Suma a los registros de este navegador los de un respaldo. Los datos se van acumulando: los que ya
 * estaban no se repiten. Devuelve cuántos se agregaron y cuántos ya estaban.
 */
export function subirRespaldo(contenido) {
  const { lista, agregados, repetidos } = combinarRegistros(cargarRespuestas(), registrosDeTexto(contenido));
  localStorage.setItem(KEY, JSON.stringify(lista));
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
      'texto' in r ? { id: r.id, fecha: r.fecha, tema: tematicaDe(r.texto), dias: diasPospuesto(r.texto), palabras: palabrasClaveDe(r.texto) } : r);
    localStorage.setItem(KEY, JSON.stringify(convertidos));
  }
} catch {
  // Sin almacenamiento o datos ilegibles: no hay nada que convertir.
}

/* ---------- Datos de partida: reemplazan el historial de cada navegador una vez por versión ---------- */

const CLAVE_VERSION = 'diseno-abierto:version-datos';
// Los registros de partida quedan antes de cualquier registro nuevo, uno por minuto, en el orden de la lista.
const INICIO_BASE = new Date(2026, 11, 10, 9, 0, 0);

// La versión incluye una huella de la lista: si la lista cambia, se vuelve a cargar aunque no cambie VERSION_BASE.
const huella = [...REGISTROS_BASE].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
const VERSION_DATOS = `${VERSION_BASE}-${huella}`;

try {
  if (localStorage.getItem(CLAVE_VERSION) !== VERSION_DATOS) {
    // Una línea "> palo nuevo" hace que el registro siguiente empiece en un palo vacío.
    const base = [];
    let nuevoPalo = false;
    for (const linea of REGISTROS_BASE.split(/\r?\n/)) {
      if (/^>\s*palo nuevo\s*$/i.test(linea.trim())) {
        nuevoPalo = true;
        continue;
      }
      const [r] = registrosDeTexto(linea);
      if (!r) continue;
      base.push({ ...r, fecha: new Date(INICIO_BASE.getTime() + base.length * 60_000).toISOString(), ...(nuevoPalo && { nuevoPalo }) });
      nuevoPalo = false;
    }
    localStorage.setItem(KEY, JSON.stringify(base));
    localStorage.removeItem(CLAVE_CERRADO);
    localStorage.setItem(CLAVE_VERSION, VERSION_DATOS);
  }
} catch {
  // Sin almacenamiento: no hay historial que reemplazar.
}
