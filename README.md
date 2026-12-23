# Ocean Portfolio 3D (Astro + Three.js + GSAP)

Portofolio 3D interaktif bertema lautan yang dibangun ringan tanpa file model `.glb`/HDR/MP3 eksternal. Seluruh aset (jembatan kayu dermaga, mercusuar, perahu, kucing oranye, ikan hero, terumbu karang, hutan kelp, bangkai kapal, reruntuhan marmer, kawanan ikan, pari manta, penyu, ubur-ubur, shader air/Snell's window, kaustik, dan audio laut prosedural) dibuat secara prosedural dan dikompilasi di awal saat preloader agar eksplorasi mulus tanpa loading tambahan.

## Alur pengalaman

Tekan Enter atau pilih **Mulai menyelam** untuk memulai perjalanan di dermaga. Tombol CV di halaman awal membuka versi teks. Peta memiliki dua skala. Laguna menampilkan titik portofolio dengan navigasi otomatis. Samudra menyediakan perjalanan cepat ke perairan lepas, goa, badai dan rangka paus.

- **Menu → Balap** memuat lintasan, papan peringkat dan pintasan ekspedisi. Arus mengatur arah utama. Gunakan A dan D untuk bergeser, W untuk mempercepat dan Shift untuk dash. Gerbang hijau menambah laju dan pusaran merah memperlambat. Saat mencoba tong mesiu, tahan W dan Shift dari titik kedatangan.
- **Menu → Rona** mengatur tiga warna, pola, pendar dan anting. Tampilan ikan dapat dipulihkan.
- **Menu → Misi** menampilkan delapan sasaran. Setiap tingkat memerlukan tambahan satu misi dan ambang XP. Untuk memilih spesies yang sudah terbuka, buka **Koleksi & simpan ikan**.
- **Vila pantai** dapat dicapai melalui ekspedisi atau dengan berenang ke daratan. Naik di dekat tangga dermaga dengan Space. Berjalan ke laut untuk kembali menjadi ikan.
- Kualitas turun otomatis bila laju gambar terus rendah. Memilih kualitas secara manual menonaktifkan penyesuaian ini untuk sesi berjalan.

## Meninjau perubahan lokal

- [Catatan 33 tahap dan bukti uji](docs/RENCANA-LAUTAN.md) memisahkan perubahan yang sudah tersedia dari target lanjutan.
- Jalur baca tersedia di `/cv/`, `/karya/`, `/publikasi/` dan `/en/`. Halaman ini dibangun dari JSON saat build. Pencarian proyek dapat dibagikan melalui parameter `?q=Laravel`.
- **Menu → Tur** menghubungkan gerbang, Gurindam, Nail Art, OneQR, paus dan profil. Tutup papan sebelum melanjutkan. **Menu → Foto** menyediakan JPEG dan enam foto sementara di memori tab.
- **Menu → Setelan** menampilkan rasio gambar dalam piksel, FPS dan pilihan kualitas manual atau otomatis. Pilihan tema kayu juga dipakai pada halaman bacaan.
- **Menu → Evolusi** menyediakan berkas cadangan tanpa nomor telepon. Berkas hanya memuat progres karakter. Simpan foto dan catatan balap secara terpisah.

## Kontrol

| Aksi | Tombol |
|---|---|
| Adegan intro di dermaga | Enter / tombol *Mulai menyelam* |
| Berenang maju / mundur / belok | `WASD` atau `Arrow Keys` (Mobile: Joystick) |
| Naik / lompat keluar permukaan | `Space` |
| Menyelam lebih dalam | `Q` / `Ctrl` / `X` |
| Dash / berenang cepat | `Shift` |
| Putar kamera | Klik & seret mouse |
| Zoom kamera (3P) | Scroll wheel |
| Ganti kamera 3P ↔ POV Ikan | `C` |
| Buka monumen terdekat | `E` / `Enter` atau klik objek 3D |
| Suara laut On/Off | `M` |
| Berenang otomatis ke zona | Pilih zona di menu atau titik pada peta Laguna |

## Halaman Admin (`/admin`)

- Kelola **Profil** (nama, bio, warna ikan, nama kucing), **Proyek**, **Pengalaman**, **Kepanitiaan**, **Publikasi**, **Pendidikan**, **Prestasi**, **Keahlian**, **Media Sosial** (Instagram, LinkedIn, GitHub, Email, dll.), dan **Pengaturan**.
- Kode akses bawaan: **`laut2026`** (dapat diubah di tab *Data & Pengaturan*).
- **Catatan Keamanan Jujur**: Kode akses `/admin` adalah pengunci sisi-klien untuk kemudahan demo pada build statis (`output: 'static'`), **bukan** autentikasi server kriptografis.
- **Penyimpanan**:
  - Otomatis tersimpan ke `localStorage` browser dan langsung muncul di dunia 3D (termasuk sinkronisasi antar-tab!).
  - Saat berjalan dengan `npm run dev`, tersedia tombol **Simpan ke Disk (Dev)** yang menulis langsung ke `src/data/portfolio.json` lewat middleware lokal `/__admin-save` (hanya aktif saat mode dev dan dibatasi untuk localhost).
  - Untuk deploy statis permanen, gunakan tombol **Ekspor JSON** lalu ganti isi `src/data/portfolio.json`.

## Perintah

```bash
npm install
npm run dev      # Jalankan mode pengembangan (termasuk Simpan ke Disk)
npm run build    # Build produksi statis ke folder dist/
npm run preview  # Pratinjau hasil build produksi
npx tsc --noEmit # Pengecekan tipe TypeScript
```

## Penyimpanan dan peringkat

Secara bawaan, progres, catatan waktu dan profil WA disimpan di browser. Perangkat bersama dapat membuka data lokal itu. Profil aktif dan cadangan bernomor WA terpisah. Gunakan **Simpan Ikan** untuk memperbarui cadangan lokal.

Untuk mengaktifkan fungsi Vercel `/api/ocean`, sediakan Redis Upstash dan atur variabel berikut di lingkungan deployment.

| Variabel | Penggunaan |
|---|---|
| `UPSTASH_REDIS_REST_URL` | URL REST privat untuk fungsi server |
| `UPSTASH_REDIS_REST_TOKEN` | Token baca dan tulis khusus server |
| `OCEAN_SECRET` | Kunci acak khusus server sepanjang minimal 32 karakter. Perubahan kunci memutus akses ke cadangan sebelumnya. |
| `PUBLIC_OCEAN_SYNC` | Nilai `1` saat build untuk menampilkan opsi sinkronisasi dan mengaktifkan permintaan ke fungsi |

Fungsi server berjalan di Vercel. Preview statis Astro hanya melayani situs. Uji lokal adapter Redis dengan `node --test tests/ocean.test.js`. Komunikasi browser ke server menggunakan endpoint pada origin yang sama.

Cadangan lintas perangkat dibuat dan dipulihkan lewat tab evolusi dengan nomor WA dan frasa rahasia minimal 12 karakter. Nomor dan frasa diproses untuk membuat kunci lookup HMAC di server. Nilai Redis hanya berisi spesies, XP, jumlah koin, warna dan aksesori, misi, serta daftar zona. Masa simpan satu tahun sejak penulisan terakhir. Fitur ini tidak memverifikasi kepemilikan nomor melalui WhatsApp. Daftar spesies yang ditemukan tetap lokal.

Nama balap boleh dikosongkan agar putaran hanya disimpan di perangkat. Peringkat global menampilkan nama publik, kode negara, waktu dan spesies. Waktu dihitung di klien dan memiliki validasi format serta rentang di server. Gunakan untuk permainan kasual. Permintaan dibatasi 20 per menit per alamat jaringan. Jika server tidak dapat dihubungi, catatan waktu tetap tersedia secara lokal.
