// Instalación: el módulo completo a escala real, para revisar medidas y sacar renders.
//
//   - mesa: el mesón de 150 × 70 cm, con la repisa, la pantalla, las cajas de abalorios, el micrófono y el
//     mouse.
//   - palos: los palos de abalorios (abalorios.scad), con su base en cruz, sobre la mesa.
//   - bastidor: el marco de madera con las hileras de abalorios colgando.
//   - persona: una figura de 1,65 m, solo para la escala.
//
// Uso: abrir en OpenSCAD y F5 (vista previa, con colores). Para los renders, ver modelado/renders.sh.
// Medidas en milímetros. El origen está en el suelo, en la línea de atrás del montaje; -y es hacia adelante.

use <abalorios.scad>

/* [Vista] */
con_persona = true;

/* [Mesa] */
largo_mesa = 1500;
fondo_mesa = 700;
alto_mesa = 730;
grosor_cubierta = 30;
zocalo = 60;              // el zócalo de abajo, un poco hacia adentro
x_mesa = -350;            // centro de la mesa (a lo ancho del montaje)
separacion_muro = 50;     // aire entre la línea de atrás y la mesa

/* [Repisa y objetos] */
alto_repisa = 300;        // sobre la cubierta de la mesa: deja el centro de la pantalla a ~126 cm del suelo
largo_repisa = 1460;      // centrada sobre la mesa (queda 2 cm de mesa a cada lado)
fondo_repisa = 280;
grosor_repisa = 25;
grosor_lateral = 25;      // las tablas que sostienen la repisa (en vez de patas): una a cada lado y una al medio
entrada_lateral = 20;     // cuánto entran las tablas de los lados desde las puntas de la repisa
// El monitor HP (16:9), con marco grueso, cuello corto y base redonda. Medido: 50,5 × 30,5 cm con el marco.
ancho_pantalla = 505;     // ancho total, con el marco (medido)
alto_pantalla = 305;      // alto del panel, con el marco (medido)
grosor_pantalla = 50;
marco_pantalla = 12;      // marco de los lados y de arriba
marco_inferior = 26;      // la franja de abajo, más ancha (ahí va el logo)
alto_pie = 75;            // del apoyo al borde de abajo del panel (38 cm de alto total, medido)
diametro_base = 190;      // la base redonda
// Las cajas de abalorios, una al lado de otra: una por categoría y la de los topes negros.
cajas = 6;
largo_cajas = 520;        // las seis juntas
fondo_caja = 270;         // cabe en la repisa (28 cm), contra el fondo
alto_caja = 70;
pared_caja = 5;

/* [Palos de abalorios] */
palos = 4;
separacion_palos = 220;   // entre centros (la base en cruz mide 130)

/* [Bastidor] */
ancho_bastidor = 900;     // entre los ejes de los dos parantes
alto_bastidor = 1850;
lado_parante = 40;
largo_pie = 400;
hileras = 19;
alto_primera_hilera = 1700;
separacion_hileras = 60;
caida_hilera = 60;        // cuánto cuelga cada hilera en el medio
diametro_cuenta = 20;
x_bastidor = 950;         // centro del bastidor
y_bastidor = -420;        // qué tan adelante de la línea de atrás

colores = ["#1d2f7a", "#3aa6e0", "#f07c1a", "#2e9d3f", "#e0a800"]; // las cinco categorías: azul oscuro, celeste, naranja, verde y amarillo
negro_tope = "#1d1d1f";   // la sexta caja: los topes (las separaciones)
madera = "#c9a27a";
madera_oscura = "#b98f63";

// ---------- Mesa ----------

y_mesa = -separacion_muro - fondo_mesa / 2; // centro de la mesa, hacia adelante

// La mesa, cubierta con una tela grafito que cae hasta el suelo (la repisa va encima de la tela).
module mesa() {
    translate([x_mesa, y_mesa, 0]) {
        color("#3d3f43") translate([0, 0, (alto_mesa + 2) / 2]) cube([largo_mesa + 20, fondo_mesa + 20, alto_mesa + 2], center = true);
    }
}

z_cubierta = alto_mesa + 2; // sobre la tela
y_repisa = -separacion_muro - fondo_repisa / 2; // la repisa va atrás
z_repisa = z_cubierta + alto_repisa;

module repisa() {
    color(madera) translate([x_mesa, y_repisa, z_repisa - grosor_repisa / 2])
        cube([largo_repisa, fondo_repisa, grosor_repisa], center = true);
    // Tres tablas bajo la cubierta, de todo el fondo de la repisa: una a cada lado (1 cm hacia adentro de
    // las puntas) y una al medio.
    for (s = [-1, 0, 1])
        color(madera) translate([x_mesa + s * (largo_repisa / 2 - entrada_lateral - grosor_lateral / 2), y_repisa, z_cubierta])
            translate([-grosor_lateral / 2, -fondo_repisa / 2, 0]) cube([grosor_lateral, fondo_repisa, alto_repisa - grosor_repisa]);
}

module pantalla() {
    x = x_mesa - largo_repisa / 2 + 80 + ancho_pantalla / 2;
    translate([x, y_repisa, z_repisa]) {
        // La base redonda y el cuello corto, inclinado hacia atrás.
        color("#1b1b1d") cylinder(d = diametro_base, h = 12, $fn = 64);
        color("#2a2a2c") hull() {
            translate([-35, 10, 0]) cube([70, 30, 12]);
            translate([-30, 15, alto_pie + 40]) cube([60, 18, 1]);
        }
        // El panel: marco negro, la pantalla y el logo en la franja de abajo.
        translate([0, -grosor_pantalla / 2 + 15, alto_pie]) {
            color("#1d1d1f") translate([-ancho_pantalla / 2, 0, 0])
                cube([ancho_pantalla, grosor_pantalla, alto_pantalla]);
            color("#efe6d6") translate([-ancho_pantalla / 2 + marco_pantalla, -1, marco_inferior])
                cube([ancho_pantalla - 2 * marco_pantalla, 1, alto_pantalla - marco_inferior - marco_pantalla]);
            color("#b8b8bc") translate([0, -0.5, marco_inferior / 2]) rotate([90, 0, 0]) cylinder(d = 10, h = 1, $fn = 24);
        }
    }
}

module cajas_abalorios() {
    ancho = largo_cajas / cajas;
    // Hacia la derecha: la última caja queda a 8 cm de la punta de la repisa. Van contra el fondo de la repisa.
    x0 = x_mesa + largo_repisa / 2 - 80 - largo_cajas;
    y0 = -separacion_muro - fondo_caja;
    for (i = [0 : cajas - 1])
        translate([x0 + i * ancho, y0, z_repisa]) {
            // La caja abierta arriba.
            color(madera_oscura) difference() {
                cube([ancho, fondo_caja, alto_caja]);
                translate([pared_caja, pared_caja, pared_caja]) cube([ancho - 2 * pared_caja, fondo_caja - 2 * pared_caja, alto_caja]);
            }
            // Los abalorios adentro, casi hasta el borde (la última, los topes negros).
            color(i < len(colores) ? colores[i] : negro_tope)
                translate([pared_caja, pared_caja, pared_caja])
                    cube([ancho - 2 * pared_caja, fondo_caja - 2 * pared_caja, alto_caja - pared_caja - 15]);
        }
}

// El micrófono (adelante, a la izquierda) y el mouse sobre su mouse pad.
module microfono_y_mouse() {
    xm = x_mesa - largo_mesa / 2 + 120;
    translate([xm, y_mesa - 150, z_cubierta]) {
        color("#1d1d1d") translate([-30, -30, 0]) cube([60, 60, 150]);
        color("#9a9a9a") translate([0, 0, 175]) sphere(d = 55, $fn = 32);
    }
    translate([xm + 280, y_mesa - 120, z_cubierta]) {
        color("#3a3a3c") translate([-125, -105, 0]) cube([250, 210, 3]);
        color("#d9d9dc") translate([0, 0, 3]) scale([31, 55, 38]) intersection() {
            sphere(r = 1, $fn = 32);
            translate([-1, -1, 0]) cube(2);
        }
    }
}

// Los palos de abalorios, sobre la mesa, a la derecha.
module palos() {
    x0 = x_mesa + largo_mesa / 2 - 120 - (palos - 1) * separacion_palos;
    for (i = [0 : palos - 1])
        translate([x0 + i * separacion_palos, y_mesa - 120, z_cubierta]) montaje();
}

// ---------- Bastidor ----------

// Una hilera de cuentas colgando entre los dos parantes, como una catenaria (aproximada con una parábola).
module hilera(fila) {
    luz = ancho_bastidor - lado_parante;
    cuentas = floor(luz / diametro_cuenta);
    for (k = [0 : cuentas - 1]) {
        t = (k + 0.5) / cuentas;                      // 0..1 a lo ancho
        x = -luz / 2 + t * luz;
        z = -caida_hilera * (1 - pow(2 * t - 1, 2)); // cae en el medio
        // El color cambia por tramos, como registros de distinto largo.
        tramo = floor(k / (5 + (fila * 7 + k) % 9));
        color(colores[(fila + tramo) % len(colores)]) translate([x, 0, z]) sphere(d = diametro_cuenta, $fn = 10);
    }
}

module bastidor() {
    translate([x_bastidor, y_bastidor, 0]) {
        for (s = [-1, 1]) translate([s * ancho_bastidor / 2, 0, 0]) color(madera) {
            translate([-lado_parante / 2, -lado_parante / 2, 0]) cube([lado_parante, lado_parante, alto_bastidor]);
            translate([-30, -largo_pie / 2, 0]) cube([60, largo_pie, 40]);
        }
        for (f = [0 : hileras - 1])
            translate([0, 0, alto_primera_hilera - f * separacion_hileras]) hilera(f);
    }
}

// ---------- Persona (escala) ----------

module persona(alto = 1650) {
    color("#5fd6c6", 0.6) {
        for (s = [-1, 1]) translate([s * 90, 0, 0]) cylinder(d = 120, h = alto * 0.48, $fn = 24);
        translate([0, 0, alto * 0.46]) scale([1, 0.55, 1]) cylinder(d1 = 300, d2 = 380, h = alto * 0.36, $fn = 32);
        translate([0, 0, alto * 0.91]) sphere(d = alto * 0.14, $fn = 32);
    }
}

// ---------- Escena ----------

color("#c9c9cf") translate([-1600, -2200, -40]) cube([3200, 2500, 40]);
mesa();
repisa();
pantalla();
cajas_abalorios();
microfono_y_mouse();
palos();
bastidor();
if (con_persona) {
    translate([x_mesa - 250, y_mesa - fondo_mesa / 2 - 300, 0]) persona();
    translate([x_bastidor + 150, y_bastidor - 650, 0]) persona(1600);
}
