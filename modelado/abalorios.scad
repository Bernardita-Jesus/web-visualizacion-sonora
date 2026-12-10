// Abalorios: las piezas físicas de la instalación, para imprimir en 3D (o de guía para tornear en madera).
//
//   - abalorio: una pelotita con su agujero; cada una es una semana pospuesta.
//   - tope: el cilindro negro medio plano que cierra cada registro.
//   - base: una placa en cruz para atornillar, con un cuello donde encaja el palo.
//   - palo_1, palo_2, palo_3: los tramos del palo, con 20 cm para abalorios cada uno; encajados uno sobre otro
//     forman el palo de un año. El 1 entra en la base (más largo y con el encaje ajustado a ella); el 3 es el
//     final, sin espiga arriba.
//   - montaje: vista previa de la base, el palo armado con sus módulos, un año de pelotitas y algunos topes.
//
// Uso: abrir en OpenSCAD, elegir la pieza en el Customizer (o cambiar `pieza` abajo), F6 y exportar a STL.
// Medidas en milímetros.

/* [Pieza] */
pieza = "montaje"; // [abalorio, tope, base, palo_1, palo_2, palo_3, lote_modulos, montaje, lote_abalorios, lote_topes]

/* [Abalorio] */
diametro_abalorio = 20;   // diámetro exterior
alto_abalorio = 10;        // achatado arriba y abajo: queda de 10 mm de alto
diametro_agujero = 10.5; // perforación por donde pasa el palo (0,25 mm de holgura por lado)

/* [Tope] */
diametro_tope = 30;       // más ancho que el abalorio, para que se note
alto_tope = 4;            // medio plano
chaflan_tope = 0.8;       // borde redondeado

/* [Palo] */
diametro_varilla = 10;   // el palo modular, con holgura dentro de la perforación de 10,5 mm
abalorios_por_palo = 52;  // un año
largo_brazo = 65;         // placa en cruz: del centro a la punta de cada brazo (130 mm de punta a punta)
ancho_brazo = 30;         // ancho de cada brazo
grosor_placa = 6;
diametro_cuello = 26;     // el cilindro del centro que sujeta la varilla
alto_base = 26;           // alto total: placa + cuello (ahí se apoya el primer abalorio)
profundidad_hueco = 20;   // cuánto entra la varilla en la base (más hondo = más firme)
grosor_encaje = 0.15;     // por lado, cuánto más grueso es el palo 1 en lo que entra en la base (10,3 mm; ya impreso así)
holgura_base = 0.03;      // por lado, entre ese tramo del palo 1 y el hueco de la base (redondo y lado plano): justo
diametro_tornillo = 4.5;  // agujeros para tornillos de 4 mm
diametro_cabeza = 9;      // avellanado para la cabeza del tornillo (queda al ras)
radio_esquinas = 5;       // redondeo de las puntas y de los rincones de la cruz
alto_diagonal = 14;       // cuánto sube por el cuello la diagonal entre el cuello y la placa
borde_diagonal = 18;      // a cuánto de la punta de cada brazo termina la diagonal (deja lugar al tornillo)

/* [Módulos del palo] */
topes_por_anio = 15;      // espacio previsto para los topes de un año (uno por registro)
// La espiga de arriba de cada módulo (y su hueco abajo) es redonda y va al medio, en el eje del palo: así el
// peso baja derecho y los módulos no se tuercen. Por debajo tiene una quilla en diagonal que la une con el lado
// plano (el contrario al corte): con ella entra de una sola forma, no se gira (las ranuras quedan en línea), y
// al imprimir el módulo acostado la espiga queda apoyada en la cama en vez de colgar en el aire y curvarse.
diametro_espiga = 5.4;    // la parte redonda, al centro
ancho_quilla = 2.4;       // donde la quilla toca el lado plano
largo_espiga = 10;        // más larga = los módulos quedan más derechos
holgura_espiga = 0.05;    // por lado, entre la espiga y su hueco: apretado, para que los módulos no queden sueltos
chaflan_hueco = 0.5;      // la boca del hueco, abierta: la espiga entra fácil y las caras asientan planas
ancho_corte = 1.5;        // el corte a lo largo: visto desde arriba, va del centro hasta el borde
planado = 0.8;            // cuánto se aplana el lado opuesto al corte, para apoyar el módulo al imprimirlo acostado

largo_util = 200;         // lo que queda a la vista de cada módulo, donde van los abalorios
// Lo escondido se suma aparte: la espiga (entra en el módulo de arriba) va encima de esos 20 cm, y el módulo
// inicial lleva además lo que entra en la base.

// Cuántos módulos hacen falta para un año de pelotitas y sus topes.
largo_anio = abalorios_por_palo * alto_abalorio + topes_por_anio * alto_tope;
modulos = ceil(largo_anio / largo_util);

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

// El tramo del palo 1 que entra en la base: más grueso que el resto del palo.
d_encaje = diametro_varilla + 2 * grosor_encaje;

module base() {
    margen = diametro_cabeza / 2 + 4; // del tornillo a la punta del brazo
    difference() {
        union() {
            // La placa en cruz, con las puntas y los rincones redondeados.
            linear_extrude(grosor_placa)
                offset(r = -radio_esquinas) offset(delta = radio_esquinas)
                    offset(r = radio_esquinas) offset(delta = -radio_esquinas)
                        for (a = [0, 90]) rotate([0, 0, a])
                            square([2 * largo_brazo, ancho_brazo], center = true);
            // El cuello al centro y, donde se une a la placa, un refuerzo en diagonal hacia los cuatro brazos:
            // se ve en diagonal desde cualquier lado.
            cylinder(d = diametro_cuello, h = alto_base);
            for (a = [0, 90]) rotate([0, 0, a]) hull() {
                translate([0, 0, grosor_placa + 0.005])
                    cube([2 * (largo_brazo - borde_diagonal), diametro_cuello, 0.01], center = true);
                translate([0, 0, grosor_placa + alto_diagonal]) cylinder(d = diametro_cuello, h = 0.01);
            }
        }
        // El hueco del palo, con la misma forma del módulo (redondo con su lado plano): el primer módulo entra
        // de una sola forma y su ranura queda alineada con la de la base. Calza justo con el tramo grueso del
        // palo 1, también por el lado plano (si ahí queda holgura, el palo se mece).
        // Todo girado 90°: la ranura mira hacia atrás (hacia el brazo de atrás, +y).
        rotate([0, 0, 90]) translate([0, 0, alto_base - profundidad_hueco])
            linear_extrude(profundidad_hueco + 1)
                intersection() {
                    circle(d = d_encaje + 2 * holgura_base);
                    translate([-(diametro_varilla / 2 - planado) - holgura_base, -diametro_varilla])
                        square([diametro_varilla * 2, diametro_varilla * 2]);
                }
        // La ranura sigue por el cuello y el refuerzo de atrás: del centro hacia atrás, desde arriba hasta la placa.
        rotate([0, 0, 90]) translate([0, -ancho_corte / 2, grosor_placa])
            cube([largo_brazo + 1, ancho_corte, alto_base]);
        // Un tornillo en la punta de los brazos de atrás y de los lados (el de adelante, -y, va sin perforar),
        // avellanados para que la cabeza quede al ras.
        for (a = [0, 90, 180]) rotate([0, 0, a])
            translate([largo_brazo - margen, 0, 0]) {
                translate([0, 0, -1]) cylinder(d = diametro_tornillo, h = grosor_placa + 2);
                translate([0, 0, grosor_placa - (diametro_cabeza - diametro_tornillo) / 2])
                    cylinder(d1 = diametro_tornillo, d2 = diametro_cabeza, h = (diametro_cabeza - diametro_tornillo) / 2 + 0.01);
            }
    }
}

// Un tramo del palo: abajo, un hueco; arriba, una espiga que entra en el hueco del módulo de encima. El
// primero entra en el cuello de la base como si fuera una varilla. Los bordes van biselados para que los
// abalorios pasen sin trabarse por las uniones. El corte va hacia +x; el lado plano, hacia -x.
lado_plano = diametro_varilla / 2 - planado; // distancia del centro al lado plano

// El perfil de la espiga (visto desde arriba): redonda al centro, con la quilla hasta el lado plano (y un poco
// más; lo que sobra lo recorta el plano). Con `extra`, agrandado para el hueco.
module perfil_espiga(extra = 0) {
    offset(delta = extra) hull() {
        circle(d = diametro_espiga);
        translate([-lado_plano - 1, -ancho_quilla / 2]) square([1, ancho_quilla]);
    }
}

// El tramo n del palo (de 1 a `modulos`). El 1 es más largo (lo que entra en la base), con ese tramo más grueso
// para que calce justo en el hueco de la base, y sin hueco abajo. El último no lleva espiga arriba.
function alto_tramo(n) = n == 1 ? largo_util + profundidad_hueco : largo_util;

module modulo_palo(n) {
    alto_modulo = alto_tramo(n);
    inicial = n == 1;
    final = n == modulos;
    difference() {
        union() {
            hull() {
                translate([0, 0, 0.6]) cylinder(d = diametro_varilla, h = alto_modulo - 1.2);
                cylinder(d = diametro_varilla - 1.2, h = alto_modulo);
            }
            // Palo 1: lo que entra en la base, más grueso (con la punta biselada para que entre fácil). Termina
            // medio milímetro antes de la boca del hueco, así no se ve el escalón.
            if (inicial) hull() {
                translate([0, 0, 0.6]) cylinder(d = d_encaje, h = profundidad_hueco - 0.5 - 0.6);
                cylinder(d = d_encaje - 1.2, h = profundidad_hueco - 0.5);
            }
            // La espiga, con la punta biselada (menos por el lado plano, que va contra la cama).
            if (!final) translate([0, 0, alto_modulo - 0.01]) hull() {
                linear_extrude(largo_espiga - 0.8) perfil_espiga();
                linear_extrude(largo_espiga) offset(delta = -0.6) perfil_espiga();
            }
        }
        // Su contraparte abajo: el mismo perfil, con holgura y la boca abierta.
        if (!inicial) translate([0, 0, -0.01]) {
            linear_extrude(largo_espiga + 1) perfil_espiga(holgura_espiga);
            hull() {
                linear_extrude(0.01) perfil_espiga(holgura_espiga + chaflan_hueco);
                linear_extrude(chaflan_hueco) perfil_espiga(holgura_espiga);
            }
        }
        // El corte: de arriba hasta abajo; visto desde arriba, una ranura que parte en el centro y sale hasta
        // el borde.
        translate([0, -ancho_corte / 2, -1])
            cube([diametro_varilla, ancho_corte, alto_modulo + largo_espiga + 2]);
        // El lado contrario al corte, un poco plano: ahí se apoya el módulo en la cama de impresión.
        translate([-lado_plano - diametro_varilla, -diametro_varilla, -1])
            cube([diametro_varilla, 2 * diametro_varilla, alto_modulo + largo_espiga + 2]);
    }
}

// El módulo acostado sobre su lado plano, listo para imprimir (la ranura queda hacia arriba).
module modulo_acostado(n) {
    translate([0, 0, lado_plano]) rotate([0, -90, 0]) modulo_palo(n);
}

// ---------- Vista previa: un palo con un año ----------

// Registros de ejemplo: cuántas pelotitas tiene cada uno (después de cada uno va un tope).
registros = [4, 9, 2, 13, 1, 8, 6, 9];
colores = ["#1d2f7a", "#3aa6e0", "#f07c1a", "#2e9d3f", "#e0a800"]; // azul oscuro, celeste, naranja, verde y amarillo


// Cuánto suben las pelotitas y los topes antes del registro i.
function altura_hasta(i) = i == 0 ? 0 : altura_hasta(i - 1) + registros[i - 1] * alto_abalorio + alto_tope;

module montaje() {
    color("#b98f63") base();
    // El palo: los módulos, uno sobre otro (con tonos alternados, para ver dónde se juntan).
    for (m = [0 : modulos - 1])
        color(m % 2 ? "#c9a27a" : "#b98f63")
            translate([0, 0, m == 0 ? alto_base - profundidad_hueco : alto_base + m * largo_util])
                rotate([0, 0, 90]) modulo_palo(m + 1);
    for (i = [0 : len(registros) - 1]) {
        z0 = alto_base + altura_hasta(i);
        for (j = [0 : registros[i] - 1])
            color(colores[i % len(colores)])
                translate([0, 0, z0 + (j + 0.5) * alto_abalorio]) abalorio();
        color("#1d1d1f")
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
else if (pieza == "palo_1") modulo_acostado(1);
else if (pieza == "palo_2") modulo_acostado(2);
else if (pieza == "palo_3") modulo_acostado(3);
else if (pieza == "lote_modulos")
    for (m = [0 : modulos - 1]) translate([0, m * (diametro_varilla + 6), 0]) modulo_acostado(m + 1);
else if (pieza == "lote_abalorios") lote(diametro_abalorio + separacion) translate([0, 0, alto_abalorio / 2]) abalorio();
else if (pieza == "lote_topes") lote(diametro_tope + separacion) tope();
else montaje();
