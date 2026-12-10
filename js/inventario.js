import { CLAVE_CERRADO, TEMATICAS, cargarRespuestas, diasDeRespuesta, temaDeRespuesta, temaPorId } from './respuestas.js';
import { pelotitasDe } from './recorte.js';

/*
 * Los abalorios que hay de verdad en la instalación, por color. Cada registro gasta sus pelotitas (una por
 * semana pospuesta) del color de su temática y un tope negro. Cuando se acaba un color (o los topes), o un
 * registro pide más de los que quedan, se detienen todos los registros: la web deja de recibir pendientes.
 * Un valor `null` es un color sin contar todavía: no tiene límite. Al borrar los registros, vuelven a estar todos.
 */
export const INVENTARIO = {
  vinculos: 100, // naranja (por confirmar)
  estudios: 100, // amarillo (por confirmar)
  trabajo: 110, // azul oscuro
  salud: 122, // celeste
  hobbies: 100, // verde
};
export const TOPES = 100; // topes negros: uno por registro (por confirmar)

/** Cuántas pelotitas de cada temática (y cuántos topes) ya gastaron los registros guardados. */
function gastados() {
  const usados = Object.fromEntries(TEMATICAS.map((tema) => [tema.id, 0]));
  const respuestas = cargarRespuestas();
  for (const r of respuestas) usados[temaPorId(temaDeRespuesta(r)).id] += pelotitasDe(diasDeRespuesta(r));
  return { usados, topes: respuestas.length };
}

/** Lo que queda de cada color y de topes (Infinity si no tiene límite). */
export function quedan() {
  const { usados, topes } = gastados();
  const resto = (total, usado) => (total == null ? Infinity : total - usado);
  return {
    colores: Object.fromEntries(TEMATICAS.map((tema) => [tema.id, resto(INVENTARIO[tema.id], usados[tema.id])])),
    topes: resto(TOPES, topes),
  };
}

/** Por qué se detuvieron los registros (un texto), o null si siguen abiertos. */
export function motivoCierre() {
  try {
    const guardado = localStorage.getItem(CLAVE_CERRADO);
    if (guardado) return guardado;
  } catch {
    // Sin almacenamiento: se calcula con lo que hay.
  }
  const { colores, topes } = quedan();
  const agotado = TEMATICAS.find((tema) => colores[tema.id] <= 0);
  if (agotado) return `Se acabaron los abalorios de color ${agotado.colorNombre}.`;
  if (topes <= 0) return 'Se acabaron los topes negros.';
  return null;
}

/**
 * Revisa si un pendiente nuevo cabe en lo que queda. Si no cabe, se detienen los registros (queda guardado
 * hasta que se borren los registros) y devuelve el motivo; si cabe, devuelve null.
 */
export function cerrarSiNoCabe(temaId, dias) {
  const { colores, topes } = quedan();
  const tema = temaPorId(temaId);
  let motivo = null;
  if (colores[tema.id] < pelotitasDe(dias)) motivo = `Se acabaron los abalorios de color ${tema.colorNombre}.`;
  else if (topes < 1) motivo = 'Se acabaron los topes negros.';
  if (motivo) {
    try {
      localStorage.setItem(CLAVE_CERRADO, motivo);
    } catch {
      // Sin almacenamiento: igual se rechaza este registro.
    }
  }
  return motivo;
}
