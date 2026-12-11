# web-visualizacion-sonora

**Taller de Visualización Interactiva** — Braulio, Bernardita y Benjamín.

Maqueta para el Diseño Abierto: las respuestas a *¿Qué tienes pendiente y hace cuánto lo pospones?* se tejen en un **telar**.
Cada pendiente es un tramo de **hilo**, siempre del mismo grosor, del color de su temática (estudios, trabajo,
vínculos (amigos, pareja y familia), salud o pasatiempos, detectada por palabras clave). **Su largo es cuánto tiempo lleva
pospuesto**: el hilo va en puntadas y **cada puntada es un día**, así que lo pospuesto unas semanas es un trazo
corto y **cada línea horizontal es un año** (365 puntadas). Las puntadas se distinguen con
zoom o en pantalla completa; a la vista normal se ven como la textura del hilo. Los pendientes van uno
tras otro, en el orden en que se registraron, en un solo tejido continuo que ondula entre una urdimbre de hilos
verticales; cuando el hilo llega al borde da la vuelta, así que **el telar se alarga con todo lo que la comunidad ha
pospuesto**. No hay texto ni horas: solo hilo. El telar se teje lento, de a un pendiente, y al
completarse sus hilos salen del cuadrado y forman un ovillo por temática (ver *Del telar a los ovillos*).
Todos los relatos son anónimos: no se guarda quién habla, ni su voz, ni lo que dice. Del texto dictado solo
se saca su temática, cuánto tiempo lleva pospuesto y sus **palabras clave** (ver más abajo), y el texto se
descarta.
Sin dependencias ni paso de compilación: HTML, CSS, JavaScript (módulos ES) y SVG.

## Ejecutar en local

Los módulos ES y el micrófono necesitan servirse por HTTP (no funcionan abriendo el archivo con `file://`):

```sh
python3 -m http.server 8000
```

Luego abre <http://localhost:8000>.

## Estructura

```
index.html          Página y contenedor del plano (SVG)
css/styles.css      Estilos y animaciones
js/app.js           Registro: formulario y dictado por voz
js/main.js          Visualización: el telar y la simbología de temáticas
js/ovillos.js       Los ovillos: al completarse el telar, sus hilos salen y se enrollan por temática
js/ejemplos.js      Pendientes de ejemplo (se ven con el botón Simular registros) y molde del telar
js/respuestas.js    Guarda y lee las respuestas del registro (localStorage)
js/inventario.js    Abalorios que hay por color: cuando se acaban, se detienen los registros
js/audio.js         AudioEngine (micrófono / análisis); aún no se usa, queda para conectar audio real
assets/             Imágenes, audios de ejemplo, fuentes
```

## Uso

La página es una sola pantalla dividida en dos mitades:

- **Izquierda, registro:** la pregunta *¿Qué tienes pendiente y hace cuánto lo pospones?* (con una bajada breve),
  el aviso de que los relatos son anónimos y el dictado por voz (se graba apretando el botón).
  El pendiente solo se agrega con voz: el campo no se puede escribir.
  Lo dictado se va sumando y se guarda como borrador: no se pierde hasta presionar Enviar o Eliminar pendiente.
  Antes de enviar se muestra en qué temática se registrará y cuánto tiempo dice que lo ha pospuesto (si no lo
  dice, se le sugiere contarlo). La temática se detecta sola: no se elige a mano (basta con Enviar).
  El modo registro siempre parte abierto. Lo dictado queda en el campo hasta presionar Enviar, o se borra con Eliminar pendiente.
  El dictado usa la Web Speech API (Chrome, Edge, Safari) y necesita internet.
  Se dicta en español de Chile (`es-CL`). Al guardar se quitan las muletillas ("eh", "o sea", "cachai", "po"…),
  y la temática reconoce palabras del habla chilena (pega, pituto, pololo, tata, guagua, carrete, la u, solemne…).
  El registro se puede **ocultar** (botón Ocultar): queda como una pestaña angosta a la izquierda y la
  visualización ocupa toda la pantalla; al hacer clic en la pestaña se vuelve a abrir.
- **Botón Simular registros** (arriba, en la barra): muestra testimonios de ejemplo, cada uno con cuánto tiempo
  lleva pospuesto. Apagado, el telar muestra solo los registros reales.
  El botón **Borrar registros reales** (con confirmación) limpia los registros guardados en el navegador.
- **Derecha, telar de testimonios:** bajo el título, la simbología (a la izquierda) y el telar (a la derecha);
  se ven completos, sin tener que bajar. Al hacer clic en una temática de la
  simbología se destacan sus pendientes; al hacer clic en el telar se ve en pantalla completa.

Las respuestas se guardan en el navegador: solo aparecen en la visualización abierta en el mismo equipo.

### Respaldar y subir los registros

En la esquina inferior derecha hay un botoncito (una flecha) que abre el menú **Registros**. Los registros
son **acumulativos**: cada pendiente dictado y cada respaldo que se sube se suman a los que ya había, y el
respaldo que se descarga trae siempre todo lo acumulado.

- **Descargar respaldo:** descarga un **documento de texto** (`registros-pendientes-AAAA-MM-DD.txt`) con un
  registro por línea: `fecha y hora | temática | tiempo pospuesto | palabras clave`, por ejemplo
  `2026-11-05 18:57:32 | Vínculos | 3 semanas | llamar, mamá`. La fecha va con segundos para que, al
  subirlo, los registros (y sus abalorios) queden exactamente en el mismo orden; una línea sin fecha se
  agrega al final.
  No trae lo que dijo cada persona, porque eso no se guarda. Las líneas que empiezan con `#` son explicaciones.
- **Subir respaldo:** sube ese documento (o uno escrito a mano, con una línea por registro, como
  `Vínculos | 3 meses`, o un pendiente dicho con sus palabras, del que se saca la temática y el tiempo).
  Sus registros **se suman** a los del navegador; los que ya estaban (misma fecha, temática y tiempo) no se
  repiten, así que se puede subir el mismo respaldo varias veces o en otro computador sin duplicar nada.
  También acepta una planilla CSV con una columna `texto`.
- **Datos de partida:** `js/registros-base.js` tiene los abalorios que ya están en el palo, en orden. Cada
  navegador que abre la web con una `VERSION_BASE` distinta a la que tenía borra su historial y lo reemplaza
  por esa lista, ensartada en el orden escrito (no según la hora). Para volver a reemplazar los datos en todos
  los navegadores, se cambia `VERSION_BASE`.

Los registros guardados antes con su texto se convierten solos al abrir la página: se les saca la temática,
el tiempo y las palabras clave, y el texto se borra. Los registros que se guardaron sin texto, antes de que
existieran las palabras clave, quedan sin ellas.
- **Borrar registros:** borra los registros de este navegador (pide confirmación). Conviene descargar
  el respaldo antes.

Para ajustar la visualización (`js/main.js`):

- Cuántos días caben en una línea (`diasPorLinea`: 365, una línea es un año; cada puntada es un día), cuánto de ella se ve (`puntada`), márgenes, grosor
  del hilo, separación entre líneas y ondulación: constante `TELAR`.
- Velocidad con que se cose cada pendiente al recorrer el tejido: constante `TEJIDO`.
- Cómo se lee el tiempo pospuesto en el texto: `diasPospuesto` en `js/respuestas.js` (ver más abajo).
- Temáticas, colores y palabras clave: `TEMATICAS` en `js/respuestas.js`.
- Textos de ejemplo: `js/ejemplos.js`.

## Palabras clave

De cada registro se guardan sus palabras clave, para usarlas en la visualización final: las que dicen de qué
se trata el pendiente. Por ejemplo, *"Hace dos meses que tengo pendiente hacerme los exámenes de sangre"*
queda como `exámenes, sangre`, y *"eh, o sea, llevo un año sin llamar a mi mamá"* como `llamar, mamá`.

- Se quitan las muletillas, las palabras de relleno (artículos, pronombres, "tengo", "quiero", "debería"…),
  cómo se dice que se pospone ("pendiente", "pospongo"…) y el tiempo ("hace", "dos", "meses", "marzo"…), que
  ya se guarda aparte. La lista está en `VACIAS` (`js/respuestas.js`).
- Para que siga siendo anónimo, se quitan los **nombres propios**: las palabras con mayúscula en medio de una
  frase ("con Javiera"). Un nombre al comienzo de una frase no se puede distinguir y sí se guardaría.
- Se guardan en minúscula, con tildes, sin repetirse dentro del registro y en el orden en que se dijeron.
- `palabrasClave()` (`js/respuestas.js`) devuelve todas las de los registros guardados, cuántas veces se
  dijo cada una, en total y por temática, de la más dicha a la menos. Vienen también en el respaldo.

## Abalorios disponibles

En la instalación hay una cantidad fija de abalorios de cada color. La web lleva la cuenta de los que ya se
registraron digitalmente: cada registro gasta una pelotita por semana pospuesta (de 1 a 52) del color de su
temática, más un tope negro.

| Color | Temática | Abalorios |
|---|---|---|
| Naranja | Vínculos | 100 (por confirmar) |
| Amarillo | Estudios | 100 (por confirmar) |
| Azul oscuro | Trabajo | 110 |
| Celeste | Salud | 122 |
| Verde | Pasatiempos | 100 |
| Negro (topes) | uno por registro | 100 (por confirmar) |

**Cuando se acaban, se detienen los registros.** Si un pendiente pide más abalorios de su color de los que
quedan, ese pendiente no se registra y la web deja de recibir registros al instante, para todos los colores:
el botón de dictar y el de enviar quedan desactivados y aparece *"Se acabaron los abalorios de color naranja.
Los registros están cerrados."* Lo mismo pasa si un color o los topes llegan a cero. Para volver a abrir los
registros (por ejemplo, después de reponer abalorios o de las pruebas antes del evento) se borran los
registros desde el menú de respaldo.

Las cantidades se cambian en `INVENTARIO` y `TOPES` (`js/inventario.js`). Un color en `null` no tiene límite.

## Recortar la tela (por ahora, sin telar)

Por ahora **el telar queda escondido** (`MOSTRAR_TELAR = false` en `js/main.js`) y la página tiene dos
instancias:

1. **El testimonio:** el modo registro, a todo el ancho. La página siempre parte sin simulación. Si el testimonio no
   dice hace cuánto se pospone, no se incluye: aparece *"No se puede incluir el registro porque falta el tiempo
   pospuesto"* y lo dictado se queda en el campo para completarlo.
2. **Las instrucciones de recorte** (`js/recorte.js`): al enviar un testimonio aparece a pantalla completa
   un título, por ejemplo *"Tu pendiente de 3 meses fue clasificado como Vínculos, que corresponde al color
   naranja"*, y debajo la pantalla se divide en dos mitades. A la izquierda, tres pasos (1. toma el ovillo de
   lana de ese color; 2. apóyalo en la grilla; 3. recorre con la lana hasta tu fecha y luego córtalo) y un
   dibujo: sobre una mesa, una mano apoya la lana en la grilla y la otra la corta con una tijera; sobre la
   grilla, un papel marca las semanas ("1 semana", "2 semanas"…) y, con la línea de corte, dónde cortar. A la
   derecha, el paso 4 (*"Agrégalo al telar en la fila 10"*, desde qué cuadrado) y el telar. **Un cuadrado es
   una semana** (mínimo 1: aunque digan unos días, se marca una semana; máximo 120). Al mostrarse, el
   rectángulo de arriba sube; al cerrar, vuelve. Se cierra con "Lana cortada y agregada al telar" (o sola, a
   los 4 minutos).

**Simular interacción** (`js/simulacion.js`): arriba a la derecha de las instrucciones, el botón *Simular
interacción* achica las instrucciones (se ven completas, arriba) y abajo muestra, sin textos, la mesa de corte
(una **tabla de corte verde**, cuadriculada y con regla, bajo los ovillos, el papel con la grilla y la tijera)
y el telar:

- **Los ovillos de colores:** a la izquierda de la mesa, un ovillo por temática, con el nombre de la temática
  abajo. Se toma el de tu temática (arrastrándolo a la mesa, o solo tocándolo) y queda al lado del 0, desde
  donde sale la lana. Se vale tomar otro: la lana sale de ese color (y se puede cambiar mientras no se corte).
  En el telar, el lugar punteado siempre muestra el color correcto.
- **La grilla en zigzag:** de 0 a 1 año, en cuatro filas unidas por curvas (la primera de izquierda a
  derecha, la segunda de vuelta, y así). Las 52 semanas se reparten parejo por todo el camino, **también por
  las curvas**: cada casilla es una semana, con su número, y **cada mes tiene su tono**. Arriba (o por fuera
  de las curvas) dice dónde se cumple cada mes ("1 mes", "2 meses"… "1 año"). Si el pendiente es más largo, al
  llegar al año la lana **da la vuelta** y recorre la grilla de regreso (y otra vez, hasta 3 años), cada
  pasada por su propio carril. Está marcada *tu fecha*.
- **Arrastrar y cortar:** se toma la punta de la lana en el 0 y se arrastra por la grilla (con el mouse o el
  dedo), hacia adelante o hacia atrás: **se vale equivocarse**. Para cortar, se arrastra la **tijera** hasta
  la lana (con margen, no hay que atinarle exacto): la tijera se **cierra** y recién ahí corta, y vuelve a su
  lugar. Cortar un poquito antes o después de la marca (hasta semana y media) vale como cortar justo en tu
  fecha; más lejos, corta donde se soltó.
- **El telar con velcros:** al lado de la mesa, un tablero de tela con las **últimas 10 filas** de velcro
  (numeradas, hasta una sobrante bajo la lana nueva), de 26 semanas cada una, marcadas semana a semana. La lana va en zigzag, dando la vuelta por fuera del borde, con todas las tiras que ya
  están una tras otra (cada una empieza con un nudo) y, punteado y latiendo, dónde va la nueva. Se toma la lana cortada y se
  lleva al telar: se pega en su lugar con el largo que se cortó (si se cortó de menos, se ve lo que faltó).

*Volver a empezar* reinicia y *Cerrar la simulación* vuelve a las instrucciones.

**Ovillos a la derecha** (`js/panel-ovillos.js`): el registro ocupa la pantalla y, a la derecha, se ven
los ovillos en tres columnas de dos, uno por temática, con todos los testimonios acumulados. Cada testimonio es un tramo del hilo tan largo como el tiempo
pospuesto (una puntada por día), así que el ovillo más grande es donde más tiempo se ha postergado; bajo
cada uno va su temática, cuántas veces se repite y cuánto suma. Al cerrar las instrucciones de recorte, el hilo del
testimonio recién dado se enrolla en su ovillo.

**Telar:** en la mitad derecha de las instrucciones se ve el telar de la instalación (filas de 26 cuadrados,
es decir, medio año por fila; `anchoTelar` en `js/recorte.js`), solo con las filas cercanas a la tira nueva:
dos antes y una sobrante después. Arriba van los números de los cuadrados (1 a 26). Se teje **en zigzag**:
las filas impares van de izquierda a derecha y las pares de derecha a izquierda, así que al llegar al borde
la lana da la vuelta y sigue en la fila de abajo sin cortarse (los trazos largos quedan unidos). El paso 4
dice desde qué cuadrado y hacia qué lado. Las tiras que ya están se ven tenues; la nueva, fuerte, con sus
semanas marcadas, el tiempo escrito encima y parpadeando.

**Calibrar centímetros:** cada pantalla tiene otra densidad de píxeles, así que hay que calibrarla una vez
(menú Registros, en la esquina inferior derecha → *Calibrar centímetros*): se pone una regla sobre la
pantalla y se mueve el control hasta que la barra mida 10 cm. Queda guardado en ese navegador.

## Del telar a los ovillos

La visualización es un ciclo en dos tiempos (`js/main.js` y `js/ovillos.js`):

1. **Se teje el telar.** Parte vacío y los pendientes se tejen de a uno, lento y en el orden en que se
   registraron (unas 90 puntadas, o días, por segundo: un año en unos 4 segundos). Cada línea avanza en el
   sentido del hilo: las que vuelven, de derecha a izquierda, y las vueltas del borde, de arriba abajo. Las
   tiritas se van acumulando hasta completar el telar. Un pendiente recién registrado se teje primero.
2. **El telar se corre y sus hilos forman ovillos.** Con el telar completo, la columna del título y la
   simbología se repliega hacia la izquierda y desaparece, y el telar completo se corre a la izquierda (con
   su mismo tamaño, quedando en parte fuera del borde) dejando libre la mitad derecha. Entonces cada hilo sale del cuadrado y viaja hasta el **ovillo de su
   temática**, en ese espacio, donde queda enrollado en espiral (del centro hacia afuera). Los hilos parten uno
   tras otro, en el orden en que se tejieron, y conservan su largo y sus puntadas: **mientras más grande el
   ovillo, más tiempo se ha pospuesto en esa temática**. Bajo cada ovillo aparece su temática, cuántas veces
   se repite y cuánto tiempo pospuesto suma (por ejemplo, "19 veces · 27 años"). Ya formados, quedan unos segundos a la vista.
3. **Los ovillos bordan sus palabras.** El rectángulo del telar se va del todo por la izquierda y desaparece.
   En ese espacio entra **un ovillo a la vez** (los demás se atenúan): su hilo se despliega y **borda, en
   puntadas y letra a letra, las palabras más usadas** en los testimonios de su temática, una por línea (sin conectores,
   artículos, pronombres ni verbos, y sin lo que se dice del tiempo; ver `VACIAS` y `VERBOS` en `js/ovillos.js`). Un
   hilo une el ovillo con la aguja y el ovillo se achica a medida que borda. Las palabras quedan un momento,
   se desvanecen y el ovillo se va por la izquierda, de vuelta al telar; luego entra el siguiente.
4. **Todo vuelve al telar.** Cuando se han ido todos los ovillos, el telar regresa desde la izquierda con todos
   sus hilos, la simbología vuelve y el telar completo queda unos segundos a la vista antes de volver a tejerse.

Los tiempos se ajustan en `TEJIDO` (`js/main.js`) y `TIEMPOS` (`js/ovillos.js`).

La idea viene de la bitácora (Escala 02): los *círculos que no se cierran* y los *hilos sueltos*.

## Cómo se clasifican las temáticas

La clasificación es un script propio y simple, por **palabras clave**. Está en `js/respuestas.js` y corre
en el navegador: no usa inteligencia artificial ni servicios externos, y el texto no sale del equipo.
Así, siempre da el mismo resultado para el mismo texto.

**1. El dictado.** El navegador transcribe la voz con la Web Speech API (`js/app.js`). Antes de guardar,
`limpiarDictado()` quita las muletillas ("eh", "o sea", "cachai", "po", "weón"…) y ordena espacios y comas.

**2. Las temáticas.** Cada temática de `TEMATICAS` tiene un nombre, un color y una lista de **raíces** de
palabras que la delatan. Por ejemplo:

| Temática | Algunas raíces |
| --- | --- |
| Estudios | `estudi`, `tesis`, `ramo`, `prueb`, `solemne`, `certamen`, `entrega`, `profe`, `beca` |
| Trabajo | `trabaj`, `pega`, `jef`, `pituto`, `sueldo`, `cliente`, `renunci`, `postul` |
| Vínculos | `mama`, `herman`, `abuel`, `amig`, `polol`, `pareja`, `carrete`, `perdon`, `convers`, `llamar`, `ex` |
| Salud | `medic`, `dentist`, `gimnasio`, `deporte`, `dormir`, `terapia`, `psicolog`, `nadar` |
| Pasatiempos | `hobby`, `dibuj`, `pintar`, `leer`, `novela`, `musica`, `guitarra`, `cocin`, `ceramica`, `tejer` |

Una raíz reconoce todas las palabras que empiezan con ella: `estudi` reconoce *estudiar*, *estudios*
y *estudiando*. Las raíces de dos letras o menos (como `ex` o `u`, de "la u") cuentan solo como palabra
completa, para que *examen* no se confunda con *ex*.

**3. El conteo** (`tematicasDe(texto)`):

1. El texto se pasa a minúsculas, se le quitan las tildes ("tésis" → "tesis") y se separa en palabras.
2. Para cada temática se cuenta cuántas palabras del texto calzan con alguna de sus raíces.
3. Las temáticas se ordenan por puntaje. Si hay empate, gana la que va primero en la lista; por ejemplo, en
   "entregar la práctica", *entregar* es de Estudios y *práctica* de Trabajo, y gana Estudios.
4. Se queda con la de más puntaje: cada pendiente tiene una sola temática. Si ninguna calza, va a la **más cercana**: la temática con más palabras que empiezan con las
   mismas 4 letras que alguna de sus raíces ("biblioteca"…). Si tampoco hay ninguna, va a Pasatiempos.

Ejemplo: "tengo que estudiar para la prueba y pedirle un aumento a mi jefe". *estudiar* y *prueba* suman 2
para Estudios, y *jefe* suma 1 para Trabajo. Resultado: Estudios.

**4. Sin elección a mano.** Antes de enviar, el registro muestra la temática detectada ("Se registrará en
la temática Estudios"), pero no se puede cambiar: se guarda solo el texto y la temática se vuelve a
calcular cada vez que se teje el telar. Así, si se mejoran las raíces, los registros antiguos también
se reclasifican.

**Para mejorar la clasificación**, se agregan o quitan raíces en `TEMATICAS` (`js/respuestas.js`). Conviene
usar raíces cortas pero no ambiguas: `pega` sirve para "la pega", pero también reconoce "pegamento".

## Cómo se lee el tiempo pospuesto

`diasPospuesto(texto)` (en `js/respuestas.js`) busca en el texto cuánto tiempo lleva pospuesto y lo pasa a días:

- Un número (en cifras o en palabras) y una unidad: "dos semanas", "3 meses", "un semestre", "cinco años".
  También "un año y medio" y "medio año".
- Sin número: "hace años", "hace meses" o "hace semanas" cuentan como tres de esa unidad.
- "Desde marzo": los meses entre ese mes y hoy. "Desde chica" son 15 años y "toda la vida", 20.
- Si menciona varios tiempos, se queda con el más largo.
- Si no dice cuánto, el hilo se teje corto, como un mes (`DIAS_SIN_DATO`), y el registro sugiere contarlo antes de enviar.

El hilo tiene una puntada por cada uno de esos días, y cada línea del telar es un año (`diasPorLinea` en `js/main.js`).
