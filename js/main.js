import { EJEMPLOS } from './ejemplos.js';
import {
  borrarRespuestas,
  cargarRespuestas,
  diasDeRespuesta,
  diasPospuesto,
  horaDe,
  subirRespaldo,
  textoDeRespuestas,
  temaPorId,
  tematicasDe,
  temasDeRespuesta,
} from './respuestas.js';

/*
 * Los pendientes: los registros reales (y, si se simula, los de ejemplo), en orden de registro. Las
 * visualizaciones (los abalorios) se enteran de sus cambios con alCambiarPendientes. Aquí también van el
 * modo simulación y el menú de respaldo (descargar, subir y borrar registros).
 */

const pendientes = [];

/** Suma un pendiente en su lugar (por hora de registro); si `avisarle`, avisa que llegó uno nuevo. */
function colocar({ texto, hora, temas, dias: diasDados }, avisarle = true) {
  // Los registros reales traen sus días (su texto no se guarda); los de ejemplo, su texto.
  const dias = diasDados !== undefined ? diasDados : diasPospuesto(texto);
  // La temática elegida a mano (si la hay) manda sobre la detectada en el texto.
  const pendiente = { texto, hora, temas: (temas ?? tematicasDe(texto)).map(temaPorId), dias };
  const i = pendientes.findIndex((otro) => otro.hora > hora);
  pendientes.splice(i === -1 ? pendientes.length : i, 0, pendiente);
  if (avisarle) avisar(pendiente);
  return pendiente;
}

/* ---------- Simular registros (ejemplos) o solo los reales ---------- */

const CLAVE_SIMULAR = 'diseno-abierto:simular';
// Siempre parte con los registros reales (sin simulación), aunque la última vez se haya dejado prendida.
let simular = false;
try {
  localStorage.removeItem(CLAVE_SIMULAR);
} catch {
  // Sin almacenamiento: no hay nada que olvidar.
}

/** Los registros reales (siempre) y, si se está simulando, también los de ejemplo; en orden de registro. */
function pendientesDelDia() {
  const ejemplos = simular ? EJEMPLOS : [];
  const reales = cargarRespuestas().map((respuesta) => ({ texto: '', hora: horaDe(respuesta), temas: temasDeRespuesta(respuesta), dias: diasDeRespuesta(respuesta) }));
  return [...ejemplos, ...reales].sort((a, b) => a.hora - b.hora);
}

/** Vuelve a cargar los pendientes con lo que corresponde al modo actual. */
function cargarDia() {
  pendientes.length = 0;
  pendientesDelDia().forEach((pendiente) => colocar(pendiente, false));
  avisar(null);
}

/* ---------- Las visualizaciones se enteran de los cambios ---------- */

const oyentes = [];

/**
 * `fn(pendientes, nuevo)` se llama cada vez que cambian los pendientes del día: al cargarlos de nuevo
 * (`nuevo` es null) o cuando llega un pendiente recién registrado (`nuevo` es ese pendiente).
 */
export function alCambiarPendientes(fn) {
  oyentes.push(fn);
  fn(pendientes, null); // también sin pendientes: así se dibuja lo que corresponde a un día vacío
}

function avisar(nuevo) {
  for (const fn of oyentes) fn(pendientes, nuevo);
}


const botonSimular = document.querySelector('#btn-simular');

function mostrarModoSimulacion() {
  botonSimular.setAttribute('aria-pressed', String(simular));
  botonSimular.textContent = simular ? 'Simulando registros ✓' : 'Simular registros';
}

botonSimular.addEventListener('click', () => {
  simular = !simular;
  mostrarModoSimulacion();
  cargarDia();
});
mostrarModoSimulacion();

// Borrar los registros reales guardados en este navegador (por ejemplo, pruebas antes del evento).
document.querySelector('#btn-borrar-registros').addEventListener('click', () => {
  const cuantos = cargarRespuestas().length;
  if (!cuantos) {
    window.alert('No hay registros reales guardados en este navegador.');
    return;
  }
  const texto = `¿Borrar ${cuantos === 1 ? 'el registro real' : `los ${cuantos} registros reales`} guardados en este navegador? No se puede deshacer.`;
  if (!window.confirm(texto)) return;
  borrarRespuestas();
  cargarDia();
});

// El botoncito de la esquina abre y cierra el menú de respaldo.
const botonRespaldo = document.querySelector('#btn-respaldo');
const menuRespaldo = document.querySelector('#respaldo-menu');
botonRespaldo.addEventListener('click', () => {
  menuRespaldo.hidden = !menuRespaldo.hidden;
  botonRespaldo.setAttribute('aria-expanded', String(!menuRespaldo.hidden));
});

// Respaldo: descargar todos los registros reales en un documento de texto, para guardarlo aparte.
document.querySelector('#btn-descargar-registros').addEventListener('click', () => {
  const archivo = new Blob([textoDeRespuestas()], { type: 'text/plain;charset=utf-8' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = `registros-pendientes-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
});

// Subir un respaldo: sus registros se suman a los de este navegador (se acumulan, sin repetirse).
const archivoRegistros = document.querySelector('#archivo-registros');
document.querySelector('#btn-subir-registros').addEventListener('click', () => archivoRegistros.click());
archivoRegistros.addEventListener('change', async () => {
  const [archivo] = archivoRegistros.files;
  archivoRegistros.value = ''; // así se puede volver a subir el mismo archivo
  if (!archivo) return;
  try {
    const { agregados, repetidos } = subirRespaldo(await archivo.text());
    const partes = [`Se agregaron ${agregados} ${agregados === 1 ? 'registro' : 'registros'}.`];
    if (repetidos) partes.push(`${repetidos} ya estaban y no se repitieron.`);
    window.alert(partes.join(' '));
    if (agregados) cargarDia();
  } catch (error) {
    window.alert(`No se pudo leer el respaldo: ${error.message}`);
  }
});

/** Un pendiente recién registrado se suma a los demás. */
export function lanzarRespuesta(respuesta) {
  colocar({ texto: '', hora: horaDe(respuesta), temas: temasDeRespuesta(respuesta), dias: diasDeRespuesta(respuesta) });
}

cargarDia();
