/**
 * Los abalorios que hay de verdad en la instalación, para partir desde ahí. Cuando un navegador abre la web y
 * su versión de datos no es VERSION_BASE, borra todo su historial y lo reemplaza por esta lista.
 * Al cambiar esta lista, cada navegador la vuelve a cargar solo (borrando lo que tenía). Para forzar que se
 * recargue sin cambiar la lista, cambia VERSION_BASE (por ejemplo, a la fecha de hoy).
 *
 * Una línea por registro, de abajo hacia arriba del palo (el primero es el que está más abajo), con el
 * mismo formato del respaldo: temática | cuánto tiempo | palabras clave (opcional). Por ejemplo:
 *   Vínculos | 3 meses | llamar, mamá
 *   Salud | 2 semanas
 * Se ensartan en el orden de la lista, no según la hora: cada uno queda un minuto después del anterior.
 * Una línea "> palo nuevo" hace que el registro siguiente empiece en un palo vacío (lo que le falta al anterior queda vacío).
 */
export const VERSION_BASE = '2026-12-11';

export const REGISTROS_BASE = `
# Las palabras clave son inventadas, de ejemplo.

# Año 1
Salud | 9 semanas | dentista, muela, hora, pedir
Trabajo | 2 semanas | boleta, honorarios, emitir
Estudios | 4 semanas | tesis, capítulo, escribir, profe
Trabajo | 9 semanas | curriculum, actualizar, postular, pega
Vínculos | 17 semanas | llamar, abuela, visitar, perdón
Pasatiempos | 11 semanas | guitarra, clases, retomar, tocar

# Año 2
Pasatiempos | 40 semanas | novela, terminar, leer, libro
Salud | 4 semanas | exámenes, sangre, hacerme
# Un solo registro de 13 amarillos, sin tope entre medio: 8 completan el palo del año 2 y 5 empiezan el del año 3.
Estudios | 13 semanas | inglés, curso, inscribirme

# Año 3
Vínculos | 17 semanas | amiga, escribirle, reencontrarnos
Estudios | 4 semanas | informe, taller, entregar
Trabajo | 1 semana | correo, jefe, responder
Vínculos | 9 semanas | hermano, conversar, disculpas
Estudios | 3 semanas | lecturas, ramo, ponerme
Salud | 2 semanas | kine, rodilla, volver
Pasatiempos | 9 semanas | cerámica, taller, inscribirme
Salud | 1 semana | remedio, comprar, farmacia

# Año 4: empieza en un palo nuevo con sus 17 amarillos (el del año 3 queda con 51).
> palo nuevo
Estudios | 17 semanas | práctica, informe, terminar
Salud | 26 semanas | gimnasio, ejercicio, empezar
Pasatiempos | 5 semanas | dibujar, cuaderno, retomar
Trabajo | 3 semanas | contrato, firmar, revisar
Vínculos | 1 semana | mamá, llamar, cumpleaños
`;
