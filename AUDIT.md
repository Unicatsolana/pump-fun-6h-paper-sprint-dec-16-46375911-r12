# Audit kualitas e12 lawan cutoff board, sebelum submit

- Bounty: u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911
- Deadline: 2026-12-18T06:50:00Z, paid 10, gratis
- Board server 2026-12-17 11:44Z (dari parent):
  - e6 kita rank 10 persis cutoff paid10:
    +85,508 SOL.
  - rank 11: +74,140 SOL. Buffer +11,368 SOL,
    n=3044.
  - Persis di garis paid10: cutoff naik tiap entry
    baru di atas 85,508, dan e6 keluar paid tanpa
    bergerak. Margin harus datang dari entry
    berikutnya.
- Antrean: e8+e9 check 16/0 waiter reset 18 Des,
  e10+e11 check 16/0 hold manual sesudah board
  e8/e9. Force_Last: submit menggantikan entry
  live, urutan keputusan parent. e8-e11 belum
  board = belum terbukti, bukan kandidat. e12
  sama, belum terbukti sampai digrade server.
- Bentuk e11 dipertahankan: 1.192 fills/49 mints
  lokal lawan e6 board 2.588/108, budget sniper
  12 trip, exit lane kecil 3 chunk, seed floor
  2,8 SOL, breadth banyak mint dan compounding
  ladder utuh. e12 bukan salinan: satu perubahan
  metode di bawah, dan strategy.ts ditulis di sesi
  builder ini lalu diverifikasi mereproduksi angka
  screen persis.

## Diagnosis dan satu perubahan metode dari e11

- Final window 6h fresh, 54.000 slot. Early regime
  (equity < 21 atau 33.585 slot pertama) menutup
  sebagian besar window, jadi stop early yang
  bekerja di final. Di fase itu satu slot terkunci
  di posisi jatuh = seperlima kapasitas breadth,
  kasnya tidak compounding di ladder.
- Perubahan: stop early 0,66 -> 0,68 cost. Posisi
  jatuh ke 68% dipotong di situ, slot dan kas balik
  ke seed berikutnya selagi window panjang. Stop
  late tetap 0,62, equity yang sudah compounding
  sanggup menahan dip lebih dalam.
- Plateau screen lokal: 0,68 dan 0,69 identik
  (mean +89,583), 0,70/0,71 mean +89,559, 0,67
  persis e11. Varian kondisional band yang sama
  (flow negatif, umur >200, bestMark <1,1, harga
  <85% peak, reserve <10) semua identik dengan
  0,68 polos, jadi aturan polos yang dikirim.
- Sekitar 60 varian lain discreen lawan e11 dan
  kalah atau no-op: bank fraksi/mark, skim
  ukuran/kadence/flow, trail, pyramid
  langkah/gate/flow, dip-add flow/band harga,
  seed fraksi/ukuran, breadth goal, momentum
  band/return, seed flow gate, reserve cap,
  promosi/ukuran probe-sniper, conviction, flow
  half-life, add cadence, breakeven lock, panjang
  early window, chunk lane utama, staged add,
  budget sniper 16 dan ekstensi sniper telat.
  Rincian TEST_RESULTS.md.

## Ukuran lawan cutoff, angka lokal hanya alat iterasi

- Dev 8-key mean lokal: e12 +89,583 SOL, e11
  +89,287, e10 +90,08. Di atas e11 sebesar 0,296,
  masih di bawah e10. Dinyatakan apa adanya.
- Official key lokal: e12 +90,611163, e11
  +88,461. Worst key lokal: e12 +86,442, e11
  +88,221. Di bawah e11 sebesar 1,779.
- Fills/mints lokal: e12 1.187/49 lawan e11
  1.192/49. Bentuk konsentrasi dipertahankan.
  Drawdown dev 0,134 lawan e11 0,159.
- Rolling 6h median lokal k11/22/33/44: e12
  3,21/2,41/3,09/2,80; e11 3,25/2,52/3,05/2,90.
  Campur turun tipis, pass guardrail sama
  12/11/12/12 dari 13, trips min 21.
- Deterministik: dua rerun file shipped identik
  +90,611163 SOL, 1.187 fills. Order ditolak
  harness 329, sekelas e11 (325).
- Caps kit: max_open_positions 5,
  max_order_bps_of_real_reserve 100,
  max_orders_per_batch 16, max_drawdown 0,5,
  min_distinct_mints 20; min_authored_coverage 0;
  env_secrets false; limits cpus 1, memory_mb 1024,
  pids 64, wall_budget_sec 1800. Entry tidak
  membaca clock/env/random/network, tidak ada
  secret, semua kode yang jalan ada di repo,
  stdlib saja lewat vendor shim kit. Parent wajib
  menjalankan check kit dan 0 failed sebelum
  submit.

## Vonis audit

- Angka lokal tidak membuktikan e12 di atas cutoff
  yang bergerak. Board e12 belum ada = belum
  terbukti, bukan kandidat menang. Lokal e12 di
  atas e11 di mean, official key, drawdown; di
  bawah e11 di worst key dan rolling median.
- Alasan e12 dibangun: e6 duduk persis di cutoff
  paid10 +85,508 dengan buffer 11,368 ke rank 11,
  dan antrean e8-e11 belum satu pun terbukti di
  board. e12 memberi antrean entry bentuk
  konsentrasi e11 dengan stop awal lebih ketat,
  margin mean lokal di atas e11 tanpa balik ke
  churn e6 (1.187 fills lawan 2.588 board e6).
  Di bawah Force_Last parent memilih urutan; e12
  layak sesudah e11, atau pengganti kalau board
  e8-e11 menunjukkan bentuk konsentrasi yang
  membayar dan worst-key depth bukan masalahnya.
- Risiko dinyatakan apa adanya: submit e12
  mengganti entry live. Kalau window fresh
  menghukum potong awal seperti worst key lokal,
  e12 kalah dari e11. Diam persis di cutoff juga
  kalah begitu cutoff naik. Yang tidak boleh:
  mengklaim e12 terbukti dari angka lokal.
- Check kit wajib 0 failed sebelum submit; gagal =
  perbaiki, tidak submit. Builder tidak submit,
  tidak membuat repo, tidak membaca kredensial,
  tidak mengedit state.json.
