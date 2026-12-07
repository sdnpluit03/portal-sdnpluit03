# Portal SDN Pluit 03 - V2 (rilis R6.1: dashboard dan penguatan absensi)

Perilaku aplikasi SAMA PERSIS dengan versi sebelumnya. Yang berubah hanya susunan file.

## Struktur
- `index.html`  : kerangka halaman (HTML saja)
- `assets/app.css` : semua gaya tambahan dan gaya cetak
- `js/` : satu file per fitur, dimuat berurutan oleh `index.html`
  config -> core -> detail -> foto -> cetak-buku-induk -> user-admin -> pegawai -> rombel -> absensi -> navigasi -> nilai-cetak -> kunjungan -> csv -> main
- `CNAME` : app.sdnpluit03.com (jangan dihapus)

## Pengaturan Supabase
Hanya di `js/config.js`.
- `production` dipakai di app.sdnpluit03.com
- `staging` otomatis dipakai di beta.sdnpluit03.com / localhost (isi dulu URL dan publishable key proyek staging)
Di mode staging muncul strip merah "MODE STAGING".

## Cara pasang
Unggah SELURUH isi folder ini ke repo portal (timpa file lama, termasuk folder js dan assets).
Pembatalan: GitHub > Commits > pilih commit pasang ini > Revert.

## Menambah fitur
Buat file baru di `js/`, daftarkan di `index.html` sebelum `main.js`.
Naikkan angka `?v=` di index.html setiap rilis supaya browser memuat versi terbaru.
