#!/bin/sh
# Builds plus42.wasm from the unchanged Plus42 core (common/), the Intel decimal
# library and the browser shell, with clang for wasm32-wasi (Ubuntu packages:
# clang, lld, wasi-libc, libc++-dev-wasm32, libc++abi-dev-wasm32, libclang-rt-dev-wasm32).
# Run from the repository root:  calc/build.sh <plus42desktop dir> <libbid.a> [out dir]
# libbid.a: see calc/README.md for building the Intel library for WebAssembly.
set -e
P42=$1; BID=$2; OUT=${3:-out}
mkdir -p $OUT/obj
CFLAGS="--target=wasm32-wasi -O2 -D_WASI_EMULATED_SIGNAL -DFP_INTEL -DDECIMAL_CALL_BY_REFERENCE=1 -DDECIMAL_GLOBAL_ROUNDING=1 \
 -DDECIMAL_GLOBAL_ROUNDING_ACCESS_FUNCTIONS=1 -DDECIMAL_GLOBAL_EXCEPTION_FLAGS=1 -DDECIMAL_GLOBAL_EXCEPTION_FLAGS_ACCESS_FUNCTIONS=1 \
 -D_WCHAR_T_DEFINED=1 -DVERSION=\"1.5.4\" -DVERSION_PLATFORM=\"Web\" -Wno-everything"
CORE="shell_spool core_main core_commands1 core_commands2 core_commands3 core_commands4 core_commands5 core_commands6 core_commands7
 core_commands8 core_commands9 core_commandsa core_display core_equations core_globals core_helpers core_keydown core_linalg1 core_linalg2
 core_math1 core_math2 core_parser core_phloat core_sto_rcl core_tables core_variables"
OBJS=""
for f in $CORE; do
  clang++ $CFLAGS -fno-exceptions -fno-rtti -include calc/noexcept.h -I$P42/common -c $P42/common/$f.cc -o $OUT/obj/$f.o &
  OBJS="$OBJS $OUT/obj/$f.o"
done
clang++ $CFLAGS -fno-exceptions -fno-rtti -I$P42/common -c calc/web_shell.cc -o $OUT/obj/web_shell.o &
clang $CFLAGS -c calc/cxa_stub.c -o $OUT/obj/cxa_stub.o &
wait
clang++ $CFLAGS -mexec-model=reactor -o $OUT/plus42.wasm $OBJS $OUT/obj/web_shell.o $OUT/obj/cxa_stub.o $BID \
  -lc++abi -lwasi-emulated-signal -Wl,--allow-undefined-file=calc/js_imports.txt -Wl,--strip-all
ls -la $OUT/plus42.wasm
