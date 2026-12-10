"""Planimetría de la mesa (cubierta con una tela grafito hasta el suelo) con cotas, en vista superior y vista frontal (alineadas): la mesa, la repisa, el monitor,
las cajas de abalorios, el micrófono, el mouse con su mouse pad y los palos con su base en cruz.

Las medidas son las de instalacion.scad y abalorios.scad (en mm); si cambian allá, hay que cambiarlas acá.

Uso: python3 modelado/planta_mesa.py   -> renders/planta-mesa.svg (y renders/planta-mesa.png si encuentra Chrome)
"""

import os
import subprocess

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, "..", "renders")

# ---------- Medidas (mm) ----------
MESA = (1500, 700)
REPISA_LARGO, REPISA_FONDO = 1460, 280
REPISA_X0 = (MESA[0] - REPISA_LARGO) / 2     # centrada sobre la mesa
GROSOR_LATERAL = 25          # las tablas que sostienen la repisa: una a cada lado y una al medio
ENTRADA_LATERAL = 20         # las de los lados, 2 cm hacia adentro de las puntas
MONITOR = dict(x=REPISA_X0 + 80, ancho=505, grosor=50, base=190)   # x: desde el borde izquierdo de la mesa (8 cm de la punta de la repisa)
CAJAS, LARGO_CAJAS, FONDO_CAJA = 6, 520, 270   # seis cajas juntas, contra el fondo de la repisa (de 28 cm)
CAJA_ANCHO = LARGO_CAJAS / CAJAS
CAJA_X0 = REPISA_X0 + REPISA_LARGO - 80 - LARGO_CAJAS   # la última a 8 cm de la punta derecha de la repisa
MICROFONO = dict(x=120, y=500, lado=60)
MOUSEPAD = dict(x=400, y=470, ancho=250, fondo=210, alto=3)   # x, y: su centro
MOUSE = dict(ancho=62, largo=110, alto=38)                     # al centro del mouse pad
PALOS, PALO_PASO = 4, 220
PALO_Y = 470
PALO_X0 = MESA[0] - 120 - (PALOS - 1) * PALO_PASO
BRAZO_LARGO, BRAZO_ANCHO = 65, 30   # base en cruz: del centro a la punta, ancho de cada brazo
CUELLO_D = 26
TORNILLO_D, CABEZA_D = 4.5, 9
TORNILLO_DESDE_PUNTA = CABEZA_D / 2 + 4
VARILLA_D = 10
ABALORIO_D, AGUJERO_D = 20, 10.5
TOPE_D = 30
TELA = "#3d3f43"            # la tela grafito que cubre la mesa hasta el suelo
TELA_SOBRA = 10             # cuánto sobresale la tela de cada borde de la mesa
COLORES = ["#1d2f7a", "#3aa6e0", "#f07c1a", "#2e9d3f", "#e0a800"]   # azul oscuro, celeste, naranja, verde y amarillo
COLORES_CAJAS = COLORES + ["#1d1d1f"]   # la sexta caja: los topes negros (las separaciones)

# Alturas (mm), para la vista frontal.
ALTO_MESA, GROSOR_CUBIERTA, ZOCALO = 730, 30, 60
ALTO_REPISA, GROSOR_REPISA = 300, 25        # la repisa: su cubierta queda 30 cm sobre la mesa
MONITOR_ALTO = dict(total=380, panel=305, marco=12, marco_inferior=26, base_alto=12, cuello=70)
ALTO_CAJA, PARED_CAJA = 70, 5
MICROFONO_ALTO, MICROFONO_BOLA = 150, 55
GROSOR_PLACA, ALTO_BASE, ALTO_DIAGONAL, BORDE_DIAGONAL = 6, 26, 14, 18
PROFUNDIDAD_HUECO, LARGO_UTIL = 20, 200     # LARGO_UTIL: lo que queda a la vista de cada módulo
ALTO_ABALORIO, ALTO_TOPE = 10, 4
MODULOS = -(-(52 * ALTO_ABALORIO + 15 * ALTO_TOPE) // LARGO_UTIL)   # ceil, como en abalorios.scad
LARGO_ESPIGA = 10
ALTO_PALO = ALTO_BASE + MODULOS * LARGO_UTIL  # desde la mesa hasta la punta (el último tramo no lleva espiga)
REGISTROS = [4, 9, 2, 13, 1, 8, 6, 9]       # los mismos registros de ejemplo de abalorios.scad

# ---------- Dibujo ----------
MARGEN = 260
ELEV_Y = MARGEN + MESA[1] + 330            # título de la vista frontal
ELEV_SUELO = ELEV_Y + 140 + ALTO_MESA + ALTO_REPISA + MONITOR_ALTO["total"]  # línea del suelo
ANCHO_SVG = MESA[0] + 2 * MARGEN + 60
ALTO_SVG = ELEV_SUELO + 200

LINEA = "#3a3128"
TEXTO = 'font-family="Helvetica, Arial, sans-serif"'
partes = []


def add(s):
    partes.append(s)


def texto(x, y, s, tam=22, ancla="middle", rot=0, peso="normal", color="#3a3128"):
    giro = f' transform="rotate({rot} {x} {y})"' if rot else ""
    add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{tam}" text-anchor="{ancla}" font-weight="{peso}" fill="{color}" {TEXTO}{giro}>{s}</text>')


def cota_h(x1, x2, y, s, y_ref=None):
    """Cota horizontal entre x1 y x2, dibujada a la altura y; con líneas de referencia desde y_ref."""
    if y_ref is not None:
        for x in (x1, x2):
            add(f'<line x1="{x}" y1="{y_ref}" x2="{x}" y2="{y + (8 if y > y_ref else -8)}" stroke="{LINEA}" stroke-width="0.8" stroke-dasharray="4 4"/>')
    add(f'<line x1="{x1}" y1="{y}" x2="{x2}" y2="{y}" stroke="{LINEA}" stroke-width="1.2"/>')
    for x in (x1, x2):
        add(f'<line x1="{x - 7}" y1="{y + 7}" x2="{x + 7}" y2="{y - 7}" stroke="{LINEA}" stroke-width="2"/>')
    texto((x1 + x2) / 2, y - 10, s)


def cota_v(y1, y2, x, s, x_ref=None):
    if x_ref is not None:
        for y in (y1, y2):
            add(f'<line x1="{x_ref}" y1="{y}" x2="{x + (8 if x > x_ref else -8)}" y2="{y}" stroke="{LINEA}" stroke-width="0.8" stroke-dasharray="4 4"/>')
    add(f'<line x1="{x}" y1="{y1}" x2="{x}" y2="{y2}" stroke="{LINEA}" stroke-width="1.2"/>')
    for y in (y1, y2):
        add(f'<line x1="{x - 7}" y1="{y + 7}" x2="{x + 7}" y2="{y - 7}" stroke="{LINEA}" stroke-width="2"/>')
    texto(x - 12, (y1 + y2) / 2, s, rot=-90)


def cm(mm):
    v = mm / 10
    return f"{v:.0f}" if v == int(v) else f"{v:.1f}".replace(".", ",")


def base_en_cruz(cx, cy, k=1.0, detalle=False):
    """La base en cruz vista desde arriba, centrada en (cx, cy), a escala k. Adelante es hacia abajo (+y)."""
    L, A = BRAZO_LARGO * k, BRAZO_ANCHO * k
    r = 5 * k
    for (w, h) in ((2 * L, A), (A, 2 * L)):
        add(f'<rect x="{cx - w / 2}" y="{cy - h / 2}" width="{w}" height="{h}" rx="{r}" fill="#e9d2b3" stroke="#8f6c47" stroke-width="{1.5 if detalle else 1}"/>')
    # El refuerzo en diagonal, visto desde arriba: una franja del ancho del cuello hacia cada brazo.
    fin = (BRAZO_LARGO - 18) * k
    c = CUELLO_D * k
    add(f'<rect x="{cx - fin}" y="{cy - c / 2}" width="{2 * fin}" height="{c}" fill="#dcc09b" stroke="#8f6c47" stroke-width="0.6"/>')
    add(f'<rect x="{cx - c / 2}" y="{cy - fin}" width="{c}" height="{2 * fin}" fill="#dcc09b" stroke="#8f6c47" stroke-width="0.6"/>')
    add(f'<circle cx="{cx}" cy="{cy}" r="{c / 2}" fill="#d4b38a" stroke="#8f6c47" stroke-width="0.8"/>')
    # Tornillos: atrás (arriba en el dibujo) y a los lados; adelante, sin perforar.
    d = (BRAZO_LARGO - TORNILLO_DESDE_PUNTA) * k
    for (dx, dy) in ((0, -d), (-d, 0), (d, 0)):
        add(f'<circle cx="{cx + dx}" cy="{cy + dy}" r="{CABEZA_D / 2 * k}" fill="#f4e7d4" stroke="#8f6c47" stroke-width="0.8"/>')
        add(f'<circle cx="{cx + dx}" cy="{cy + dy}" r="{TORNILLO_D / 2 * k}" fill="#6b5640"/>')
    # La ranura, hacia atrás.
    add(f'<rect x="{cx - 0.75 * k}" y="{cy - fin}" width="{1.5 * k}" height="{fin}" fill="#6b5640"/>')
    # Encima: el tope (el más ancho, punteado), el abalorio y el palo.
    add(f'<circle cx="{cx}" cy="{cy}" r="{TOPE_D / 2 * k}" fill="none" stroke="#9a9a9a" stroke-width="{1.2 if detalle else 0.8}" stroke-dasharray="{3 * k / 2} {3 * k / 2}"/>')
    add(f'<circle cx="{cx}" cy="{cy}" r="{ABALORIO_D / 2 * k}" fill="{COLORES[1]}" fill-opacity="0.85" stroke="#1f3f66" stroke-width="0.8"/>')
    add(f'<circle cx="{cx}" cy="{cy}" r="{AGUJERO_D / 2 * k}" fill="#1e1208" fill-opacity="0.6"/>')
    add(f'<circle cx="{cx}" cy="{cy}" r="{VARILLA_D / 2 * k}" fill="#c9a27a" stroke="#8f6c47" stroke-width="0.6"/>')


def rect(x, y, w, h, relleno, borde="none", ancho=1, extra=""):
    add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{relleno}" stroke="{borde}" stroke-width="{ancho}" {extra}/>')


def vista_frontal(ox):
    """La vista frontal, alineada con la planta (mismo x). z es la altura desde el suelo; en el dibujo, y = suelo - z."""
    W = MESA[0]
    S = ELEV_SUELO

    def Y(z):
        return S - z

    texto(ox, ELEV_Y, "VISTA FRONTAL", tam=34, ancla="start", peso="bold")

    # Suelo.
    add(f'<line x1="{ox - 160}" y1="{S}" x2="{ox + W + 160}" y2="{S}" stroke="{LINEA}" stroke-width="3"/>')
    for i in range(0, W + 320, 40):
        add(f'<line x1="{ox - 160 + i}" y1="{S}" x2="{ox - 160 + i - 20}" y2="{S + 20}" stroke="{LINEA}" stroke-width="0.8"/>')

    zr = ALTO_MESA + ALTO_REPISA   # cubierta de la repisa
    # Atrás: la repisa con sus tres tablas (los lados y el medio), el monitor y las cajas de abalorios.
    for px in (REPISA_X0 + ENTRADA_LATERAL, (W - GROSOR_LATERAL) / 2, REPISA_X0 + REPISA_LARGO - ENTRADA_LATERAL - GROSOR_LATERAL):
        rect(ox + px, Y(zr - GROSOR_REPISA), GROSOR_LATERAL, ALTO_REPISA - GROSOR_REPISA, "#c9a27a", "#8f6c47", 1.5)
    rect(ox + REPISA_X0, Y(zr), REPISA_LARGO, GROSOR_REPISA, "#c9a27a", "#8f6c47", 1.5)

    m = MONITOR_ALTO
    mx = ox + MONITOR["x"] + MONITOR["ancho"] / 2
    rect(mx - MONITOR["base"] / 2, Y(zr + m["base_alto"]), MONITOR["base"], m["base_alto"], "#1b1b1d")
    z_panel = zr + m["total"] - m["panel"]
    rect(mx - m["cuello"] / 2, Y(z_panel), m["cuello"], z_panel - zr - m["base_alto"], "#2a2a2c")
    x_panel = ox + MONITOR["x"]
    rect(x_panel, Y(zr + m["total"]), MONITOR["ancho"], m["panel"], "#1d1d1f")
    rect(x_panel + m["marco"], Y(zr + m["total"] - m["marco"]), MONITOR["ancho"] - 2 * m["marco"],
         m["panel"] - m["marco"] - m["marco_inferior"], "#efe6d6")
    add(f'<circle cx="{mx}" cy="{Y(z_panel + m["marco_inferior"] / 2)}" r="5" fill="#b8b8bc"/>')

    for i in range(CAJAS):
        cx = ox + CAJA_X0 + i * CAJA_ANCHO
        rect(cx, Y(zr + ALTO_CAJA), CAJA_ANCHO, ALTO_CAJA, "#b98f63", "#8f6c47", 1)
        rect(cx + PARED_CAJA, Y(zr + ALTO_CAJA - 15), CAJA_ANCHO - 2 * PARED_CAJA, ALTO_CAJA - 15 - PARED_CAJA,
             COLORES_CAJAS[i])

    # La mesa.
    # La mesa, cubierta con la tela grafito hasta el suelo (con algunos pliegues).
    rect(ox - TELA_SOBRA, Y(ALTO_MESA + 2), W + 2 * TELA_SOBRA, ALTO_MESA + 2, TELA, extra='rx="4"')
    for i in range(1, 12):
        x = ox - TELA_SOBRA + i * (W + 2 * TELA_SOBRA) / 12
        add(f'<line x1="{x}" y1="{Y(ALTO_MESA - 40)}" x2="{x}" y2="{S}" stroke="#33353a" stroke-width="3"/>')

    # Adelante, sobre la mesa: micrófono, mouse y palos.
    mic = MICROFONO
    rect(ox + mic["x"] - mic["lado"] / 2, Y(ALTO_MESA + MICROFONO_ALTO), mic["lado"], MICROFONO_ALTO, "#1d1d1d")
    add(f'<circle cx="{ox + mic["x"]}" cy="{Y(ALTO_MESA + MICROFONO_ALTO + MICROFONO_BOLA / 2 - 3)}" r="{MICROFONO_BOLA / 2}" fill="#9a9a9a"/>')
    mp, mo = MOUSEPAD, MOUSE
    rect(ox + mp["x"] - mp["ancho"] / 2, Y(ALTO_MESA + mp["alto"]), mp["ancho"], mp["alto"], "#3a3a3c")
    rect(ox + mp["x"] - mo["ancho"] / 2, Y(ALTO_MESA + mp["alto"] + mo["alto"]), mo["ancho"], mo["alto"], "#d9d9dc", "#8a8a8e", 1,
         'rx="24" ry="20"')

    for i in range(PALOS):
        cx = ox + PALO_X0 + i * PALO_PASO
        z0 = ALTO_MESA
        # La base, de frente: la placa, el refuerzo en diagonal y el cuello.
        rect(cx - BRAZO_LARGO, Y(z0 + GROSOR_PLACA), 2 * BRAZO_LARGO, GROSOR_PLACA, "#e9d2b3", "#8f6c47", 0.8)
        fin = BRAZO_LARGO - BORDE_DIAGONAL
        add(f'<polygon points="{cx - fin},{Y(z0 + GROSOR_PLACA)} {cx + fin},{Y(z0 + GROSOR_PLACA)} '
            f'{cx + CUELLO_D / 2},{Y(z0 + GROSOR_PLACA + ALTO_DIAGONAL)} {cx - CUELLO_D / 2},{Y(z0 + GROSOR_PLACA + ALTO_DIAGONAL)}" '
            f'fill="#dcc09b" stroke="#8f6c47" stroke-width="0.8"/>')
        rect(cx - CUELLO_D / 2, Y(z0 + ALTO_BASE), CUELLO_D, ALTO_BASE - GROSOR_PLACA, "#dcc09b", "#8f6c47", 0.8)
        # El palo y, encima de la base, los abalorios y topes de ejemplo.
        rect(cx - VARILLA_D / 2, Y(z0 + ALTO_PALO), VARILLA_D, ALTO_PALO - ALTO_BASE, "#c9a27a", "#8f6c47", 0.6)
        z = z0 + ALTO_BASE
        for k, n in enumerate(REGISTROS):
            for _ in range(n):
                rect(cx - ABALORIO_D / 2, Y(z + ALTO_ABALORIO), ABALORIO_D, ALTO_ABALORIO, COLORES[k % len(COLORES)],
                     "#3a3128", 0.4, 'rx="4"')
                z += ALTO_ABALORIO
            rect(cx - TOPE_D / 2, Y(z + ALTO_TOPE), TOPE_D, ALTO_TOPE, "#1d1d1f", "#5a5a5e", 0.6, 'rx="1.5"')
            z += ALTO_TOPE

    # ---------- Cotas ----------
    # A la derecha: alturas desde el suelo.
    xr = ox + W
    cota_v(Y(ALTO_MESA), S, xr + 90, cm(ALTO_MESA), x_ref=xr)
    cota_v(Y(zr), Y(ALTO_MESA), xr + 90, cm(ALTO_REPISA), x_ref=xr)
    cota_v(Y(zr), S, xr + 170, cm(zr), x_ref=xr)
    z_palo = ALTO_MESA + ALTO_PALO
    p_ult = ox + PALO_X0 + (PALOS - 1) * PALO_PASO
    cota_v(Y(z_palo), Y(ALTO_MESA), xr + 250, f"{cm(ALTO_PALO)}", x_ref=p_ult + VARILLA_D / 2)
    # A la izquierda: el monitor.
    cota_v(Y(zr + m["total"]), Y(zr), ox - 70, cm(m["total"]), x_ref=x_panel)
    cota_v(Y(zr + m["total"]), S, ox - 150, cm(zr + m["total"]), x_ref=ox - 70)
    cota_v(Y(zr + m["total"]), Y(z_panel), x_panel + MONITOR["ancho"] + 45, cm(m["panel"]), x_ref=x_panel + MONITOR["ancho"])
    cota_h(x_panel, x_panel + MONITOR["ancho"], Y(zr + m["total"]) - 50, cm(MONITOR["ancho"]), y_ref=Y(zr + m["total"]))
    # Cajas y micrófono.
    c_fin = ox + CAJA_X0 + LARGO_CAJAS
    cota_v(Y(zr + ALTO_CAJA), Y(zr), c_fin + 45, cm(ALTO_CAJA), x_ref=c_fin)
    z_mic = ALTO_MESA + MICROFONO_ALTO + MICROFONO_BOLA - 3
    cota_v(Y(z_mic), Y(ALTO_MESA), ox + mic["x"] + mic["lado"] / 2 + 40, cm(z_mic - ALTO_MESA), x_ref=ox + mic["x"] + mic["lado"] / 2)
    # Abajo: el largo de la mesa.
    cota_h(ox, ox + W, S + 80, cm(W), y_ref=S)


def dibujar():
    ox, oy = MARGEN, MARGEN  # esquina de atrás a la izquierda de la mesa
    W, H = MESA

    add(f'<rect width="{ANCHO_SVG}" height="{ALTO_SVG}" fill="#f6f3ee"/>')
    texto(ox, 70, "VISTA SUPERIOR", tam=34, ancla="start", peso="bold")

    # Mesa.
    add(f'<rect x="{ox - TELA_SOBRA}" y="{oy - TELA_SOBRA}" width="{W + 2 * TELA_SOBRA}" height="{H + 2 * TELA_SOBRA}" fill="{TELA}"/>')
    add(f'<rect x="{ox}" y="{oy}" width="{W}" height="{H}" fill="none" stroke="#6a6c72" stroke-width="1.5" stroke-dasharray="6 6"/>')

    # Repisa (está encima, a 30 cm de la cubierta; sus tablas quedan debajo y no se ven desde arriba).
    add(f'<rect x="{ox + REPISA_X0}" y="{oy}" width="{REPISA_LARGO}" height="{REPISA_FONDO}" fill="#c9a27a" stroke="#8f6c47" stroke-width="1.5"/>')

    # Monitor: base redonda y el panel.
    mx = ox + MONITOR["x"] + MONITOR["ancho"] / 2
    my = oy + REPISA_FONDO / 2
    add(f'<circle cx="{mx}" cy="{my}" r="{MONITOR["base"] / 2}" fill="#3a3a3c" stroke="#111" stroke-width="1"/>')
    add(f'<rect x="{ox + MONITOR["x"]}" y="{my - 40}" width="{MONITOR["ancho"]}" height="{MONITOR["grosor"]}" fill="#1d1d1f"/>')

    # Cajas de abalorios: contra el fondo de la repisa.
    for i in range(CAJAS):
        cx = ox + CAJA_X0 + i * CAJA_ANCHO
        add(f'<rect x="{cx}" y="{oy}" width="{CAJA_ANCHO}" height="{FONDO_CAJA}" fill="#b98f63" stroke="#8f6c47" stroke-width="1.5"/>')
        add(f'<rect x="{cx + PARED_CAJA}" y="{oy + PARED_CAJA}" width="{CAJA_ANCHO - 2 * PARED_CAJA}" '
            f'height="{FONDO_CAJA - 2 * PARED_CAJA}" fill="{COLORES_CAJAS[i]}"/>')

    # Micrófono, y el mouse sobre su mouse pad.
    m = MICROFONO
    add(f'<rect x="{ox + m["x"] - m["lado"] / 2}" y="{oy + m["y"] - m["lado"] / 2}" width="{m["lado"]}" height="{m["lado"]}" fill="#1d1d1d" stroke="#7a7a80" stroke-width="1.5"/>')
    add(f'<circle cx="{ox + m["x"]}" cy="{oy + m["y"]}" r="22" fill="#9a9a9a"/>')
    b, mo = MOUSEPAD, MOUSE
    add(f'<rect x="{ox + b["x"] - b["ancho"] / 2}" y="{oy + b["y"] - b["fondo"] / 2}" width="{b["ancho"]}" height="{b["fondo"]}" rx="12" fill="#26272a" stroke="#7a7a80" stroke-width="1.5"/>')
    add(f'<rect x="{ox + b["x"] - mo["ancho"] / 2}" y="{oy + b["y"] - mo["largo"] / 2}" width="{mo["ancho"]}" height="{mo["largo"]}" rx="30" fill="#d9d9dc" stroke="#8a8a8e" stroke-width="1.5"/>')
    add(f'<line x1="{ox + b["x"]}" y1="{oy + b["y"] - mo["largo"] / 2}" x2="{ox + b["x"]}" y2="{oy + b["y"] - mo["largo"] / 2 + 40}" stroke="#8a8a8e" stroke-width="1.5"/>')

    # Palos con su base en cruz.
    for i in range(PALOS):
        base_en_cruz(ox + PALO_X0 + i * PALO_PASO, oy + PALO_Y)

    # ---------- Cotas ----------
    # Mesa.
    cota_h(ox, ox + W, oy + H + 150, f"{cm(W)}", y_ref=oy + H)
    cota_v(oy, oy + H, ox + W + 150, f"{cm(H)}", x_ref=ox + W)
    cota_v(oy, oy + REPISA_FONDO, ox + W + 70, f"{cm(REPISA_FONDO)}", x_ref=ox + W)
    # Monitor y cajas (arriba).
    y_c = oy - 110
    r0, r1 = ox + REPISA_X0, ox + REPISA_X0 + REPISA_LARGO
    cota_h(r0, r1, y_c - 60, cm(REPISA_LARGO), y_ref=oy)
    cota_h(ox, r0, y_c, cm(REPISA_X0), y_ref=oy)
    cota_h(r0, ox + MONITOR["x"], y_c, cm(MONITOR["x"] - REPISA_X0), y_ref=my - 40)
    cota_h(ox + MONITOR["x"], ox + MONITOR["x"] + MONITOR["ancho"], y_c, cm(MONITOR["ancho"]), y_ref=my - 40)
    f0 = ox + CAJA_X0
    f1 = ox + CAJA_X0 + LARGO_CAJAS
    cota_h(ox + MONITOR["x"] + MONITOR["ancho"], f0, y_c, cm(f0 - ox - MONITOR["x"] - MONITOR["ancho"]), y_ref=my)
    cota_h(f0, f1, y_c, cm(f1 - f0), y_ref=my)
    cota_h(f1, r1, y_c, cm(r1 - f1), y_ref=my)
    cota_h(r1, ox + W, y_c, cm(ox + W - r1), y_ref=oy)
    # El fondo de las cajas (a la derecha de la repisa, por dentro de la cota de la repisa).
    cota_v(oy, oy + FONDO_CAJA, f1 + 40, cm(FONDO_CAJA), x_ref=f1)
    # Micrófono, mouse y palos (abajo, a sus centros desde la izquierda).
    y_a = oy + H + 70
    p0 = ox + PALO_X0
    p_ult = ox + PALO_X0 + (PALOS - 1) * PALO_PASO
    cota_h(ox, ox + m["x"], y_a, cm(m["x"]), y_ref=oy + m["y"])
    cota_h(ox + m["x"], ox + b["x"], y_a, cm(b["x"] - m["x"]), y_ref=oy + b["y"])
    cota_h(ox + b["x"], p0, y_a, cm(PALO_X0 - b["x"]), y_ref=oy + PALO_Y)
    for i in range(PALOS - 1):
        cota_h(p0 + i * PALO_PASO, p0 + (i + 1) * PALO_PASO, y_a, cm(PALO_PASO), y_ref=oy + PALO_Y)
    cota_h(p_ult, ox + W, y_a, cm(W - PALO_X0 - (PALOS - 1) * PALO_PASO), y_ref=oy + PALO_Y)
    # Profundidad de los palos y del micrófono (a la izquierda).
    cota_v(oy, oy + PALO_Y, ox - 70, f"{cm(PALO_Y)}", x_ref=ox)
    cota_v(oy + PALO_Y, oy + H, ox - 70, cm(H - PALO_Y), x_ref=ox)
    cota_v(oy, oy + m["y"], ox - 150, f"{cm(m['y'])}", x_ref=ox)

    vista_frontal(ox)

    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ANCHO_SVG} {ALTO_SVG:.0f}" '
           f'width="{ANCHO_SVG}" height="{ALTO_SVG:.0f}">\n' + "\n".join(partes) + "\n</svg>\n")
    return svg


def main():
    os.makedirs(SALIDA, exist_ok=True)
    ruta_svg = os.path.abspath(os.path.join(SALIDA, "planta-mesa.svg"))
    with open(ruta_svg, "w", encoding="utf-8") as f:
        f.write(dibujar())
    print("listo:", ruta_svg)

    chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    if os.path.exists(chrome):
        ruta_png = ruta_svg[:-4] + ".png"
        subprocess.run([chrome, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                        f"--window-size={ANCHO_SVG},{ALTO_SVG:.0f}", f"--screenshot={ruta_png}", "file://" + ruta_svg],
                       check=False, capture_output=True)
        print("listo:", ruta_png)


if __name__ == "__main__":
    main()
