#!/bin/sh
# Saca los renders de la instalación (modelado/instalacion.scad) a la carpeta renders/.
# Uso: sh modelado/renders.sh   (necesita OpenSCAD; si no está en el PATH, se usa el de /Applications)

cd "$(dirname "$0")" || exit 1
OPENSCAD=$(command -v openscad || ls -d /Applications/OpenSCAD*.app/Contents/MacOS/OpenSCAD 2>/dev/null | head -1)
SALIDA=../renders
TAM=2400,1600
mkdir -p "$SALIDA"

render() { # nombre, cámara (ojo x,y,z, centro x,y,z), opciones extra
    "$OPENSCAD" -o "$SALIDA/$1.png" --camera="$2" --imgsize=$TAM --colorscheme=Tomorrow $3 instalacion.scad
}

render modelo-frontal        200,-6200,1300,200,-600,950
render modelo-isometrica     -3900,-5900,4700,250,-600,950
render modelo-perspectiva    2400,-5200,2200,200,-600,950
render modelo-planta         200,-900,7000,200,-900,0 "--projection=o -D con_persona=false"
