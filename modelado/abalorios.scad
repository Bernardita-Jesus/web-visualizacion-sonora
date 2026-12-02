// Abalorios: las piezas físicas de la instalación, para imprimir en 3D (o de guía para tornear en madera).
//
//   - abalorio: una pelotita con su agujero; cada una es una semana pospuesta.
//   - tope: el cilindro blanco medio plano que cierra cada registro.
//   - base: una placa rectangular para atornillar, con un cuello donde encaja el palo.
//   - modulo_palo: un tramo del palo; varios iguales, encajados uno sobre otro, forman el palo de un año.
//   - montaje: vista previa de la base, el palo armado con sus módulos, un año de pelotitas y algunos topes.
//
// Uso: abrir en OpenSCAD, elegir la pieza en el Customizer (o cambiar `pieza` abajo), F6 y exportar a STL.
// Medidas en milímetros.

/* [Pieza] */
pieza = "montaje"; // [abalorio, tope, base, modulo_palo, lote_modulos, montaje, lote_abalorios, lote_topes]

/* [Abalorio] */
diametro_abalorio = 20;   // diámetro exterior
alto_abalorio = 10;        // achatado arriba y abajo: queda de 10 mm de alto
diametro_agujero = 9;   // perforación por donde pasa el palo

/* [Tope] */
diametro_tope = 30;       // más ancho que el abalorio, para que se note
alto_tope = 4;            // medio plano
chaflan_tope = 0.8;       // borde redondeado

/* [Palo] */
diametro_varilla = 8;   // el palo, con holgura dentro de la perforación de 9 mm
abalorios_por_palo = 52;  // un año
largo_base = 90;          // placa rectangular, para atornillarla a la mesa o al muro
ancho_base = 56;
grosor_placa = 6;
diametro_cuello = 26;     // el cilindro del centro que sujeta la varilla
alto_base = 26;           // alto total: placa + cuello (ahí se apoya el primer abalorio)
profundidad_hueco = 20;   // cuánto entra la varilla en la base (más hondo = más firme)
diametro_tornillo = 4.5;  // agujeros para tornillos de 4 mm
diametro_cabeza = 9;      // avellanado para la cabeza del tornillo (queda al ras)
radio_esquinas = 5;
alto_diagonal = 14;       // cuánto sube por el cuello la diagonal entre el cuello y la placa
borde_diagonal = 3;       // a cuánto del borde de la placa termina la diagonal (casi llega)

/* [Módulos del palo] */
modulos = 6;              // cuántos tramos iguales forman el palo
topes_por_anio = 15;      // espacio previsto para los topes de un año (uno por registro)
// La espiga de arriba de cada módulo (y su hueco abajo) es rectangular y está corrida hacia el lado contrario
// al corte: así entra de una sola forma, no se gira, y todas las ranuras quedan en línea.
espiga_largo_x = 4;       // a lo largo del corte
espiga_ancho_y = 3.4;     // de lado a lado
espiga_corrida = -0.5;    // cuánto se corre el rectángulo hacia el lado sin corte
largo_espiga = 8;
holgura_espiga = 0.3;     // para que la espiga entre justa en el hueco del módulo de arriba
ancho_corte = 1.5;        // el corte a lo largo: visto desde arriba, va del centro hasta el borde
planado = 0.8;            // cuánto se aplana el lado del corte, para apoyar el módulo al imprimirlo acostado

// El palo tiene que alcanzar para un año de pelotitas, sus topes y lo que entra en la base (más un margen);
// se reparte en módulos iguales.
largo_palo = abalorios_por_palo * alto_abalorio + topes_por_anio * alto_tope + profundidad_hueco + 10;
alto_modulo = ceil(largo_palo / modulos);

/* [Lote para imprimir] */
cantidad = 20;            // cuántas piezas en la cama
separacion = 3;           // aire entre piezas

$fn = 64;

// ---------- Piezas ----------

module abalorio() {
    alto = alto_abalorio;
    difference() {
        // Una esfera de 20 mm achatada arriba y abajo: caras planas (para apoyarse al ensartarse) y el
        // costado redondeado, como un abalorio de madera.
        intersection() {
            sphere(d = diametro_abalorio);
            cylinder(d = diametro_abalorio, h = alto, center = true);
        }
        cylinder(d = diametro_agujero, h = diametro_abalorio * 2, center = true);
        // Un chaflán en la entrada del agujero, para que la varilla entre fácil.
        for (s = [-1, 1])
            translate([0, 0, s * alto / 2])
                cylinder(d1 = s > 0 ? diametro_agujero : diametro_agujero + 1.6,
                         d2 = s > 0 ? diametro_agujero + 1.6 : diametro_agujero,
                         h = 0.8 * 2, center = true);
    }
}

module tope() {
    difference() {
        hull() {
            translate([0, 0, chaflan_tope])
                cylinder(d = diametro_tope, h = alto_tope - 2 * chaflan_tope);
            cylinder(d = diametro_tope - 2 * chaflan_tope, h = alto_tope);
        }
        translate([0, 0, -1]) cylinder(d = diametro_agujero, h = alto_tope + 2);
    }
}

module base() {
    margen = diametro_cabeza / 2 + 3; // de los tornillos al borde
    difference() {
        union() {
            // La placa rectangular, con las esquinas redondeadas.
            linear_extrude(grosor_placa)
                offset(r = radio_esquinas) offset(delta = -radio_esquinas)
                    square([largo_base, ancho_base], center = true);
            // El cuello al centro y, donde se une a la placa, un refuerzo en diagonal solo a lo largo: de frente
            // (mirando el lado largo de la placa) se ve en diagonal; de los lados, recto (del ancho del cuello).
            cylinder(d = diametro_cuello, h = alto_base);
            hull() {
                translate([0, 0, grosor_placa + 0.005])
                    cube([largo_base - 2 * borde_diagonal, diametro_cuello, 0.01], center = true);
                translate([0, 0, grosor_placa + alto_diagonal]) cylinder(d = diametro_cuello, h = 0.01);
            }
        }
        // El hueco del palo, con la misma forma del módulo (redondo con su lado plano): el primer módulo entra
        // de una sola forma y su ranura queda alineada con la de la base.
        // Todo girado 90°: la ranura mira hacia atrás (hacia el lado largo de atrás de la placa).
        rotate([0, 0, 90]) translate([0, 0, alto_base - profundidad_hueco])
            linear_extrude(profundidad_hueco + 1)
                intersection() {
                    circle(d = diametro_varilla + 0.2);
                    translate([-diametro_varilla, -diametro_varilla])
                        square([diametro_varilla * 1.5 - planado + 0.1, diametro_varilla * 2]);
                }
        // La ranura sigue por el cuello: del centro hacia atrás, desde arriba hasta la placa.
        rotate([0, 0, 90]) translate([0, -ancho_corte / 2, grosor_placa])
            cube([ancho_base, ancho_corte, alto_base]);
        // Cuatro tornillos en las esquinas, avellanados para que la cabeza quede al ras.
        for (x = [-1, 1], y = [-1, 1])
            translate([x * (largo_base / 2 - margen), y * (ancho_base / 2 - margen), 0]) {
                translate([0, 0, -1]) cylinder(d = diametro_tornillo, h = grosor_placa + 2);
                translate([0, 0, grosor_placa - (diametro_cabeza - diametro_tornillo) / 2])
                    cylinder(d1 = diametro_tornillo, d2 = diametro_cabeza, h = (diametro_cabeza - diametro_tornillo) / 2 + 0.01);
            }
    }
}

// Un tramo del palo: abajo, un hueco; arriba, una espiga que entra en el hueco del módulo de encima. El
// primero entra en el cuello de la base como si fuera una varilla. Los bordes van biselados para que los
// abalorios pasen sin trabarse por las uniones.
module modulo_palo() {
    difference() {
        union() {
            hull() {
                translate([0, 0, 0.6]) cylinder(d = diametro_varilla, h = alto_modulo - 1.2);
                cylinder(d = diametro_varilla - 1.2, h = alto_modulo);
            }
            // La espiga, con la punta un poco biselada para que entre fácil.
            translate([espiga_corrida, 0, alto_modulo - 0.01]) {
                linear_extrude(largo_espiga - 0.6) square([espiga_largo_x, espiga_ancho_y], center = true);
                translate([0, 0, largo_espiga - 0.6 - 0.01])
                    linear_extrude(0.6, scale = [(espiga_largo_x - 1) / espiga_largo_x, (espiga_ancho_y - 1) / espiga_ancho_y])
                        square([espiga_largo_x, espiga_ancho_y], center = true);
            }
        }
        // Su contraparte abajo: el mismo rectángulo, con holgura.
        translate([espiga_corrida, 0, -0.01])
            linear_extrude(largo_espiga + 1)
                square([espiga_largo_x + holgura_espiga, espiga_ancho_y + holgura_espiga], center = true);
        // El corte: de arriba hasta abajo (también la espiga); visto desde arriba, una ranura que parte en el
        // centro y sale hasta el borde.
        translate([0, -ancho_corte / 2, -1])
            cube([diametro_varilla, ancho_corte, alto_modulo + largo_espiga + 2]);
        // El lado del corte, un poco plano: ahí se apoya el módulo en la cama de impresión.
        translate([diametro_varilla / 2 - planado, -diametro_varilla, -1])
            cube([diametro_varilla, 2 * diametro_varilla, alto_modulo + largo_espiga + 2]);
    }
}

// El módulo acostado sobre su lado plano, listo para imprimir.
module modulo_acostado() {
    translate([0, 0, diametro_varilla / 2 - planado]) rotate([0, 90, 0]) modulo_palo();
}

// ---------- Vista previa: un palo con un año ----------

// Registros de ejemplo: cuántas pelotitas tiene cada uno (después de cada uno va un tope).
registros = [4, 9, 2, 13, 1, 8, 6, 9];
colores = ["#e07b39", "#3f8f6b", "#2f6db0", "#c94f6d", "#8a6fc2", "#d8a531", "#4fb3b0", "#7a8c3a"];


// Cuánto suben las pelotitas y los topes antes del registro i.
function altura_hasta(i) = i == 0 ? 0 : altura_hasta(i - 1) + registros[i - 1] * alto_abalorio + alto_tope;

module montaje() {
    color("#b98f63") base();
    // El palo: los módulos, uno sobre otro (con tonos alternados, para ver dónde se juntan).
    for (m = [0 : modulos - 1])
        color(m % 2 ? "#c9a27a" : "#b98f63")
            translate([0, 0, alto_base - profundidad_hueco + m * alto_modulo]) modulo_palo();
    for (i = [0 : len(registros) - 1]) {
        z0 = alto_base + altura_hasta(i);
        for (j = [0 : registros[i] - 1])
            color(colores[i % len(colores)])
                translate([0, 0, z0 + (j + 0.5) * alto_abalorio]) abalorio();
        color("white")
            translate([0, 0, z0 + registros[i] * alto_abalorio]) tope();
    }
}

// ---------- Lotes: varias piezas en la cama de impresión ----------

module lote(paso) {
    columnas = ceil(sqrt(cantidad));
    for (k = [0 : cantidad - 1])
        translate([(k % columnas) * paso, floor(k / columnas) * paso, 0]) children();
}

// ---------- Qué se dibuja ----------

if (pieza == "abalorio") translate([0, 0, alto_abalorio / 2]) abalorio();
else if (pieza == "tope") tope();
else if (pieza == "base") base();
else if (pieza == "modulo_palo") modulo_acostado();
else if (pieza == "lote_modulos")
    for (m = [0 : modulos - 1]) translate([0, m * (diametro_varilla + 6), 0]) modulo_acostado();
else if (pieza == "lote_abalorios") lote(diametro_abalorio + separacion) translate([0, 0, alto_abalorio / 2]) abalorio();
else if (pieza == "lote_topes") lote(diametro_tope + separacion) tope();
else montaje();
