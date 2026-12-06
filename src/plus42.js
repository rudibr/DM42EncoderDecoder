// Browser shell for the Plus42 core (plus42.wasm): a tiny in-memory file system for
// the core's state and program files, the shell_*() callbacks, and the key/timer
// loop, following the structure of Plus42's own GTK shell.
// Copyright (C) 2026 Rudi Bjørn Rasmussen. Plus42 core (C) 2004-2026 Thomas Okken.
// SPDX-License-Identifier: GPL-2.0-only
(function (root) {
  'use strict';
  const STATE = '/state.p42', IMPORT = '/import.raw';

  // ---- minimal WASI: one pre-opened directory "/" holding in-memory files ----
  function makeWasi(files, getMem, log) {
    const fds = new Map(); let nextFd = 4;
    const u8 = () => new Uint8Array(getMem().buffer), dv = () => new DataView(getMem().buffer);
    const str = (p, n) => new TextDecoder().decode(u8().slice(p, p + n));
    const norm = p => '/' + p.replace(/^\.?\/+/, '');
    const grow = (f, need) => { if (need > f.data.length) { const d = new Uint8Array(Math.max(need, f.data.length * 2, 1024)); d.set(f.data.subarray(0, f.size)); f.data = d; } };
    return {
      fd_prestat_get(fd, buf) { if (fd !== 3) return 8; dv().setUint8(buf, 0); dv().setUint32(buf + 4, 1, true); return 0; },
      fd_prestat_dir_name(fd, p, n) { if (fd !== 3) return 8; u8()[p] = 47; return 0; },
      fd_fdstat_get(fd, buf) {
        const d = dv(); d.setUint8(buf, fd === 3 ? 3 : fd < 3 ? 2 : 4); d.setUint16(buf + 2, 0, true);
        d.setBigUint64(buf + 8, 0xffffffffn, true); d.setBigUint64(buf + 16, 0xffffffffn, true); return 0;
      },
      fd_fdstat_set_flags() { return 0; },
      path_open(dirfd, dirflags, p, n, oflags, rb, ri, fdflags, out) {
        const name = norm(str(p, n));
        let f = files.get(name);
        if (!f) { if (!(oflags & 1)) return 44; f = { data: new Uint8Array(0), size: 0 }; files.set(name, f); }
        else if (oflags & 4) return 20;
        if (oflags & 8) f.size = 0;
        const fd = nextFd++; fds.set(fd, { f, pos: (fdflags & 1) ? f.size : 0, append: !!(fdflags & 1) });
        dv().setUint32(out, fd, true); return 0;
      },
      fd_read(fd, iovs, cnt, nread) {
        const h = fds.get(fd); if (!h) return 8;
        const d = dv(), m = u8(); let total = 0;
        for (let i = 0; i < cnt; i++) {
          const ptr = d.getUint32(iovs + i * 8, true), len = d.getUint32(iovs + i * 8 + 4, true);
          const k = Math.max(0, Math.min(len, h.f.size - h.pos));
          m.set(h.f.data.subarray(h.pos, h.pos + k), ptr); h.pos += k; total += k; if (k < len) break;
        }
        d.setUint32(nread, total, true); return 0;
      },
      fd_write(fd, iovs, cnt, nwritten) {
        const d = dv(), m = u8(); let total = 0;
        for (let i = 0; i < cnt; i++) {
          const ptr = d.getUint32(iovs + i * 8, true), len = d.getUint32(iovs + i * 8 + 4, true);
          if (fd === 1 || fd === 2) log(new TextDecoder().decode(m.slice(ptr, ptr + len)));
          else {
            const h = fds.get(fd); if (!h) return 8;
            if (h.append) h.pos = h.f.size;
            grow(h.f, h.pos + len); h.f.data.set(m.subarray(ptr, ptr + len), h.pos); h.pos += len; h.f.size = Math.max(h.f.size, h.pos);
          }
          total += len;
        }
        d.setUint32(nwritten, total, true); return 0;
      },
      fd_seek(fd, off, whence, out) {
        const h = fds.get(fd); if (!h) return 8;
        const o = Number(off), base = whence === 0 ? 0 : whence === 1 ? h.pos : h.f.size;
        h.pos = Math.max(0, base + o); dv().setBigUint64(out, BigInt(h.pos), true); return 0;
      },
      fd_close(fd) { fds.delete(fd); return 0; },
      path_unlink_file(dirfd, p, n) { return files.delete(norm(str(p, n))) ? 0 : 44; },
      path_rename(fd1, p1, n1, fd2, p2, n2) { const a = norm(str(p1, n1)), f = files.get(a); if (!f) return 44; files.delete(a); files.set(norm(str(p2, n2)), f); return 0; },
      path_remove_directory() { return 44; },
      proc_exit(code) { throw new Error('Plus42 exited with code ' + code); },
    };
  }

  // ---- the calculator ----
  // opts: { wasm: ArrayBuffer|Module, onDisplay(bits, w, h), onAnnunciators(state), onBeep(tone),
  //         onSizeRequest(rows, cols), onPrint(text), onMessage(text), onPowerdown(), loadState(), saveState(bytes) }
  async function createPlus42(opts) {
    const files = new Map();
    let mem = null, X = null;
    let disp = { rows: 0, cols: 0, w: 0, h: 0, bits: null };
    const ann = { updn: 0, shf: 0, prt: 0, run: 0, g: 0, rad: 0 };
    const cstr = s => { const b = new TextEncoder().encode(s + '\0'); const p = X.p42_malloc(b.length); new Uint8Array(mem.buffer).set(b, p); return p; };
    const withStr = (s, fn) => { const p = cstr(s); try { return fn(p); } finally { X.p42_free(p); } };
    const timers = { key: 0, t3: 0, run: 0, save: 0 };
    let enqueued = false, keyDown = false, grmodPending = null, dm42 = false, stopped = false;
    // GrMod changes are reported from inside the core; act on them only after it has returned
    const flush = () => { if (grmodPending !== null) { const v = grmodPending; grmodPending = null; opts.onGrMod && opts.onGrMod(v); } };

    const env = {
      js_blitter(bits, bpl, x, y, w, h) {
        if (!disp.bits) return;
        const m = new Uint8Array(mem.buffer);
        for (let r = y; r < y + h && r < disp.h; r++)
          for (let c = x; c < x + w && c < disp.w; c++)
            disp.bits[r * disp.w + c] = (m[bits + r * bpl + (c >> 3)] >> (c & 7)) & 1;
        opts.onDisplay && opts.onDisplay(disp.bits, disp.w, disp.h);
      },
      js_beeper: t => opts.onBeep && opts.onBeep(t),
      js_annunciators(updn, shf, prt, run, g, rad) {
        const v = { updn, shf, prt, run, g, rad };
        for (const k in v) if (v[k] !== -1) ann[k] = v[k];
        opts.onAnnunciators && opts.onAnnunciators({ ...ann });
      },
      js_now: () => performance.now(),
      js_request_timeout3(delay) { clearTimeout(timers.t3); timers.t3 = setTimeout(() => { timers.t3 = 0; if (stopped) return; const r = X.p42_timeout3(1); flush(); if (r) run(); }, delay); },
      js_request_display_size(rows, cols) { if (opts.onSizeRequest) setTimeout(() => opts.onSizeRequest(rows, cols), 0); },
      js_time_date(tp, dp, wp) {
        const d = new Date(), v = new DataView(mem.buffer);
        v.setUint32(tp, ((d.getHours() * 100 + d.getMinutes()) * 100 + d.getSeconds()) * 100 + Math.floor(d.getMilliseconds() / 10), true);
        v.setUint32(dp, (d.getFullYear() * 100 + d.getMonth() + 1) * 100 + d.getDate(), true);
        v.setInt32(wp, d.getDay(), true);
      },
      js_message: p => opts.onMessage && opts.onMessage(cstrAt(p)),
      js_powerdown: () => opts.onPowerdown && opts.onPowerdown(),
      js_print: (p, n) => opts.onPrint && opts.onPrint(new TextDecoder('latin1').decode(new Uint8Array(mem.buffer, p, n).slice())),
      js_set_skin_mode: () => {},
      js_grmod: v => { grmodPending = v; },
    };
    const cstrAt = p => { const m = new Uint8Array(mem.buffer); let e = p; while (m[e]) e++; return new TextDecoder().decode(m.slice(p, e)); };
    const wasi = makeWasi(files, () => mem, s => console.log('[plus42]', s));
    const mod = opts.wasm instanceof WebAssembly.Module ? opts.wasm : await WebAssembly.compile(opts.wasm);
    const inst = await WebAssembly.instantiate(mod, { env, wasi_snapshot_preview1: wasi });
    X = inst.exports; mem = X.memory; X._initialize();

    // ---- program execution: keep calling the core while it wants the CPU ----
    function run() {
      if (timers.run) return;
      const step = () => {
        timers.run = 0;
        if (stopped) return;
        const r = X.p42_keydown(0); flush();
        if (r & 1) timers.run = setTimeout(step, 0);
      };
      timers.run = setTimeout(step, 0);
    }
    function afterKey(r) {
      if (dm42) X.p42_grmod_check();
      flush();
      enqueued = !!(r & 2);
      const repeat = r >> 2;
      clearTimeout(timers.key); timers.key = 0;
      if (r & 1) run();
      else if (repeat) timers.key = setTimeout(repeater, repeat === 1 ? 1000 : 500);
      else if (!enqueued) timers.key = setTimeout(timeout1, 250);
    }
    function repeater() { const rp = X.p42_repeat(); timers.key = rp ? setTimeout(repeater, rp === 1 ? 200 : rp === 2 ? 100 : 500) : setTimeout(timeout1, 250); }
    function timeout1() { if (keyDown) { X.p42_keytimeout1(); timers.key = setTimeout(timeout2, 1750); } else timers.key = 0; }
    function timeout2() { if (keyDown) X.p42_keytimeout2(); timers.key = 0; }
    function cancelT3(key) {
      if (timers.t3 && key !== 28) { clearTimeout(timers.t3); timers.t3 = 0; X.p42_timeout3(0); }
    }
    function scheduleSave() { if (stopped) return; clearTimeout(timers.save); timers.save = setTimeout(save, 1500); }

    // key: 1..37 (HP-42S key codes), or { cmd: 'SIN' } / { cmd, alpha: 'Σ' } for keys defined by command name
    function keydown(key) {
      if (keyDown) keyup();
      keyDown = true;
      cancelT3(typeof key === 'number' ? key : 0);
      let r;
      if (typeof key === 'number') r = X.p42_keydown(key);
      else if (key.alpha !== undefined && X.p42_alpha_menu() === 1) r = withStr(key.alpha, p => X.p42_keydown_command(p, 2));
      else r = withStr(key.cmd, p => X.p42_keydown_command(p, 0));
      afterKey(r);
    }
    function keyup() {
      if (!keyDown) return;
      keyDown = false;
      clearTimeout(timers.key); timers.key = 0;
      const kr = !enqueued && X.p42_keyup();
      if (dm42) X.p42_grmod_check();
      flush();
      if (kr) run();
      scheduleSave();
    }
    function save() {
      if (stopped) return;
      // core_save_state() ends a running program, also one waiting in GETKEY: save once it has stopped
      if (X.p42_running()) { scheduleSave(); return; }
      try {
        withStr(STATE, p => X.p42_save_state(p));
        const f = files.get(STATE);
        if (f && opts.saveState) opts.saveState(f.data.slice(0, f.size));
      } catch (e) { console.warn('Plus42: could not save state', e); }
    }
    function setSize(rows, cols, flags) {
      disp = { rows, cols, w: cols * 6 - 1, h: rows * 8, bits: new Uint8Array((cols * 6 - 1) * rows * 8) };
      X.p42_repaint(rows, cols, flags);
    }
    // program bytes (a .raw file) into the calculator's memory
    function importRaw(bytes) {
      files.set(IMPORT, { data: Uint8Array.from(bytes), size: bytes.length });
      withStr(IMPORT, p => X.p42_import(p));
      files.delete(IMPORT);
      X.p42_repaint(disp.rows, disp.cols, opts.flags || 0);
      scheduleSave();
    }
    function reset(rows, cols) {
      X.p42_cleanup();
      const rc = X.p42_init(rows, cols, 0);
      setSize(rc >> 8, rc & 255, opts.flags || 0);
      X.p42_powercycle();
      save();
    }

    // ---- start: from the saved state if there is one ----
    const saved = opts.loadState && opts.loadState();
    let rows = opts.rows, cols = opts.cols;
    if (saved && saved.length) files.set(STATE, { data: saved, size: saved.length });
    const rc = saved && saved.length ? withStr(STATE, p => X.p42_init(rows, cols, p)) : X.p42_init(rows, cols, 0);
    if (opts.forceSize) setSize(rows, cols, opts.flags || 0); else setSize(rc >> 8, rc & 255, opts.flags || 0);
    if (X.p42_powercycle()) run();

    return {
      keydown, keyup, importRaw, save, reset,
      // stop for good (another window takes over the calculator): no more timers, saves or display updates
      stop: () => { stopped = true; for (const k in timers) { clearTimeout(timers[k]); timers[k] = 0; } opts.onDisplay = opts.onAnnunciators = null; },
      running: () => !!X.p42_running(),
      resize: (r, c) => { setSize(r, c, opts.flags || 0); scheduleSave(); },
      size: () => ({ rows: disp.rows, cols: disp.cols, w: disp.w, h: disp.h }),
      menu: () => !!X.p42_menu(), alphaMenu: () => X.p42_alpha_menu(),
      // null while a program runs or waits in GETKEY: core_copy() would stop it
      copy: () => { if (X.p42_running()) return null; const p = X.p42_copy(); if (!p) return ''; const s = cstrAt(p); X.p42_free(p); return s; },
      paste: s => { withStr(s, p => X.p42_paste(p)); scheduleSave(); },
      annunciators: () => ({ ...ann }),
      // DM42 mode: follow the GrMod variable (created if missing); onGrMod(value) is called whenever it changes.
      // Returns GrMod's value now (-1: none).
      dm42Mode: on => { dm42 = !!on; return X.p42_dm42_mode(on ? 1 : 0); },
      // set GrMod (not while a program runs); the display follows through onGrMod
      setGrMod: v => { if (X.p42_running()) return -1; const r = X.p42_grmod_set(v); flush(); scheduleSave(); return r; },
    };
  }
  root.createPlus42 = createPlus42;
  if (typeof module !== 'undefined') module.exports = { createPlus42 };
})(typeof window !== 'undefined' ? window : globalThis);
