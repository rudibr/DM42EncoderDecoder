# The calculator: Plus42 for the browser

`plus42.wasm` (next to `DM42EncoderDecoder.html`) is the **Plus42** core by Thomas Okken
(https://thomasokken.com/plus42/, GPLv2, source: https://codeberg.org/thomasokken/plus42desktop),
compiled to WebAssembly **unchanged**, with the Intel Decimal Floating-Point Math Library 2.0u1
that ships with it (`decimal/IntelRDFPMathLib20U1.tar.gz`), so it computes exactly like Plus42's
decimal builds. Used with Thomas Okken's permission.

This folder holds the parts written for the browser:

| File | What it is |
|---|---|
| `web_shell.cc` | the `shell_*()` callbacks the core needs (display, beeper, timers…), calling into JavaScript, and the `p42_*()` functions the page calls |
| `noexcept.h` | lets the core build without C++ exceptions (it only uses them to catch out-of-memory) |
| `cxa_stub.c` | two exception symbols the WebAssembly C++ library refers to |
| `js_imports.txt` | the functions the page provides to the core |
| `build.sh` | the build |
| `../src/plus42.js` | the JavaScript side: a small in-memory file system, the key/timer loop and state saving |
| `../src/calc.js` | the calculator on the page: keyboard, 400 × 240 display, display sizes, Load program |

## Building (Ubuntu 24.04)

```
sudo apt install clang lld wasi-libc libc++-18-dev-wasm32 libc++abi-18-dev-wasm32 libclang-rt-18-dev-wasm32
# Plus42 source (master), unpacked in ../plus42desktop

# 1. The Intel library for wasm32 (as a generic 32-bit target)
tar xzf ../plus42desktop/decimal/IntelRDFPMathLib20U1.tar.gz && cd IntelRDFPMathLib20U1
patch -p0 < ../../plus42desktop/gtk/intel-lib-linux.patch
patch -p0 < ../../plus42desktop/gtk/intel-lib-unknown-32bit.patch
mkdir -p /tmp/wcc && printf '#!/bin/sh\nexec clang --target=wasm32-wasi -D_WASI_EMULATED_SIGNAL -Wno-everything "$@"\n' > /tmp/wcc/gcc && chmod +x /tmp/wcc/gcc
cd LIBRARY && PATH=/tmp/wcc:$PATH make CC=gcc AR_CMD="llvm-ar-18 rv" CALL_BY_REF=1 GLOBAL_RND=1 GLOBAL_FLAGS=1 UNCHANGED_BINARY_FLAGS=0
cd ../..

# 2. The core + browser shell
calc/build.sh ../plus42desktop IntelRDFPMathLib20U1/LIBRARY/libbid.a out && cp out/plus42.wasm .
```

Built from Plus42 1.5.4 (Codeberg master, December 2026).
