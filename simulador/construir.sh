#!/bin/sh
# Genera simulador/salida/motor.js (motor + datos del juego). Corre dentro de la imagen rust:slim:
#   docker run --rm -v "<carpeta del proyecto>/simulador:/sim" -v utbsim-cargo:/usr/local/cargo/registry -v utbsim-target:/target rust:slim sh /sim/construir.sh
# Descarga el motor de kachi-dev/uma-race-simulator. Lo que genera (simulador/salida/) lo publica la pagina; en
# GitHub lo construye el flujo «Construir simulador».
set -e
BINDGEN=0.2.130

command -v git >/dev/null || { apt-get update -qq && apt-get install -y -qq git >/dev/null; }
rm -rf /tmp/build && mkdir -p /tmp/build /sim/salida
cp -r /sim/motor /tmp/build/motor
git -c core.autocrlf=false clone -q --depth 1 https://github.com/kachi-dev/uma-race-simulator.git /tmp/build/kachi
cd /tmp/build/kachi
COMMIT=$(git log -1 --format='%h %cs')
# licencias del codigo de terceros que va dentro del motor
cp LICENSE /sim/salida/LICENSE-uma-race-simulator.txt
git clone -q --depth 1 https://github.com/pant4321/uma-legacy.git /tmp/build/legacy
cp /tmp/build/legacy/LICENSE /sim/salida/LICENSE-uma-legacy.txt
# el parche deja SQLite como opcional (pant4321/uma-legacy, Apache 2.0)
tr -d '\r' < /sim/sin-sqlite.patch > /tmp/build/sin-sqlite.patch
git apply /tmp/build/sin-sqlite.patch

export CARGO_TARGET_DIR=/target/motor
cd /tmp/build/motor
echo "== datos"
cargo run -q --release --features empaquetar --bin empaquetar -- /tmp/build/kachi/data /tmp/build/datos.bin.gz
echo "== motor"
rustup target add wasm32-unknown-unknown >/dev/null 2>&1
cargo build -q --release --lib --target wasm32-unknown-unknown
[ -x /target/tools/bin/wasm-bindgen ] || cargo install -q wasm-bindgen-cli --version "$BINDGEN" --root /target/tools
/target/tools/bin/wasm-bindgen --target no-modules --no-typescript --out-dir /tmp/build/pkg "$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/motor.wasm"

# todo en un .js para que funcione tambien abriendo index.html con doble clic
{
  printf 'window.SIM_MOTOR = {\n  version: "%s",\n  wasm: "' "$COMMIT"
  base64 -w0 /tmp/build/pkg/motor_bg.wasm
  printf '",\n  datos: "'
  base64 -w0 /tmp/build/datos.bin.gz
  printf '",\n  glue: atob("'
  base64 -w0 /tmp/build/pkg/motor.js
  printf '"),\n};\n'
} > /sim/salida/motor.js
ls -l /tmp/build/pkg/motor_bg.wasm /tmp/build/datos.bin.gz /sim/salida/motor.js | awk '{print $5, $9}'
