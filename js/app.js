import { cerrarSiNoCabe, motivoCierre } from './inventario.js';
import { alCambiarPendientes, lanzarRespuesta } from './main.js';
import { mostrarRecorte, pedirCompromiso, verGuirnaldas } from './recorte.js';
import { diasPospuesto, guardarBorrador, guardarRespuesta, leerBorrador, limpiarDictado, temaPorId, tematicasDe, tiempoEnPalabras } from './respuestas.js';

// Una sola pantalla: registro a la izquierda y visualización (los abalorios) a la derecha.

/* ---------- Formulario de registro ---------- */

const form = document.querySelector('#form-registro');
const campo = document.querySelector('#respuesta');
const aviso = document.querySelector('#registro-aviso');

function enviar() {
  // Se guarda sin muletillas del habla chilena ("eh", "o sea", "cachai", "po"…).
  const texto = limpiarDictado(campo.value);
  if (motivoCierre()) {
    mostrarCierre();
    return;
  }
  if (!texto) {
    aviso.textContent = 'Dicta tu pendiente antes de enviar.';
    return;
  }
  // Sin el tiempo pospuesto no hay cuántas pelotitas tomar: el registro no se incluye (y lo dictado se queda,
  // para que lo complete).
  if (diasPospuesto(texto) == null) {
    aviso.textContent = 'No se puede incluir el registro porque falta el tiempo pospuesto. Cuenta hace cuánto lo pospones (por ejemplo, "hace dos meses").';
    return;
  }

  // Deja de escuchar sin que un resultado tardío vuelva a escribir en el campo.
  if (reconocimiento) reconocimiento.onresult = null;
  detenerDictado();

  // Si este pendiente pide más abalorios de los que quedan de su color, no se registra y se detienen los
  // registros al instante.
  if (cerrarSiNoCabe(tematicasDe(texto)[0], diasPospuesto(texto))) {
    limpiarCampo();
    mostrarCierre();
    return;
  }

  // Antes de guardar, la persona decide si participa: solo si se compromete se guarda su registro y pasa
  // a las instrucciones; si no, lo dictado se borra y no se agrega nada (ni datos ni abalorios).
  pedirCompromiso(temaPorId(tematicasDe(texto)[0]), diasPospuesto(texto), {
    si: () => {
      // Anónimo: solo se guarda el texto y la hora, nunca quién habla. La temática se detecta del texto.
      const respuesta = guardarRespuesta(texto);
      if (!respuesta) {
        aviso.textContent = 'No se pudo guardar el pendiente en este navegador.';
        return false;
      }
      lanzarRespuesta(respuesta);
      dejarListo();
      // Las instrucciones: cuántas pelotitas tomar y dónde ensartarlas.
      mostrarRecorte(respuesta);
      return true;
    },
    no: dejarListo,
  });
}

/** Limpia lo dictado para la siguiente persona (sin mensaje de agradecimiento). */
function dejarListo() {
  limpiarCampo();
  estado.textContent = 'Aprieta el botón y cuenta tu pendiente.';
  aviso.textContent = '';
  mostrarCierre();
}

/* ---------- Se acabaron los abalorios: se detienen los registros ---------- */

const botonEnviar = form.querySelector('.boton-enviar');

/** Con los registros detenidos no se puede dictar ni enviar; al borrar los registros se vuelve a abrir. */
function mostrarCierre() {
  const motivo = motivoCierre();
  if (motivo && escuchando) detenerDictado();
  botonDictar.disabled = Boolean(motivo);
  botonEnviar.disabled = Boolean(motivo);
  form.classList.toggle('cerrado', Boolean(motivo));
  if (motivo) {
    estado.textContent = '';
    aviso.textContent = `${motivo} Los registros están cerrados.`;
  } else if (aviso.textContent.endsWith('Los registros están cerrados.')) {
    aviso.textContent = '';
    estado.textContent = 'Aprieta el botón y cuenta tu pendiente.';
  }
}

/** Vacía el campo y su borrador (solo al enviar o al presionar Eliminar). */
function limpiarCampo() {
  campo.value = '';
  guardarBorrador('');
  actualizarBorrar();
  colorearSegunTema();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  enviar();
});

/* ---------- Dictado por voz (Web Speech API) ---------- */

const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;
const botonDictar = document.querySelector('#btn-dictar');
const textoBoton = document.querySelector('#btn-dictar-texto');
const estado = document.querySelector('#dictado-estado');

let reconocimiento = null;
let escuchando = false;

function mostrarEscucha(activo) {
  escuchando = activo;
  botonDictar.classList.toggle('escuchando', activo);
  botonDictar.setAttribute('aria-pressed', String(activo));
  textoBoton.textContent = activo ? 'Escuchando… toca para terminar' : 'Dictar pendiente';
}

function iniciarDictado() {
  if (!Reconocimiento || escuchando) return;

  reconocimiento = new Reconocimiento();
  reconocimiento.lang = 'es-CL';
  reconocimiento.interimResults = true; // muestra el texto mientras se habla
  reconocimiento.continuous = true; // sigue escuchando hasta que se toca el botón o se envía

  // Lo dictado se va sumando a lo que ya había en el campo y nunca se reemplaza: cada resultado final
  // se agrega una sola vez, aunque el navegador reinicie su lista de resultados en medio del dictado.
  const textoPrevio = campo.value.trim();
  const finales = [];
  let vistos = new Set();
  let largoAnterior = 0;

  reconocimiento.onstart = () => {
    mostrarEscucha(true);
    estado.textContent = 'Habla ahora: tu pendiente se escribirá abajo. Puedes dictar varias veces antes de enviar.';
  };

  reconocimiento.onresult = (event) => {
    // Si la lista de resultados se achica, el navegador la reinició: los índices vuelven a empezar.
    if (event.results.length < largoAnterior) vistos = new Set();
    largoAnterior = event.results.length;

    let parcial = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const resultado = event.results[i];
      const texto = resultado[0].transcript.trim();
      if (!texto) continue;
      if (resultado.isFinal) {
        if (!vistos.has(i)) {
          vistos.add(i);
          finales.push(texto);
        }
      } else {
        parcial += ` ${texto}`;
      }
    }
    const nuevo = [textoPrevio, ...finales, parcial.trim()].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    // Nunca se reemplaza por algo más corto que lo que ya había (no se pierde nada de lo dictado).
    if (nuevo.length >= textoPrevio.length) campo.value = nuevo;
    guardarBorrador(campo.value);
    actualizarBorrar();
    colorearSegunTema();
  };

  reconocimiento.onerror = (event) => {
    const mensajes = {
      'not-allowed': 'Permite el uso del micrófono en el navegador para dictar.',
      'service-not-allowed': 'Este navegador no permite dictar aquí.',
      'no-speech': 'No te escuché. Toca el micrófono e intenta de nuevo.',
      'audio-capture': 'No se encontró un micrófono.',
      network: 'Sin conexión: el dictado necesita internet.',
    };
    estado.textContent = mensajes[event.error] ?? 'No se pudo dictar. Intenta de nuevo.';
  };

  reconocimiento.onend = () => {
    mostrarEscucha(false);
    reconocimiento = null;
    guardarBorrador(campo.value);
    // El texto queda en el campo hasta que se presione Enviar.
    if (campo.value.trim()) estado.textContent = 'Revisa tu pendiente y presiona Enviar. Puedes volver a grabar para agregar más.';
  };

  try {
    reconocimiento.start();
  } catch {
    mostrarEscucha(false);
  }
}

function detenerDictado() {
  reconocimiento?.stop();
}

if (Reconocimiento) {
  botonDictar.addEventListener('click', () => (escuchando ? detenerDictado() : iniciarDictado()));
} else {
  botonDictar.hidden = true;
  estado.textContent = 'Este navegador no permite dictar. Abre la página en Chrome, Edge o Safari.';
}

/* ---------- Eliminar el pendiente dictado (antes de enviarlo) ---------- */

const botonBorrar = document.querySelector('#btn-borrar');

function actualizarBorrar() {
  botonBorrar.disabled = !campo.value.trim();
}

botonBorrar.addEventListener('click', () => {
  // Deja de escuchar sin que un resultado tardío vuelva a escribir lo borrado.
  if (reconocimiento) reconocimiento.onresult = null;
  detenerDictado();
  limpiarCampo();
  estado.textContent = 'Aprieta el botón y cuenta tu pendiente.';
  aviso.textContent = 'Pendiente eliminado. Puedes volver a dictarlo.';
  setTimeout(() => (aviso.textContent = ''), 3000);
});

/* ---------- Temática: se muestra antes de enviar, y solo si no es la correcta se elige a mano ---------- */

const temaPrevio = document.querySelector('#tema-previo');
const temaPrevioNombre = document.querySelector('#tema-previo-nombre');
const tiempoPrevio = document.querySelector('#tiempo-previo');
// La temática ya no se elige a mano: siempre es la que se detecta en el texto. Se olvida la que hubiera
// quedado elegida de antes.
try {
  localStorage.removeItem('diseno-abierto:borrador-tema');
} catch {
  // Sin almacenamiento.
}

/** Temática del pendiente que se está dictando (la detectada en el texto). */
const temasDelCampo = (texto) => tematicasDe(texto).map(temaPorId);

// El texto toma el color de su temática (el mismo con que se tejerá) y se muestra en cuál quedará.
function colorearSegunTema() {
  const texto = campo.value.trim();
  if (!texto) {
    campo.style.color = '';
    campo.style.caretColor = '';
    temaPrevio.hidden = true;
    return;
  }
  const temas = temasDelCampo(texto);
  campo.style.color = temas[0].color;
  campo.style.caretColor = temas[0].color;
  // La temática con su color.
  temaPrevioNombre.replaceChildren(temas.length === 1 ? 'la temática ' : 'las temáticas ');
  temas.forEach((tema, i) => {
    if (i) temaPrevioNombre.append(' y ');
    const nombre = document.createElement('span');
    nombre.textContent = tema.nombre;
    nombre.style.color = tema.color;
    temaPrevioNombre.append(nombre);
  });
  // Cuánto lleva pospuesto (cuántas pelotitas); si no se dice, el registro no se puede incluir.
  const dias = diasPospuesto(texto);
  tiempoPrevio.textContent = dias == null
    ? 'Falta el tiempo pospuesto: sin él no se puede incluir el registro. Cuéntalo (por ejemplo, "hace dos meses").'
    : `Lo has pospuesto ${tiempoEnPalabras(dias)}.`;
  temaPrevio.hidden = false;
}

// Si había un borrador sin enviar (por ejemplo, se recargó la página), vuelve al campo.
campo.value = leerBorrador();
actualizarBorrar();
colorearSegunTema();

if (Reconocimiento) estado.textContent = campo.value ? 'Tu pendiente sigue aquí: revísalo y presiona Enviar.' : 'Aprieta el botón y cuenta tu pendiente.';

/* ---------- Pestaña: el modo registro se puede ocultar ---------- */

const escenario = document.querySelector('.escenario');
const pestana = document.querySelector('#pestana-registro');
const contenidoRegistro = document.querySelector('#contenido-registro');
const botonOcultar = document.querySelector('#btn-ocultar-registro');
const CLAVE_OCULTO = 'diseno-abierto:registro-oculto';

function mostrarRegistro(visible) {
  escenario.classList.toggle('registro-oculto', !visible);
  contenidoRegistro.hidden = !visible;
  pestana.hidden = visible;
  pestana.setAttribute('aria-expanded', String(visible));
  botonOcultar.setAttribute('aria-expanded', String(visible));
  if (!visible) detenerDictado();
}

botonOcultar.addEventListener('click', () => mostrarRegistro(false));
pestana.addEventListener('click', () => mostrarRegistro(true));

// Siempre parte con el modo registro abierto (se olvida si la última vez se dejó oculto).
try {
  localStorage.removeItem(CLAVE_OCULTO);
} catch {
  // Sin almacenamiento disponible.
}

/* ---------- Lienzo: la página se ve igual en cualquier pantalla ---------- */

// Tamaño del lienzo en que está diseñada la página (el mismo de .lienzo en css/styles.css).
const LIENZO = { ancho: 1600, alto: 900 };
const lienzo = document.querySelector('#lienzo');

/**
 * Escala el lienzo completo para que quepa en la ventana, sin deformarlo y sin scroll, y lo centra: si la
 * ventana es más alargada o más alta que el lienzo, el espacio que sobra queda como fondo.
 */
function ajustarLienzo() {
  const escala = Math.min(window.innerWidth / LIENZO.ancho, window.innerHeight / LIENZO.alto);
  const x = (window.innerWidth - LIENZO.ancho * escala) / 2;
  const y = (window.innerHeight - LIENZO.alto * escala) / 2;
  lienzo.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${escala.toFixed(4)})`;
}

ajustarLienzo();
window.addEventListener('resize', ajustarLienzo);

document.querySelector('#btn-ver-abalorios').addEventListener('click', verGuirnaldas);

// Al cargar, al llegar un registro, al borrar o subir registros: se revisa si quedan abalorios.
alCambiarPendientes(() => mostrarCierre());
