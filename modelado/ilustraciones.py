"""Ilustraciones de la instalación (renders/01 a 05), en el estilo de las originales: dibujo plano con contornos,
sombras suaves y personas turquesa difuminadas.

Es un dibujador 3D muy simple que escribe SVG: cada objeto se arma con cajas, cilindros y esferas, se proyecta con
una cámara (perspectiva u ortogonal) y se pinta de atrás hacia adelante. Las medidas (mm) son las del plano de la
mesa (planta_mesa.py), pero no busca ser exacto: es para mostrar cómo se ve.

Uso: python3 modelado/ilustraciones.py   -> renders/01 ... 05 (.png, con Chrome; y el .svg en el scratch de salida)
"""

import math
import os
import random
import subprocess
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, "..", "renders")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

FONDO = "#f3f0eb"
TRAZO = "#2f2a26"
MADERA = "#c9a27a"
MADERA_CLARA = "#dcc3a0"
TELA = "#3d3f43"
COLORES = ["#1d2f7a", "#3aa6e0", "#f07c1a", "#2e9d3f", "#e0a800"]   # azul oscuro, celeste, naranja, verde y amarillo
LUZ = (-0.45, -0.75, 0.95)

# ---------- Vectores ----------


def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def mul(a, k): return (a[0] * k, a[1] * k, a[2] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def norm(a):
    l = math.sqrt(dot(a, a)) or 1
    return (a[0] / l, a[1] / l, a[2] / l)


LUZ = norm(LUZ)


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def sombrear(color, k):
    r, g, b = hex2rgb(color)
    return "#%02x%02x%02x" % tuple(max(0, min(255, int(c * k))) for c in (r, g, b))


# ---------- Cámara ----------


class Camara:
    def __init__(self, ojo, centro, ancho, alto, fov=None, alto_ortho=None):
        self.ojo, self.W, self.H = ojo, ancho, alto
        self.f = norm(sub(centro, ojo))
        self.r = norm(cross(self.f, (0, 0, 1)))
        self.u = cross(self.r, self.f)
        self.persp = fov is not None
        if self.persp:
            self.fpx = (alto / 2) / math.tan(math.radians(fov) / 2)
        else:
            self.esc = alto / alto_ortho

    def proyectar(self, p):
        d = sub(p, self.ojo)
        x, y, z = dot(d, self.r), dot(d, self.u), dot(d, self.f)
        if self.persp:
            return (self.W / 2 + x * self.fpx / z, self.H / 2 - y * self.fpx / z, z)
        return (self.W / 2 + x * self.esc, self.H / 2 - y * self.esc, z)

    def escala(self, p):
        """Cuántos px mide 1 mm en el punto p."""
        if self.persp:
            return self.fpx / dot(sub(p, self.ojo), self.f)
        return self.esc

    def hacia_camara(self, p):
        return norm(sub(self.ojo, p)) if self.persp else mul(self.f, -1)


# ---------- Primitivas: cada una es una lista de "piezas" (cosas que se pintan) ----------
# pieza = dict(tipo="poli"|"circulo"|"linea"|"svg", prof=..., ...)


class Escena:
    def __init__(self, cam):
        self.cam = cam

    def cara(self, pts, color, trazo=TRAZO, ancho=1.1, doble=False, opac=1.0, sombra=True, lineas=None):
        cam = self.cam
        n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])))
        c = mul(pts[0], 0)
        for p in pts:
            c = add(c, p)
        c = mul(c, 1 / len(pts))
        vis = dot(n, cam.hacia_camara(c))
        if vis <= 0 and not doble:
            return []
        if vis <= 0:
            n = mul(n, -1)
        k = (0.68 + 0.32 * max(0, dot(n, LUZ))) if sombra else 1
        pp = [cam.proyectar(p) for p in pts]
        piezas = [dict(tipo="poli", prof=cam.proyectar(c)[2], pts=[(p[0], p[1]) for p in pp],
                       color=sombrear(color, k), trazo=trazo, ancho=ancho, opac=opac)]
        for (a, b, col, w) in (lineas or []):
            pa, pb = cam.proyectar(a), cam.proyectar(b)
            piezas.append(dict(tipo="linea", prof=cam.proyectar(c)[2] - 0.01, a=pa[:2], b=pb[:2], color=col, ancho=w))
        return piezas

    def caja(self, x0, y0, z0, x1, y1, z1, color, trazo=TRAZO, ancho=1.1, lineas_frente=None):
        v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
             (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        caras = [((0, 3, 2, 1), None), ((4, 5, 6, 7), None), ((0, 1, 5, 4), "frente"),
                 ((2, 3, 7, 6), "atras"), ((1, 2, 6, 5), "der"), ((3, 0, 4, 7), "izq")]
        out = []
        for idx, nombre in caras:
            lin = lineas_frente.get(nombre) if lineas_frente else None
            out += self.cara([v[i] for i in idx], color, trazo, ancho, lineas=lin)
        return out

    def cilindro(self, cx, cy, z0, z1, r, color, n=24, trazo=TRAZO, ancho=1.0, ry=None, tapa=None):
        ry = ry or r
        out = []
        ang = [2 * math.pi * i / n for i in range(n)]
        abajo = [(cx + r * math.cos(a), cy + ry * math.sin(a), z0) for a in ang]
        arriba = [(cx + r * math.cos(a), cy + ry * math.sin(a), z1) for a in ang]
        # Los lados sin contorno entre ellos (se ve redondo); el contorno lo da la silueta.
        for i in range(n):
            j = (i + 1) % n
            out += self.cara([abajo[i], abajo[j], arriba[j], arriba[i]], color, trazo="none")
        out += self.cara(list(reversed(abajo)), color, trazo=trazo, ancho=ancho)
        out += self.cara(arriba, tapa or color, trazo=trazo, ancho=ancho)
        # Silueta: los dos bordes verticales que se ven de costado.
        cam = self.cam
        h = cam.hacia_camara((cx, cy, (z0 + z1) / 2))
        lado = norm(cross(h, (0, 0, 1)))
        for s in (-1, 1):
            a = (cx + s * lado[0] * r, cy + s * lado[1] * ry, z0)
            b = (cx + s * lado[0] * r, cy + s * lado[1] * ry, z1)
            pa, pb = cam.proyectar(a), cam.proyectar(b)
            out.append(dict(tipo="linea", prof=cam.proyectar((cx, cy, (z0 + z1) / 2))[2] - 0.5,
                            a=pa[:2], b=pb[:2], color=trazo, ancho=ancho))
        return out

    def esfera(self, p, r, color, trazo=TRAZO, ancho=0.6):
        cam = self.cam
        q = cam.proyectar(p)
        return [dict(tipo="circulo", prof=q[2], c=q[:2], r=r * cam.escala(p), color=color, trazo=trazo, ancho=ancho)]


def ordenar(piezas):
    return sorted(piezas, key=lambda p: -p["prof"])


# ---------- La escena ----------
# Origen en el suelo, en la línea de atrás; -y hacia adelante (el público). Mesa: x de -1100 a 400.

MX0, MX1, MY0, MY1 = -1100, 400, -750, -50     # la mesa
ALTO_MESA = 732                                   # con la tela
# La repisa: 140 × 28 cm, centrada sobre la mesa, sostenida por tres tablas (los lados, 1 cm hacia adentro, y el medio).
REPISA = dict(z=ALTO_MESA + 300, x0=MX0 + 20, x1=MX1 - 20, y0=-330, y1=-50, grosor=25, tabla=25, entrada=20)
CAJAS = dict(n=6, largo=520, fondo=270, alto=70, pared=5)   # las cajas de abalorios, contra el fondo de la repisa
NEGRO_TOPE = "#1d1d1f"
PALOS_X = [-1100 + 720 + i * 220 for i in range(4)]
PALO_Y = -50 - 470
REGISTROS = [[4, 9, 2, 13, 1, 8, 6, 9], [6, 3, 11, 5, 9, 2, 7, 9], [10, 2, 7, 4, 12, 6, 3, 8], [3, 8, 5, 9, 2, 11, 6, 8]]


def piso(e, x0=-1900, x1=2200, y0=-2000, y1=400, baldosa=600):
    c = e.cam
    piezas = e.caja(x0, y0, -70, x1, y1, 0, "#cfcfd6", trazo="#8f8f98")
    lin = []
    x = x0
    while x <= x1:
        lin.append(((x, y0, 0), (x, y1, 0)))
        x += baldosa
    y = y1
    while y >= y0:
        lin.append(((x0, y, 0), (x1, y, 0)))
        y -= baldosa
    for a, b in lin:
        pa, pb = c.proyectar(a), c.proyectar(b)
        piezas.append(dict(tipo="linea", prof=-1e9, a=pa[:2], b=pb[:2], color="#9d9da6", ancho=1.2))
    # El borde del piso, adelante, más oscuro (como en las ilustraciones).
    return piezas


def sombra_suelo(e, pts, opac=0.28, blur=14):
    pp = [e.cam.proyectar((x, y, 1))[:2] for x, y in pts]
    return dict(tipo="sombra", pts=pp, opac=opac, blur=blur)


def mesa(e):
    """La mesa con la tela grafito hasta el suelo, y todo lo que va encima, en orden de pintado."""
    grupos = []
    # La tela: una caja, con pliegues en los costados.
    pliegues = {}
    for nombre, (pa, pb, eje) in {
        "frente": ((MX0 - 10, MY0 - 10), (MX1 + 10, MY0 - 10), "x"),
        "izq": ((MX0 - 10, MY1 + 10), (MX0 - 10, MY0 - 10), "y"),
        "der": ((MX1 + 10, MY0 - 10), (MX1 + 10, MY1 + 10), "y"),
    }.items():
        lin = []
        npl = 12 if eje == "x" else 6
        for i in range(1, npl):
            t = i / npl
            x = pa[0] + (pb[0] - pa[0]) * t
            y = pa[1] + (pb[1] - pa[1]) * t
            lin.append(((x, y, 20), (x, y, ALTO_MESA - 50), "#33353a", 2.2))
        pliegues[nombre] = lin
    grupos.append(e.caja(MX0 - 10, MY0 - 10, 0, MX1 + 10, MY1 + 10, ALTO_MESA, TELA, lineas_frente=pliegues))

    # La repisa: sus tres tablas (de la más lejana a la más cercana a la cámara) y la cubierta.
    R = REPISA
    zr = R["z"]
    tablas = []
    for x in (R["x0"] + R["entrada"], (R["x0"] + R["x1"] - R["tabla"]) / 2, R["x1"] - R["entrada"] - R["tabla"]):
        piezas = e.caja(x, R["y0"], ALTO_MESA, x + R["tabla"], R["y1"], zr - R["grosor"], MADERA)
        tablas.append((e.cam.proyectar((x + R["tabla"] / 2, R["y0"], ALTO_MESA))[2], ordenar(piezas)))
    for _, t in sorted(tablas, key=lambda t: -t[0]):
        grupos.append(t)
    grupos.append(e.caja(R["x0"], R["y0"], zr - R["grosor"], R["x1"], R["y1"], zr, MADERA))

    # El monitor HP (a 8 cm de la punta izquierda de la repisa): base redonda, cuello, panel y la pantalla.
    mx = R["x0"] + 80 + 505 / 2
    my = (R["y0"] + R["y1"]) / 2
    mon = e.cilindro(mx, my, zr, zr + 12, 95, "#1b1b1d", n=36)
    mon += e.caja(mx - 35, my + 5, zr + 12, mx + 35, my + 30, zr + 115, "#2a2a2c")
    grupos.append(ordenar(mon))
    panel = e.caja(mx - 252.5, my - 30, zr + 75, mx + 252.5, my + 20, zr + 380, "#1d1d1f")
    grupos.append(ordenar(panel) + pantalla(e, mx, my - 30, zr + 75))

    # Las seis cajas de abalorios (la última, los topes negros), a 8 cm de la punta derecha de la repisa.
    C = CAJAS
    ancho = C["largo"] / C["n"]
    x0 = R["x1"] - 80 - C["largo"]
    cajas = []
    for i in range(C["n"]):
        cx = x0 + i * ancho
        color = COLORES[i] if i < len(COLORES) else NEGRO_TOPE
        piezas = caja_abalorios(e, cx, R["y1"] - C["fondo"], zr, ancho, color)
        cajas.append((e.cam.proyectar((cx + ancho / 2, R["y1"] - C["fondo"] / 2, zr))[2], piezas))
    for _, c in sorted(cajas, key=lambda t: -t[0]):
        grupos.append(c)

    # Sobre la mesa: micrófono, mouse pad con el mouse, y los cuatro palos.
    sobre = []
    mic = e.caja(MX0 + 90, -580, ALTO_MESA, MX0 + 150, -520, ALTO_MESA + 150, "#1d1d1d")
    mic += e.esfera((MX0 + 120, -550, ALTO_MESA + 175), 28, "#9b9b9f")
    sobre.append((-550, MX0 + 120, ordenar(mic)))
    px, py = MX0 + 400, -50 - 470
    pad = e.caja(px - 125, py - 105, ALTO_MESA, px + 125, py + 105, ALTO_MESA + 4, "#26272a", trazo="#55565c")
    pad += mouse(e, px, py, ALTO_MESA + 4)
    sobre.append((py, px, pad))
    for i, x in enumerate(PALOS_X):
        sobre.append((PALO_Y, x, palo(e, x, PALO_Y, ALTO_MESA, REGISTROS[i])))
    # Ordenados por profundidad de su centro.
    sobre.sort(key=lambda t: -e.cam.proyectar((t[1], t[0], ALTO_MESA))[2])
    for _, _, piezas in sobre:
        grupos.append(piezas)
    return grupos


def mouse(e, x, y, z):
    piezas = e.cilindro(x, y, z, z + 22, 31, "#d9d9dc", n=28, ry=55, tapa="#ececee", trazo="#8a8a8e", ancho=0.9)
    return ordenar(piezas)


def caja_abalorios(e, x, y, z, ancho, color):
    """Una caja de madera, abierta arriba, llena de abalorios de un color (se ve el color por dentro del borde)."""
    C = CAJAS
    piezas = ordenar(e.caja(x, y, z, x + ancho, y + C["fondo"], z + C["alto"], "#b98f63", trazo="#6b4f33", ancho=0.9))
    p = C["pared"]
    piezas += ordenar(e.caja(x + p, y + p, z + C["alto"], x + ancho - p, y + C["fondo"] - p, z + C["alto"] + 1, color,
                             trazo=sombrear(color, 0.6), ancho=0.6))
    return piezas


def palo(e, x, y, z, registros):
    """La base en cruz, el palo y sus abalorios con los topes negros."""
    piezas = ordenar(e.caja(x - 65, y - 15, z, x + 65, y + 15, z + 6, "#e9d2b3", trazo="#8f6c47", ancho=0.8)
                     + e.caja(x - 15, y - 65, z, x + 15, y + 65, z + 6, "#e9d2b3", trazo="#8f6c47", ancho=0.8))
    piezas += ordenar(e.cilindro(x, y, z + 6, z + 26, 13, "#dcc09b", n=20, trazo="#8f6c47", ancho=0.8))
    piezas += ordenar(e.cilindro(x, y, z + 26, z + 26 + 3 * 200, 5, MADERA, n=12, trazo="#8f6c47", ancho=0.7))
    zz = z + 26
    for k, n in enumerate(registros):
        col = COLORES[(k * 2 + len(registros)) % len(COLORES)]
        for _ in range(n):
            piezas += ordenar(e.cilindro(x, y, zz, zz + 10, 10, col, n=14, trazo=sombrear(col, 0.6), ancho=0.5))
            zz += 10
        piezas += ordenar(e.cilindro(x, y, zz, zz + 4, 15, "#1d1d1f", n=18, trazo="#5a5a5e", ancho=0.5))
        zz += 4
    return piezas


def pantalla(e, mx, y, z_panel):
    """La interfaz del modo registro, puesta sobre la cara de adelante del panel (transformación afín)."""
    cam = e.cam
    x0, x1 = mx - 252.5 + 12, mx + 252.5 - 12
    z1, z0 = z_panel + 305 - 12, z_panel + 26
    tl, tr, bl = cam.proyectar((x0, y - 1, z1)), cam.proyectar((x1, y - 1, z1)), cam.proyectar((x0, y - 1, z0))
    if dot((0, -1, 0), cam.hacia_camara((mx, y, (z0 + z1) / 2))) <= 0:
        return []
    W, H = 481, 267
    m = ((tr[0] - tl[0]) / W, (tr[1] - tl[1]) / W, (bl[0] - tl[0]) / H, (bl[1] - tl[1]) / H, tl[0], tl[1])
    ui = f'''<g transform="matrix({m[0]:.5f} {m[1]:.5f} {m[2]:.5f} {m[3]:.5f} {m[4]:.2f} {m[5]:.2f})" font-family="Helvetica, Arial, sans-serif">
  <rect width="{W}" height="{H}" fill="#efe6d6"/>
  <text x="24" y="38" font-size="15" font-weight="bold" fill="#2c3e66" letter-spacing="1.5">MODO REGISTRO</text>
  <rect x="24" y="54" width="2.5" height="30" fill="#c0612f"/>
  <text x="34" y="66" font-size="8.5" fill="#4a3d33">Todos los <tspan fill="#c0612f" font-weight="bold">relatos son anónimos</tspan>. Tu relato servirá para <tspan fill="#c0612f" font-weight="bold">categorizar</tspan></text>
  <text x="34" y="79" font-size="8.5" fill="#4a3d33">y <tspan fill="#c0612f" font-weight="bold">registrar la extensión</tspan> de tu pendiente.</text>
  <rect x="24" y="98" width="112" height="28" rx="14" fill="#b5532a"/>
  <circle cx="40" cy="112" r="8" fill="#f3dfd3"/>
  <text x="54" y="116" font-size="10" fill="#ffffff">Dictar pendiente</text>
  <text x="146" y="115" font-size="7.5" fill="#8a7d72">Aprieta el botón y cuenta tu pendiente.</text>
  <rect x="24" y="140" width="290" height="52" rx="5" fill="#f7f1e7" stroke="#b9a996" stroke-width="1.2"/>
  <text x="34" y="160" font-size="10" fill="#7d7065">Tu pendiente aparecerá aquí cuando lo dictes</text>
  <rect x="24" y="210" width="58" height="22" rx="11" fill="#b5532a"/>
  <text x="53" y="225" font-size="9" fill="#ffffff" text-anchor="middle">Enviar</text>
  <rect x="90" y="210" width="110" height="22" rx="11" fill="none" stroke="#d8cbbb" stroke-width="1"/>
  <text x="145" y="225" font-size="8.5" fill="#c4b6a6" text-anchor="middle">Eliminar pendiente</text>
</g>'''
    return [dict(tipo="svg", prof=0, svg=ui)]


def bastidor(e, x=950, y=-420):
    piezas = []
    for s in (-1, 1):
        px = x + s * 450
        piezas += e.caja(px - 20, y - 20, 0, px + 20, y + 20, 1850, MADERA)
        piezas += e.caja(px - 30, y - 200, 0, px + 30, y + 200, 40, MADERA)
    luz = 860
    cuentas = luz // 20
    for fila in range(19):
        z = 1700 - fila * 60
        for k in range(cuentas):
            t = (k + 0.5) / cuentas
            xx = x - luz / 2 + t * luz
            zz = z - 60 * (1 - (2 * t - 1) ** 2)
            tramo = k // (5 + (fila * 7 + k) % 9)
            col = COLORES[(fila + tramo) % len(COLORES)]
            piezas += e.esfera((xx, y, zz), 10, col, trazo=sombrear(col, 0.6), ancho=0.5)
    return ordenar(piezas)


def persona(e, x, y, alto=1650):
    """Una persona turquesa difuminada, de frente a la cámara, con su sombra en el piso."""
    cam = e.cam
    pie = cam.proyectar((x, y, 0))
    cabeza = cam.proyectar((x, y, alto))
    h = pie[1] - cabeza[1]
    cx = (pie[0] + cabeza[0]) / 2
    def r(x0, y0, w, hh, rx):
        return f'<rect x="{cx + x0 * h:.1f}" y="{pie[1] - y0 * h:.1f}" width="{w * h:.1f}" height="{hh * h:.1f}" rx="{rx * h:.1f}"/>'
    sombra = cam.escala((x, y, 0)) * 300
    partes = [
        f'<ellipse cx="{cx + h * 0.04:.1f}" cy="{pie[1] + h * 0.01:.1f}" rx="{sombra:.1f}" ry="{sombra * 0.35:.1f}" fill="#000" opacity="0.28" filter="url(#difuso-sombra)"/>',
        '<g fill="#5fe0cf" opacity="0.82" filter="url(#difuso)">',
        f'<ellipse cx="{cx:.1f}" cy="{pie[1] - 0.915 * h:.1f}" rx="{0.06 * h:.1f}" ry="{0.075 * h:.1f}"/>',
        r(-0.03, 0.85, 0.06, 0.06, 0.02),
        r(-0.125, 0.82, 0.25, 0.33, 0.06),
        r(-0.165, 0.80, 0.065, 0.36, 0.03), r(0.10, 0.80, 0.065, 0.36, 0.03),
        r(-0.105, 0.52, 0.21, 0.08, 0.03),
        r(-0.1, 0.48, 0.09, 0.48, 0.035), r(0.01, 0.48, 0.09, 0.48, 0.035),
        '</g>',
    ]
    return dict(tipo="svgfinal", svg="\n".join(partes))


# ---------- Dibujo ----------


def svg_de(piezas, W, H, blur_persona=14, foto=None, transform=None):
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
           f'<defs><filter id="difuso" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="{blur_persona}"/></filter>'
           f'<filter id="difuso-sombra" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>'
           f'<filter id="difuso-suelo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter></defs>',
           f'<rect width="{W}" height="{H}" fill="{FONDO}"/>']
    if foto:  # la foto de la sala de fondo, y la escena encima, llevada a su lugar
        out.append(f'<image href="{foto}" x="0" y="0" width="{W}" height="{H}"/>')
    if transform:
        out.append(f'<g transform="{transform}">')
    for p in piezas:
        t = p["tipo"]
        if t == "poli":
            pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in p["pts"])
            op = f' fill-opacity="{p["opac"]}"' if p.get("opac", 1) < 1 else ""
            out.append(f'<polygon points="{pts}" fill="{p["color"]}"{op} stroke="{p["trazo"]}" stroke-width="{p["ancho"]}" stroke-linejoin="round"/>')
        elif t == "linea":
            out.append(f'<line x1="{p["a"][0]:.1f}" y1="{p["a"][1]:.1f}" x2="{p["b"][0]:.1f}" y2="{p["b"][1]:.1f}" stroke="{p["color"]}" stroke-width="{p["ancho"]}" stroke-linecap="round"/>')
        elif t == "circulo":
            op = f' opacity="{p["opac"]}"' if p.get("opac", 1) < 1 else ""
            out.append(f'<circle cx="{p["c"][0]:.1f}" cy="{p["c"][1]:.1f}" r="{p["r"]:.2f}" fill="{p["color"]}" stroke="{p["trazo"]}" stroke-width="{p["ancho"]}"{op}/>')
        elif t == "sombra":
            pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in p["pts"])
            out.append(f'<polygon points="{pts}" fill="#000" opacity="{p["opac"]}" filter="url(#difuso-suelo)"/>')
        elif t in ("svg", "svgfinal"):
            out.append(p["svg"])
    if transform:
        out.append("</g>")
    out.append("</svg>")
    return "\n".join(out)


def escena(cam, personas=(), con_piso=True):
    e = Escena(cam)
    piezas = piso(e) if con_piso else []
    # Sombras suaves en el piso (la luz viene de adelante a la izquierda: la sombra cae atrás a la derecha).
    piezas.append(sombra_suelo(e, [(MX0, MY0), (MX1, MY0), (MX1 + 160, MY1 + 120), (MX0 + 160, MY1 + 120)]))
    for s in (-1, 1):
        px = 950 + s * 450
        piezas.append(sombra_suelo(e, [(px - 30, -620), (px + 30, -620), (px + 160, -220), (px + 100, -220)], opac=0.22, blur=10))
    grupos_mesa = mesa(e)
    gb = bastidor(e)
    prof_mesa = cam.proyectar(((MX0 + MX1) / 2, (MY0 + MY1) / 2, 500))[2]
    prof_bast = cam.proyectar((950, -420, 900))[2]
    bloques = [(prof_mesa, [p for g in grupos_mesa for p in g]), (prof_bast, gb)]
    for _, b in sorted(bloques, key=lambda t: -t[0]):
        piezas += b
    # Las personas, al final (siempre adelante), de la más lejana a la más cercana.
    for x, y, alto in sorted(personas, key=lambda q: -cam.proyectar((q[0], q[1], 0))[2]):
        piezas.append(persona(e, x, y, alto))
    return piezas


VISTAS = {
    # nombre: (ancho, alto, cámara, personas)
    "02-frontal-con-persona": (3800, 2326, dict(ojo=(150, -8200, 2700), centro=(150, -700, 760), fov=26),
                               [(-420, -1080, 1650)]),
    "03-frontal": (3800, 2326, dict(ojo=(150, -8200, 2700), centro=(150, -700, 760), fov=26), []),
    "04-isometrica-con-persona": (3327, 2906, dict(ojo=(-9000, -11500, 9500), centro=(250, -700, 500), alto_ortho=4500),
                                  [(-420, -1080, 1650)]),
    "05-perspectiva-dos-personas": (3479, 2649, dict(ojo=(2300, -7400, 3300), centro=(150, -700, 700), fov=31),
                                    [(-880, -1050, 1650), (1000, -1020, 1620)]),
}


# La 01: la foto de la sala (modelado/fondo-sala.png, sin el módulo antiguo) con la instalación encima, de frente.
# La escena se dibuja sin piso y se lleva a la foto haciendo calzar el borde de abajo de la mesa con su lugar.
SALA = dict(W=3400, H=2266, cam=dict(ojo=(150, -8200, 2200), centro=(150, -700, 760), fov=26),
            mesa_izq=(1180, 1610), mesa_der=(1820, 1610))


def sala(tmp):
    W, H = SALA["W"], SALA["H"]
    cam = Camara(SALA["cam"]["ojo"], SALA["cam"]["centro"], W, H, fov=SALA["cam"]["fov"])
    a, b = cam.proyectar((MX0, MY0, 0)), cam.proyectar((MX1, MY0, 0))
    k = (SALA["mesa_der"][0] - SALA["mesa_izq"][0]) / (b[0] - a[0])
    tx, ty = SALA["mesa_izq"][0] - a[0] * k, SALA["mesa_izq"][1] - a[1] * k
    foto = "file://" + os.path.abspath(os.path.join(AQUI, "fondo-sala.png"))
    return svg_de(escena(cam, con_piso=False), W, H, foto=foto, transform=f"matrix({k:.5f} 0 0 {k:.5f} {tx:.2f} {ty:.2f})")


def main(solo=None):
    os.makedirs(SALIDA, exist_ok=True)
    tmp = os.environ.get("ILUSTRACIONES_TMP", os.path.join(AQUI, "..", "renders"))
    todas = dict(VISTAS, **{"01-instalacion-en-sala": (SALA["W"], SALA["H"], None, None)})
    for nombre, (W, H, camkw, personas) in todas.items():
        if solo and nombre not in solo:
            continue
        if camkw is None:
            svg = sala(tmp)
        else:
            cam = Camara(camkw["ojo"], camkw["centro"], W, H, fov=camkw.get("fov"), alto_ortho=camkw.get("alto_ortho"))
            svg = svg_de(escena(cam, personas), W, H)
        ruta_svg = os.path.abspath(os.path.join(tmp, nombre + ".svg"))
        with open(ruta_svg, "w", encoding="utf-8") as f:
            f.write(svg)
        ruta_png = os.path.abspath(os.path.join(SALIDA, nombre + ".png"))
        subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                        f"--window-size={W},{H}", f"--screenshot={ruta_png}", "file://" + ruta_svg],
                       check=False, capture_output=True)
        print("listo:", ruta_png)


if __name__ == "__main__":
    main(sys.argv[1:] or None)
