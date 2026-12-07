"""Lámina de fabricación de la repisa (la mini mesa que va sobre el escritorio): vista frontal, vista superior
e isométrica, con cotas en milímetros y el despiece (sin rótulo). Es para mandarla a hacer.

Las medidas son las de instalacion.scad (repisa y tablas); si cambian allá, hay que cambiarlas acá.

Uso: python3 modelado/lamina_repisa.py   -> renders/lamina-repisa.svg (y .png y .pdf en A3 si encuentra Chrome)
"""

import math
import os
import subprocess

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, "..", "renders")

# ---------- Medidas (mm) ----------
LARGO = 1400          # la cubierta
FONDO = 280
GROSOR = 25           # de la cubierta
ALTO = 250            # alto total, del escritorio a la cara de arriba de la cubierta
GROSOR_TABLA = 25     # las tres tablas que la sostienen
ENTRADA = 10          # las tablas de los lados, hacia adentro desde las puntas
ALTO_TABLA = ALTO - GROSOR
# Dónde empieza cada tabla, desde la punta izquierda: un lado, el medio (centrada) y el otro lado.
TABLAS_X = [ENTRADA, (LARGO - GROSOR_TABLA) / 2, LARGO - ENTRADA - GROSOR_TABLA]

# ---------- Dibujo ----------
ANCHO_SVG, ALTO_SVG = 1980, 1400   # proporción A3 apaisada
K = 0.75                           # escala de las vistas frontal y superior (px por mm)
K_ISO = 0.36
OX = 110                           # borde izquierdo de las vistas frontal y superior
Y_FRONTAL = 250                    # la cara de arriba de la cubierta, en la vista frontal
Y_SUPERIOR = 660                   # el borde de atrás, en la vista superior

LINEA = "#3a3128"
MADERA, MADERA_CANTO, MADERA_LADO = "#e2c39b", "#c9a27a", "#b48a5f"
BORDE = "#6b4f33"
TEXTO = 'font-family="Helvetica, Arial, sans-serif"'
partes = []


def add(s):
    partes.append(s)


def mm(v):
    return f"{v:.0f}" if v == int(v) else f"{v:.1f}".replace(".", ",")


def texto(x, y, s, tam=20, ancla="middle", rot=0, peso="normal", color=LINEA):
    giro = f' transform="rotate({rot:.2f} {x:.1f} {y:.1f})"' if rot else ""
    add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{tam}" text-anchor="{ancla}" font-weight="{peso}" fill="{color}" {TEXTO}{giro}>{s}</text>')


def linea(x1, y1, x2, y2, ancho=1.2, extra=""):
    add(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{LINEA}" stroke-width="{ancho}" {extra}/>')


def rect(x, y, w, h, relleno, borde=BORDE, ancho=1.5, extra=""):
    add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{relleno}" stroke="{borde}" stroke-width="{ancho}" {extra}/>')


def cota(p1, p2, desp, s, tam=19, corrido=0):
    """Cota entre los puntos p1 y p2 (en px), corrida `desp` px hacia un lado, con líneas de referencia."""
    (x1, y1), (x2, y2) = p1, p2
    dx, dy = x2 - x1, y2 - y1
    largo = math.hypot(dx, dy)
    nx, ny = -dy / largo, dx / largo            # normal
    a1 = (x1 + nx * desp, y1 + ny * desp)
    a2 = (x2 + nx * desp, y2 + ny * desp)
    signo = 1 if desp > 0 else -1
    for (px, py), (qx, qy) in ((p1, a1), (p2, a2)):
        linea(px + nx * 4 * signo, py + ny * 4 * signo, qx + nx * 8 * signo, qy + ny * 8 * signo, 0.8, 'stroke-dasharray="4 4"')
    linea(*a1, *a2)
    ux, uy = dx / largo, dy / largo
    for (qx, qy) in (a1, a2):   # marcas a 45°
        linea(qx - (ux - nx) * 6, qy - (uy - ny) * 6, qx + (ux - nx) * 6, qy + (uy - ny) * 6, 2)
    ang = math.degrees(math.atan2(dy, dx))
    if ang > 90 or ang <= -90:
        ang -= 180 if ang > 0 else -180
    mx, my = (a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2
    # El texto, hacia afuera de la pieza (del lado de la cota), un poco separado de la línea.
    sep = 9 if desp > 0 else -9
    tx, ty = mx + nx * sep + ux * corrido, my + ny * sep + uy * corrido
    # Que el texto quede encima de la línea cuando está acostada.
    texto(tx, ty + (tam * 0.35 if ny * sep > 0 else 0), s, tam=tam, rot=ang)


def cadena(X, y, desp):
    """Cota en cadena de punta a punta: borde, tabla, luz, tabla, luz, tabla, borde."""
    puntos = [0]
    for tx in TABLAS_X:
        puntos += [tx, tx + GROSOR_TABLA]
    puntos.append(LARGO)
    tramos = list(zip(puntos, puntos[1:]))
    for i, (a, b) in enumerate(tramos):
        # Las dos primeras y las dos últimas son chicas (10 y 25): sus textos van hacia afuera.
        corrido = {0: -20, 1: 14, len(tramos) - 2: -14, len(tramos) - 1: 20}.get(i, 0)
        cota((X(a), y), (X(b), y), desp, mm(b - a), tam=16 if b - a < 40 else 19, corrido=corrido)


def titulo_vista(x, y, s):
    texto(x, y, s, tam=26, ancla="start", peso="bold")


# ---------- Vista frontal ----------

def vista_frontal():
    titulo_vista(OX, Y_FRONTAL - 150, "VISTA FRONTAL")
    x0, ytop = OX, Y_FRONTAL
    ybase = ytop + ALTO * K
    # Tablas y cubierta.
    for tx in TABLAS_X:
        rect(x0 + tx * K, ytop + GROSOR * K, GROSOR_TABLA * K, ALTO_TABLA * K, MADERA_CANTO)
    rect(x0, ytop, LARGO * K, GROSOR * K, MADERA)
    # El escritorio, de referencia.
    linea(x0 - 40, ybase, x0 + LARGO * K + 40, ybase, 2.5)
    for i in range(0, int(LARGO * K) + 80, 22):
        linea(x0 - 40 + i, ybase, x0 - 40 + i - 12, ybase + 12, 0.7)
    texto(x0 + LARGO * K / 2, ybase + 36, "cubierta del escritorio (referencia)", tam=15, color="#8a7a68")

    # Arriba: el largo total y la cadena de tablas y luces.
    X = lambda v: x0 + v * K
    cota((X(0), ytop), (X(LARGO), ytop), -95, f"{mm(LARGO)}")
    cadena(X, ytop, -45)
    # A la derecha: grosor de la cubierta, alto de las tablas y alto total.
    xr = X(LARGO)
    cota((xr, ytop), (xr, ytop + GROSOR * K), -45, mm(GROSOR), tam=16)
    cota((xr, ytop + GROSOR * K), (xr, ybase), -45, mm(ALTO_TABLA))
    cota((xr, ytop), (xr, ybase), -100, mm(ALTO))


# ---------- Vista superior ----------

def vista_superior():
    titulo_vista(OX, Y_SUPERIOR - 110, "VISTA SUPERIOR")
    texto(OX + 270, Y_SUPERIOR - 110, "(atrás arriba, adelante abajo; las tablas, en línea punteada, quedan debajo de la cubierta)",
          tam=16, ancla="start", color="#8a7a68")
    x0, y0 = OX, Y_SUPERIOR
    X = lambda v: x0 + v * K
    rect(x0, y0, LARGO * K, FONDO * K, MADERA)
    # Las tablas quedan debajo de la cubierta: en línea punteada, a todo el fondo.
    for tx in TABLAS_X:
        rect(X(tx), y0, GROSOR_TABLA * K, FONDO * K, "none", LINEA, 1.1, 'stroke-dasharray="7 5"')
    # Abajo: la cadena; a la derecha, el fondo.
    yb = y0 + FONDO * K
    cadena(X, yb, 45)
    cota((X(0), yb), (X(LARGO), yb), 95, mm(LARGO))
    cota((X(LARGO), y0), (X(LARGO), yb), -45, mm(FONDO))


# ---------- Isométrica ----------

ISO_X, ISO_Y = 1440, 640   # dónde cae, en la lámina, la esquina de adelante a la izquierda sobre el escritorio
C30, S30 = math.cos(math.radians(30)), math.sin(math.radians(30))


def iso(x, y, z):
    """x a lo largo, y hacia atrás, z hacia arriba (mm) -> punto en la lámina. Se ve el frente, la punta
    izquierda y la cara de arriba."""
    return ISO_X + (x - y) * C30 * K_ISO, ISO_Y - ((x + y) * S30 + z) * K_ISO


def poligono(puntos, relleno):
    pts = " ".join(f"{px:.1f},{py:.1f}" for px, py in puntos)
    add(f'<polygon points="{pts}" fill="{relleno}" stroke="{BORDE}" stroke-width="1.4" stroke-linejoin="round"/>')


def caja_iso(x0, x1, y0, y1, z0, z1, tapa=True):
    # Las caras que se ven: la de adelante (y0), la de la punta izquierda (x0) y la de arriba (z1).
    poligono([iso(x0, y0, z0), iso(x1, y0, z0), iso(x1, y0, z1), iso(x0, y0, z1)], MADERA_CANTO)
    poligono([iso(x0, y0, z0), iso(x0, y1, z0), iso(x0, y1, z1), iso(x0, y0, z1)], MADERA_LADO)
    if tapa:
        poligono([iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y1, z1), iso(x0, y1, z1)], MADERA)


def isometrica():
    titulo_vista(1340, Y_FRONTAL - 150, "ISOMÉTRICA")
    # Las tablas, de la más lejana (derecha) a la más cercana; la cubierta encima de todo.
    for tx in reversed(TABLAS_X):
        caja_iso(tx, tx + GROSOR_TABLA, 0, FONDO, 0, ALTO_TABLA, tapa=False)
    caja_iso(0, LARGO, 0, FONDO, ALTO_TABLA, ALTO)
    # Cotas generales.
    cota(iso(0, 0, 0), iso(LARGO, 0, 0), 40, f"{mm(LARGO)}")
    cota(iso(0, 0, ALTO), iso(0, FONDO, ALTO), 40, f"{mm(FONDO)}")
    cota(iso(0, 0, 0), iso(0, 0, ALTO), 40, f"{mm(ALTO)}")


# ---------- Rótulo y despiece ----------

def despiece():
    x, y = OX, 1100
    texto(x, y - 20, "DESPIECE", tam=26, ancla="start", peso="bold")
    texto(x + 160, y - 20, "(medidas en mm)", tam=16, ancla="start", color="#8a7a68")
    cols = [("Pieza", 0), ("Cant.", 210), ("Largo", 280), ("Ancho", 360), ("Espesor", 440)]
    filas = [
        ("Cubierta", 1, LARGO, FONDO, GROSOR),
        ("Tabla (lados y medio)", 3, ALTO_TABLA, FONDO, GROSOR_TABLA),
    ]
    alto_fila = 40
    rect(x, y, 530, alto_fila * (len(filas) + 1), "#fbf8f3", LINEA, 1.2)
    rect(x, y, 530, alto_fila, "#efe4d3", LINEA, 1.2)
    for nombre, cx in cols:
        texto(x + 14 + cx, y + 26, nombre, tam=16, ancla="start", peso="bold")
    for i, fila in enumerate(filas):
        yy = y + alto_fila * (i + 1)
        linea(x, yy, x + 530, yy, 0.8)
        for (_, cx), v in zip(cols, fila):
            texto(x + 14 + cx, yy + 26, v if isinstance(v, str) else mm(v), tam=16, ancla="start")


def dibujar():
    add(f'<rect width="{ANCHO_SVG}" height="{ALTO_SVG}" fill="#f6f3ee"/>')
    add(f'<rect x="30" y="30" width="{ANCHO_SVG - 60}" height="{ALTO_SVG - 60}" fill="none" stroke="{LINEA}" stroke-width="2"/>')
    vista_frontal()
    vista_superior()
    isometrica()
    despiece()
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ANCHO_SVG} {ALTO_SVG}" '
            f'width="{ANCHO_SVG}" height="{ALTO_SVG}">\n' + "\n".join(partes) + "\n</svg>\n")


def main():
    os.makedirs(SALIDA, exist_ok=True)
    ruta_svg = os.path.abspath(os.path.join(SALIDA, "lamina-repisa.svg"))
    with open(ruta_svg, "w", encoding="utf-8") as f:
        f.write(dibujar())
    print("listo:", ruta_svg)

    chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    if not os.path.exists(chrome):
        return
    ruta_png = ruta_svg[:-4] + ".png"
    subprocess.run([chrome, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                    f"--window-size={ANCHO_SVG},{ALTO_SVG}", f"--screenshot={ruta_png}", "file://" + ruta_svg],
                   check=False, capture_output=True)
    print("listo:", ruta_png)
    # El PDF, en una hoja A3 apaisada, sin márgenes.
    ruta_html = ruta_svg[:-4] + ".html"
    with open(ruta_html, "w", encoding="utf-8") as f:
        f.write('<!doctype html><style>@page{size:A3 landscape;margin:0}html,body{margin:0}'
                'img{width:420mm;height:297mm;display:block}</style>'
                f'<img src="{os.path.basename(ruta_svg)}">')
    ruta_pdf = ruta_svg[:-4] + ".pdf"
    subprocess.run([chrome, "--headless", "--disable-gpu", "--no-pdf-header-footer", f"--print-to-pdf={ruta_pdf}",
                    "file://" + ruta_html], check=False, capture_output=True)
    os.remove(ruta_html)
    print("listo:", ruta_pdf)


if __name__ == "__main__":
    main()
