// Pump.fun 6H Paper Sprint (Dec 16), entry e12.
//
// Board server 2026-12-17 11:44Z: e6 kita rank 10
// persis di cutoff paid10, +85,508 SOL. Rank 11 di
// +74,140 SOL, buffer +11,368 SOL, n=3044. Cutoff
// itu bergerak naik tiap entry baru masuk di atasnya,
// jadi duduk persis di garis paid10 bukan posisi
// aman: satu entry lawan di atas 85,508 dan e6 jatuh
// keluar paid. e8+e9 check 16/0 antre waiter reset
// 18 Des, e10+e11 check 16/0 hold manual sesudah
// board e8/e9 keluar. Force_Last: submit menggantikan
// entry live, jadi urutan submit keputusan parent.
// e8 sampai e11 belum ada di board = belum terbukti,
// bukan kandidat. e12 juga belum terbukti sampai
// disubmit dan digrade server.
//
// Satu perubahan metode dari e11: stop early-regime
// 0,66 -> 0,68 dari cost. Early regime (equity di
// bawah 21 atau 33.585 slot pertama) menutup hampir
// seluruh window final 6h yang fresh, jadi stop ini
// yang bekerja di final, bukan stop late 0,62.
// Posisi yang jatuh ke 68% cost di fase awal dipotong
// di situ, slot dan kasnya balik ke seed ladder dan
// lane momentum selagi window masih panjang, bukan
// menunggu jatuh ke 66% atau pulih sendiri. Bentuk
// e11 dipertahankan penuh: budget sniper 12 trip,
// exit lane kecil 3 chunk, seed floor 2,8 SOL,
// breadth banyak mint dan compounding ladder tidak
// disentuh. Screen lokal (alat iterasi saja, bukan
// bukti board, bukan gap, bukan prediksi rank):
// dev 8-key mean +89,583 lawan e11 +89,287, official
// +90,611 lawan +88,461, fills/mints 1.187/49 lawan
// 1.192/49, drawdown 0,134 lawan 0,159. Biayanya
// dinyatakan apa adanya di AUDIT.md: worst key turun
// 88,221 -> 86,442 dan rolling median campur turun
// tipis. Plateau: 0,68 dan 0,69 identik di screen,
// 0,70/0,71 mean dalam 0,03; 0,67 tidak berubah dari
// e11. Angka pastinya hanya terbukti sesudah submit.
//
// File ini wiring saja. Semua keputusan trading di
// strategy.ts; di sini strategy diserahkan ke shim
// SDK kit di vendor/makefun-bot.ts.
//
// Syarat harness: modal paper 10 SOL, maks 5 posisi
// terbuka, buy maks 1% reserve SOL asli coin per
// batch, maks 16 order per batch, latensi fill 2
// slot, guardrail 20 coin round-trip dan drawdown
// maks 50%. Tidak ada baca clock, env, random, atau
// network di entry ini.

import { runBot } from './vendor/makefun-bot.ts';
import { createStrategy } from './strategy.ts';

// Cap kit 16 order per batch. Strategy sudah
// menegakkannya sendiri; guard wiring ini memotong
// kelebihan apa pun secara deterministik (16 pertama,
// urutan dipertahankan) supaya edit strategy kelak
// tidak menembus cap dan kehilangan satu batch utuh.
const strategy = createStrategy();
await runBot({
  onBatch: (state, batch) => strategy(state, batch).slice(0, 16),
});
