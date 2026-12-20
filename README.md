# Ocean Portfolio 3D (Astro + Three.js + GSAP)

Portofolio 3D interaktif bertema lautan yang dibangun ringan tanpa file model `.glb`/HDR/MP3 eksternal. Seluruh aset (jembatan kayu dermaga, mercusuar, perahu, kucing oranye, ikan hero, terumbu karang, hutan kelp, bangkai kapal, reruntuhan marmer, kawanan ikan, pari manta, penyu, ubur-ubur, shader air/Snell's window, kaustik, dan audio laut prosedural) dibuat secara prosedural dan dikompilasi di awal saat preloader agar eksplorasi mulus tanpa loading tambahan.

## Alur Pengalaman

1. **Preloader Portal**: Layar grid blueprint gelap dengan cincin progres melingkar & jendela portal melingkar yang memperlihatkan dermaga kayu 3D langsung sebelum masuk; seluruh aset prosedural & shader GPU dikompilasi sekali di awal agar eksplorasi bebas hambatan.
2. **Intro Dermaga Kayu**: Kamu adalah seekor ikan yang terlempar di jembatan kayu dekat dermaga.
3. **Scroll & Serudukan Kucing Oranye (`GSAP ScrollTrigger`)**: Saat scroll (atau klik *Putar Otomatis*), si kucing oranye (**Oyen**) berjalan mendekat, mengintai, lalu menyerudukmu jatuh ke laut (`BYUR!`).
4. **Sadar & Berenang Bebas**: Penglihatan perlahan menjernih di bawah laut, lalu kendali penuh terbuka di peta samudra luas dengan 8 zona:
   - **Dermaga Kayu** (titik awal, Oyen tetap mengintip dari tepi jembatan)
   - **Gerbang Profil** (Tentang Saya)
   - **Taman Proyek** (Bangkai kapal & galeri karya dinamis)
   - **Terumbu Prestasi** (Gua kristal penghargaan)
   - **Hutan Pengalaman** (Hutan kelp raksasa)
   - **Reruntuhan Pendidikan** (Pilar marmer & tablet keilmuan)
   - **Teluk Sosial** (Instagram, LinkedIn, GitHub, Email, YouTube, X)
   - **Palung Keahlian** (Palung bioluminesens teknologi & stack)
5. **Mode Kamera Ganda**: Tekan **`C`** atau tombol kamera untuk beralih mulus antara **Tampak Ikan (3P)** dan **POV Ikan (1P)**.

## Kontrol

| Aksi | Tombol |
|---|---|
| Adegan intro di dermaga | Scroll / tombol *Putar Otomatis* |
| Berenang maju / mundur / belok | `WASD` atau `Arrow Keys` (Mobile: Joystick) |
| Naik / lompat keluar permukaan | `Space` |
| Menyelam lebih dalam | `Q` / `Ctrl` / `X` |
| Dash / berenang cepat | `Shift` |
| Putar kamera | Klik & seret mouse |
| Zoom kamera (3P) | Scroll wheel |
| Ganti kamera 3P ↔ POV Ikan | `C` |
| Buka monumen terdekat | `E` / `Enter` atau klik objek 3D |
| Suara laut On/Off | `M` |
| Berenang otomatis ke zona | Klik tombol zona di atas atau titik di Radar Sonar |

## Halaman Admin (`/admin`)

- Kelola **Profil** (nama, bio, warna ikan, nama kucing), **Proyek**, **Pengalaman**, **Pendidikan**, **Prestasi**, **Keahlian**, **Media Sosial** (Instagram, LinkedIn, GitHub, Email, dll.), dan **Pengaturan**.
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
