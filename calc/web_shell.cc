/*****************************************************************************
 * Browser shell for the Plus42 core (DM42EncoderDecoder calculator)
 * Copyright (C) 2026 Rudi Bjørn Rasmussen
 *
 * The Plus42 core is Copyright (C) 2004-2026 Thomas Okken and is used
 * unchanged, under the GNU General Public License, version 2.
 *
 * This program is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License, version 2,
 * as published by the Free Software Foundation.
 *
 * This file implements the shell_*() callbacks that the core needs, by
 * calling into JavaScript, and exports a few p42_*() functions that the
 * page calls to drive the core.
 *****************************************************************************/

#include <stdlib.h>
#include <string.h>
#include "shell.h"
#include "core_main.h"
#include "core_variables.h"
#include "core_phloat.h"

#define JS(name) __attribute__((import_module("env"), import_name(#name)))
#define EXPORT(name) __attribute__((export_name(#name)))

extern "C" {
JS(js_blitter) void js_blitter(const char *bits, int bpl, int x, int y, int w, int h);
JS(js_beeper) void js_beeper(int tone);
JS(js_annunciators) void js_annunciators(int updn, int shf, int prt, int run, int g, int rad);
JS(js_now) double js_now();
JS(js_request_timeout3) void js_request_timeout3(int delay);
JS(js_request_display_size) void js_request_display_size(int rows, int cols);
JS(js_time_date) void js_time_date(uint4 *time, uint4 *date, int *weekday);
JS(js_message) void js_message(const char *msg);
JS(js_powerdown) void js_powerdown();
JS(js_print) void js_print(const char *text, int length);
JS(js_set_skin_mode) void js_set_skin_mode(int mode);
JS(js_grmod) void js_grmod(int value);
}

static double slice_start;

// ---- callbacks required by the core (see shell.h) ----
const char *shell_platform() { return "1.5.4 Web"; }
void shell_blitter(const char *bits, int bpl, int x, int y, int w, int h) { js_blitter(bits, bpl, x, y, w, h); }
void shell_beeper(int tone) { js_beeper(tone); }
void shell_annunciators(int updn, int shf, int prt, int run, int g, int rad) { js_annunciators(updn, shf, prt, run, g, rad); }
// DM42 mode: on a DM42, storing 3 in the variable GrMod switches the screen to 400 x 240 pixels
// for graphics (2: 200 x 120), and 0 switches it back (1 means 0, as in the DM42 manual). Plus42 has no GrMod, so in DM42 mode the shell
// watches it: the core calls shell_wants_cpu() after every program line, and when GrMod has
// changed the shell hands control back to the page at once, which switches the display before
// the next line runs. (Nothing in the Plus42 core is changed.)
static bool grmod_watch = false;
static int grmod_last = -1;
static int read_grmod() {
    vartype *v = recall_var("GrMod", 5);
    if (v == NULL || v->type != TYPE_REAL) return -1;
    return (int) to_double(((vartype_real *) v)->x);
}
static bool grmod_changed() {
    if (!grmod_watch) return false;
    int g = read_grmod();
    if (g == grmod_last) return false;
    grmod_last = g;
    js_grmod(g);
    return true;
}
// Give the CPU back to the browser every ~30 ms while a program runs, or at once when GrMod changed.
bool shell_wants_cpu() { return grmod_changed() || js_now() - slice_start > 30; }
void shell_delay(int duration) { (void) duration; }
void shell_request_timeout3(int delay) { js_request_timeout3(delay); }
void shell_request_display_size(int rows, int cols) { js_request_display_size(rows, cols); }
uint8 shell_get_mem() { return 64 * 1024 * 1024; }
bool shell_low_battery() { return false; }
void shell_powerdown() { js_powerdown(); }
int8 shell_random_seed() { return (int8) js_now(); }
uint4 shell_milliseconds() { return (uint4) (unsigned long long) js_now(); }
const char *shell_number_format() { return "."; }
void shell_set_skin_mode(int mode) { js_set_skin_mode(mode); }
int shell_date_format() { return 1; }
bool shell_clk24() { return true; }
void shell_print(const char *text, int length, const char *bits, int bpl, int x, int y, int w, int h) {
    (void) bits; (void) bpl; (void) x; (void) y; (void) w; (void) h;
    js_print(text, length);
}
void shell_get_time_date(uint4 *time, uint4 *date, int *weekday) { js_time_date(time, date, weekday); }
void shell_message(const char *message) { js_message(message); }
void shell_log(const char *message) { js_message(message); }

// ---- functions the page calls ----
// Key results are packed: bit 0 = keep running, bit 1 = enqueued, bits 2-3 = repeat.
static int pack(bool keep_running, bool enqueued, int repeat) {
    return (keep_running ? 1 : 0) | (enqueued ? 2 : 0) | (repeat << 2);
}
extern "C" {
EXPORT(p42_malloc) void *p42_malloc(int n) { return malloc(n); }
EXPORT(p42_free) void p42_free(void *p) { free(p); }
// Returns rows << 8 | cols as chosen by the core (from the state file, if any).
EXPORT(p42_init) int p42_init(int rows, int cols, const char *state_file) {
    core_init(&rows, &cols, state_file && *state_file ? state_file : NULL);
    return (rows << 8) | cols;
}
EXPORT(p42_repaint) void p42_repaint(int rows, int cols, int flags) { core_repaint_display(rows, cols, flags); }
EXPORT(p42_powercycle) int p42_powercycle() { slice_start = js_now(); return core_powercycle(); }
EXPORT(p42_keydown) int p42_keydown(int key) {
    bool enq = false; int rep = 0;
    slice_start = js_now();
    bool kr = core_keydown(key, &enq, &rep);
    return pack(kr, enq, rep);
}
// type: 0 = built-in command name, 2 = ALPHA character (see core_keydown_command)
EXPORT(p42_keydown_command) int p42_keydown_command(const char *name, int type) {
    bool enq = false; int rep = 0;
    slice_start = js_now();
    bool kr = core_keydown_command(name, type, &enq, &rep);
    return pack(kr, enq, rep);
}
EXPORT(p42_keyup) int p42_keyup() { slice_start = js_now(); return core_keyup(); }
EXPORT(p42_repeat) int p42_repeat() { return core_repeat(); }
EXPORT(p42_keytimeout1) void p42_keytimeout1() { core_keytimeout1(); }
EXPORT(p42_keytimeout2) void p42_keytimeout2() { core_keytimeout2(); }
EXPORT(p42_timeout3) int p42_timeout3(int repaint) { slice_start = js_now(); return core_timeout3(repaint != 0); }
EXPORT(p42_menu) int p42_menu() { return core_menu(); }
// A program is running or waiting in GETKEY (saving the state would stop it).
EXPORT(p42_running) int p42_running() { return program_running(); }
EXPORT(p42_alpha_menu) int p42_alpha_menu() { return core_alpha_menu(); }
EXPORT(p42_import) void p42_import(const char *raw_file) { core_import_programs(0, raw_file); }
EXPORT(p42_save_state) void p42_save_state(const char *state_file) { core_save_state(state_file); }
EXPORT(p42_cleanup) void p42_cleanup() { core_cleanup(); }
EXPORT(p42_copy) char *p42_copy() { return core_copy(); }
EXPORT(p42_paste) void p42_paste(const char *s) { core_paste(s); }
// DM42 mode on or off. On: GrMod is created (= 0) if it does not exist, as on a DM42, where it
// always exists, and then watched. Returns its value (-1: watching off and no GrMod).
EXPORT(p42_dm42_mode) int p42_dm42_mode(int on) {
    grmod_watch = on != 0;
    if (grmod_watch && read_grmod() < 0) {
        vartype *v = new_real(0);
        if (v != NULL) store_var("GrMod", 5, v);
    }
    grmod_last = read_grmod();
    return grmod_last;
}
// Set GrMod (DM42 mode): 0 gives the normal display back, e.g. at start or after a graphics program
// was stopped with EXIT before it could reset it. The page calls this only while no program runs.
EXPORT(p42_grmod_set) int p42_grmod_set(int value) {
    vartype *v = new_real(value);
    if (v != NULL) store_var("GrMod", 5, v);
    grmod_changed();
    return read_grmod();
}
// Check GrMod after a key (calls js_grmod if it changed).
EXPORT(p42_grmod_check) void p42_grmod_check() { grmod_changed(); }
}

