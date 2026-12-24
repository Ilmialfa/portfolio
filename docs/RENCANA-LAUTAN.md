# Lautan Ilmi · Catatan desain dan pengujian

**M. Ilmi Alfaridzi**  ·  33 tahap manual  ·  24 Desember 2026  ·  Dilanjutkan dari basis db84ac4

## Titik lanjut

Tahap 1–8 dikirim ke produksi berturut-turut melalui cbfead9, de32ea5, 1e831fd, db2d732, 70e8c09, 6ea02c1, c9475fc dan 44ca621. Rilis pertama membawa pekerjaan lokal yang sudah ada. Galeri awal mendokumentasikan pengujian sebelum koreksi. Gunakan catatan revisi di sini sebagai acuan terbaru.

### Koreksi tahap 1–8 setelah uji pengguna

- **Enter dan klik**. Penanda Riset, Sastra & Penulisan Ilmiah gagal dibuka dengan Enter pada uji awal. Sesudah menutup peta, tombol peta masih menerima Enter. Kini pemilihan menggunakan ID tombol penanda yang benar-benar terlihat, memblokir aksi bawaan kedua dan menghormati Tab, formulir serta dialog. Uji Chrome 1280 × 720 dan emulasi 390 × 844 memberi judul yang cocok lewat Enter, Enter numpad, Enter usai menutup peta dan klik. Papan riset juga memberi akses ke bacaan.
- **Hadiah**. Pemain tetap menjadi ikan yang dipilih saat syarat baru tercapai. Papan kecil di samping mengarahkan ke Koleksi dan bisa ditutup. Ikan lama yang belum memenuhi syarat kembali ke Ikan Badut dengan XP, koin dan misi tetap utuh. Dalam uji dua ukuran, 310 XP, 3 koin dan 2 misi belum cukup. Koin berikutnya membuka Kepe. Ikan Badut masih aktif, pari terkunci, lalu Kepe bertahan setelah dipilih dan halaman dimuat ulang.
- **Tantangan kumulatif**. Syarat misi unik, koin dan XP untuk Kepe adalah 2/4/320, Manta 3/8/550, Penyu 4/11/760, Lumba-lumba 5/14/950, Hiu 6/17/1150, Orca 7/20/1320 dan Paus Biru 8/24/1500. Tidak ada tantangan yang menghalangi akses CV atau karya.
- **Gerak**. Sirip memiliki 24 segmen untuk pemain dan 16 untuk pari pembawa publikasi. Pangkal memimpin ujung dengan jeda fase, tepi belakang memilin dan panjang mengikuti busur. Uji numerik 360 bingkai per model menghasilkan normal hingga dan selisih panjang di bawah 0,000001 unit. Pemeriksaan visual dilakukan saat meluncur dan akselerasi. Penyu juga memakai fase berkelanjutan. Dorongan dan hambatan air dihitung bersama, transisi kedalaman dibuat bertahap, lompatan diberi jeda dan ledakan mendorong menjauhi titik tumbukan.
- **Batas bukti**. Pengujian menggunakan Chrome di komputer dengan emulasi sentuh. Sensasi saat bermain di ponsel fisik dan keseimbangan tantangan jangka panjang masih perlu penilaian pemain. Sasaran visual Ultra HD diuji terpisah dari kemampuan menjaga laju bingkai.

## Catatan rilis per tahap

**Pembaruan 24 Desember 2026** · [Situs publik](https://ilmialfaridzi.my.id/) · [CV](https://ilmialfaridzi.my.id/cv/) · [Karya](https://ilmialfaridzi.my.id/karya/)

Setiap tahap dikirim terpisah dari cabang main. Dua koreksi atas laporan pemain masuk lebih awal daripada penguatan akhir tahap 29. Pemeriksaan TypeScript dan build statis menghasilkan 31 halaman setiap rilis. Konfirmasi Vercel menunjukkan hasil deploy. Hasil uji interaksi di bawah berasal dari pratinjau lokal dengan kebijakan konten produksi, kecuali jika disebut lain. Tidak ada jadwal atau agen otomatis yang menjalankan tahapan.

**01 · Pembuka dan terumbu · [cbfead9](https://github.com/Ilmialfa/portfolio/commit/cbfead9)**

Integrasi pekerjaan lokal, kilau bias cahaya, target villa disamakan dengan judul. Koreksi dff5c8d memisahkan koleksi dan ikan aktif.

Enam target villa × dua ukuran cocok. Uji ulang Enter biasa dan numpad pada papan Riset.

**02 · Gurita dan papan · [de32ea5](https://github.com/Ilmialfa/portfolio/commit/de32ea5)**

Tambah bintik kulit, pantulan tepi, kontur kepala serta sambungan kuningan.

Papan proyek terbuka. Judul dan kontrol dapat dibaca. Ketelitian genggaman masih perlu dinilai pada sudut samping.

**03 · Kayu malam · [1e831fd](https://github.com/Ilmialfa/portfolio/commit/1e831fd)**

Panel berwarna kayu tua dengan pencahayaan hangat dan area tekan lebih besar.

Tema malam tetap terbawa ke halaman Inggris pada kedua ukuran.

**04 · Dermaga dan Oyen · [db2d732](https://github.com/Ilmialfa/portfolio/commit/db2d732)**

Perhalus bulu, arah pandang, telinga, lonceng dan ekor. Pisahkan pintasan Proyek dan CV.

Enter dari pembuka melewati animasi sampai fase eksplorasi. Peninjauan lewat cuplikan pembuka dan lari.

**05 · CV · [70e8c09](https://github.com/Ilmialfa/portfolio/commit/70e8c09)**

Sediakan ringkasan jumlah karya, pengalaman, publikasi dan cetak ringkas.

Tautan 17 karya dan 8 publikasi tersedia. Cetak ringkas memuat tiga karya pilihan.

**06 · Kamera dan fisika · [6ea02c1](https://github.com/Ilmialfa/portfolio/commit/6ea02c1)**

Normalkan roda, pulihkan kamera lewat Home, redam pergantian arah dan batasi lompat berulang.

Uji berenang, akselerasi, perjalanan dan kamera di beberapa kedalaman. Respons tiap jenis tetikus belum diukur.

**07 · Hiu · [c9475fc](https://github.com/Ilmialfa/portfolio/commit/c9475fc)**

Tekukan tubuh meningkat menuju ekor, tambah detail moncong dan bahan kulit.

Tinjauan awal penampakan hiu, lintasan dan bayangan ada di galeri. Periksa lagi pada GPU ponsel.

**08 · Terumbu · [44ca621](https://github.com/Ilmialfa/portfolio/commit/44ca621)**

Beda warna menurut wilayah, tepian hangat dan arsiran karang meja.

Periksa cuplikan laguna. Uji foto 4K di tahap 27 menunjukkan detail pada satu bingkai.

**09 · Kualitas · [ff299db](https://github.com/Ilmialfa/portfolio/commit/ff299db)**

Batasi jumlah piksel sesuai kelas dan orientasi, tampilkan waktu bingkai, pertahankan pilihan manual.

Chrome Intel UHD 1280 × 720 kualitas tinggi. Rata-rata FPS laguna 83,6, berenang 77,3, kapal 80,1, badai 137,2 dan kembali 72,9. P95 waktu bingkai masing-masing 14,1, 20,8, 14,1, 7,4 dan 20,9 ms.

**10 · Katalog · [086642c](https://github.com/Ilmialfa/portfolio/commit/086642c)**

Pintasan teknologi, hapus pencarian dan tautan kembali yang mempertahankan kata kunci.

OneQR menghasilkan satu karya dan kembali dengan filter yang sama. Setelah reset ada 17. Laravel menghasilkan empat karya.

**11 · Gurindam · [c015507](https://github.com/Ilmialfa/portfolio/commit/c015507)**

Demonstrasi sebab dan akibat memakai dua habitat berkapasitas empat.

Tombol End pada slider menampilkan 8 ikan, masing-masing empat per terumbu. Contoh bersifat konseptual.

**12 · Nail Art · [f160cef](https://github.com/Ilmialfa/portfolio/commit/f160cef)**

Hubungkan warna desain dengan pratinjau dan ringkasan waktu pengelola.

Pilihan Laguna dan Mutiara mengubah ringkasan tanpa mengirim pemesanan.

**13 · OneQR · [99c5a1b](https://github.com/Ilmialfa/portfolio/commit/99c5a1b)**

Rekonsiliasi kehadiran, progres, dan nama yang belum hadir.

Terjadi kondisi reset ketika centang kosong tetapi teks masih 1. Diperbaiki pada tahap 33. Uji ulang memastikan 0 dari 3 pada kedua ukuran.

**14 · Riwayat · [e6f9a16](https://github.com/Ilmialfa/portfolio/commit/e6f9a16)**

Tahun yang disebut pada arsip dapat dipilih langsung.

Pintasan tahun pertama menghasilkan 1 dari 9 peran. Tombol Semua menghapus kata kunci. Filter berdasarkan tahun tertulis.

**15 · Riset · [042b3c4](https://github.com/Ilmialfa/portfolio/commit/042b3c4)**

Pencarian judul atau penerbit, unduh teks rujukan dari sumber yang tersedia.

Cari SARIMA, buka detail, unduh pub-1.txt di dua ukuran. Tidak menambah metadata yang tidak ada di sumber.

**16 · Kontak · [60e8dbf](https://github.com/Ilmialfa/portfolio/commit/60e8dbf)**

Salin alamat, pilih manual bila akses papan klip ditolak, dan tautan diskusi Inggris.

Halaman Inggris dan kontrol kontak terbuka pada dua ukuran. Tidak ada pesan yang dikirim.

**17 · Peta · [916a300](https://github.com/Ilmialfa/portfolio/commit/916a300)**

Posisi peta paus dan goa diselaraskan. Dermaga memiliki tujuan sendiri, ada label kedalaman.

Tombol Dermaga Kayu lewat Enter tiba di sekitar x −6, y −1,65, z 2. Peta saat lomba mengarahkan ke kontrol balap.

**18 · Bangkai kapal · [592d3fc](https://github.com/Ilmialfa/portfolio/commit/592d3fc)**

Lengkung layar mengikuti tiang, tambah tali temali, bingkai jendela serta lubang lambung dalam geometri gabungan.

TypeScript dan build lulus. Angka FPS kapal di atas diambil sebelum tambahan ini dan perlu diukur kembali.

**19 · Kelp · [0cc2cd0](https://github.com/Ilmialfa/portfolio/commit/0cc2cd0)**

Kayuhan penyu memiliki fase tenaga dan luncur. Cangkang membulat. Perhitungan sirip pari liar dibatasi sesuai jarak.

Rute kelp menampilkan penyu dan pari. Uji matematika sirip ada pada koreksi awal.

**20 · Paus · [2c99000](https://github.com/Ilmialfa/portfolio/commit/2c99000)**

Orientasi mengikuti turunan lintasan, lompatan lumba-lumba berjarak, tinggi dipengaruhi gelombang.

Paus terlihat saat ekspedisi dan tur. Peninjauan siluet jarak dekat masih disarankan.

**21 · Goa · [6627e6f](https://github.com/Ilmialfa/portfolio/commit/6627e6f)**

Empat tujuan, bentuk mineral dan warna berbeda, ditambah pembatas tumbukan.

Keempat posisi berhasil dituju. Pilar semula menggantung sekitar satu meter, kemudian ditambatkan ke dasar pada tahap 22.

**22 · Palung · [97a5b8c](https://github.com/Ilmialfa/portfolio/commit/97a5b8c)**

Sembilan koloni cacing tabung di sekitar kerangka, disatukan dengan geometri tulang.

Kerangka dan penanda publikasi terlihat di kedalaman sekitar 181 meter. Koloni merupakan detail lingkungan.

**23 · Villa · [69a1d50](https://github.com/Ilmialfa/portfolio/commit/69a1d50)**

Tambah kisi, trim tangga, pagar silang dan bingkai kayu di sisi ruang baca.

Berjalan masuk lewat tangga mencapai x sekitar 30,7 dan y 4,45 pada dua ukuran.

**24 · Manusia · [7d72303](https://github.com/Ilmialfa/portfolio/commit/7d72303)**

Dua pembaca memegang buku terbuka. Perhalus putar balik dan lambaian pengunjung pantai.

Periksa tampilan dermaga, tangga dan interior. Figur masih berupa karakter 3D bergaya ilustratif.

**25 · Ombak · [32bfbcc](https://github.com/Ilmialfa/portfolio/commit/32bfbcc)**

Muat sampel stereo hanya saat suara aktif. Volume dan frekuensi disesuaikan menurut pantai, angin, kedalaman dan goa.

Chrome mengunduh MP3 528.333 bita sekali dan mendekode 24 detik dua kanal. Sampel dibuat dengan Sound dan disambung silang, belum didengar lewat speaker fisik.

**26 · Ensiklopedia · [fede1ce](https://github.com/Ilmialfa/portfolio/commit/fede1ce)**

Filter belum ditemukan, informasi jumlah hasil dan tombol habitat bernama.

Tampil 174 entri. Saat filter belum ditemukan aktif, tidak ada kartu bertanda ditemukan.

**27 · Foto · [62ee372](https://github.com/Ilmialfa/portfolio/commit/62ee372)**

Render ulang sesuai aspek kamera sampai 3840 piksel, tanpa rangkaian bloom. Mode Ringan dibatasi 1920 piksel.

JPEG 3840 × 2160 berhasil diunduh dari kanvas 1280 × 720. Ukuran kanvas sesudah ekspor kembali 1280 × 720.

**28 · Tantangan · [78a2f57](https://github.com/Ilmialfa/portfolio/commit/78a2f57)**

Ringkas delapan misi, sisa biota dan pintasan tiap tujuan. Pilihan Pakai terpisah dari hadiah.

Uji profil batas, koin terakhir, ikan terkunci dan muat ulang pada dua ukuran. Belum ada pemain yang menamatkan semua misi dalam satu sesi uji.

**29 · Balap · [b537a0a](https://github.com/Ilmialfa/portfolio/commit/b537a0a)**

Revisi utama 63796c4 dilanjutkan hitung mundur dan pembanding rekor. A/D atau stik mengendalikan jalur, W dan Shift untuk laju.

Uji terakhir 25,393 + 24,759 + 23,403 = 73,555 detik. 28 penguat, 0 benturan, kombo 8. Ulang kembali ke lap pertama. API diuji lokal dengan penyimpanan tiruan.

**30 · Privasi · [550e6f9](https://github.com/Ilmialfa/portfolio/commit/550e6f9)**

Pisahkan penghapusan profil bernama dan peringkat perangkat. Beri keterangan penyimpanan di peramban.

Kunci profil dan rekor contoh hilang setelah konfirmasi dalam profil uji terisolasi. Tidak ada data pengunjung asli yang dihapus.

**31 · Studio · [7ae8439](https://github.com/Ilmialfa/portfolio/commit/7ae8439)**

Batas impor 512 KiB, pemeriksaan struktur, judul dan ID, ringkasan draf, batasi asal penyimpanan dev.

Sepuluh tab aktif pada dua ukuran. Kode antarmuka lokal bukan autentikasi server. Tidak ada penulisan data pemilik selama uji.

**32 · Luring · [a9c704f](https://github.com/Ilmialfa/portfolio/commit/a9c704f)**

Simpan indeks dan rute baca, batasi cache parameter, tambah akses langsung ke isi lewat keyboard.

Setelah membuka CV, peramban dimatikan jaringan. Katalog, Gurindam, publikasi pertama, CV dan halaman Inggris masing-masing mendapatkan respons 200 dari service worker.

**33 · Tur dan rilis · rilis v48**

Lanjutkan tur dalam tab, kelola fokus serta batasi alat uji ke loopback. Perbarui gambar berbagi dan samakan angka reset OneQR.

Enam titik sampai Selesai pada dua ukuran. Pintasan lanjut ke Nail Art terlihat setelah pemulihan sesi. Tinjau kembali semua batas bukti sebelum menyatakan sasaran mutu lulus.

### Batas pemeriksaan

- Uji memakai Chrome Windows 1280 × 720 dan emulasi sentuh 390 × 844. Perangkat Android fisik, iOS Safari, pembaca layar, pemulihan GPU di perangkat nyata dan sesi bermain terus-menerus 30 menit belum diverifikasi. Target 60 FPS untuk semua perangkat tetap sasaran, bukan hasil yang dijamin.
- Ultra HD adalah opsi tangkapan kamera pada perangkat yang mendukung. Kualitas bermain menyesuaikan beban. Model dibuat bergaya ilustratif dengan geometri dan pencahayaan 3D. Sebagian spesies memakai ulang bentuk dasar.
- Sinkronisasi lintas perangkat dan layanan peringkat eksternal tidak diaktifkan. Uji ini tidak memverifikasi ketersediaan semua situs eksternal maupun ketahanan server kompetitif terhadap manipulasi skor.
- Bagian setelah catatan rilis memuat rancangan awal, uji lokal terdahulu dan daftar penerimaan lengkap. Jika ada perbedaan angka atau instruksi, gunakan catatan rilis di atas. Simpan data sebelum rollback dan pilih deployment Vercel sebelumnya yang teruji. Jika mengembalikan kode, naikkan versi cache agar aset lama tidak bercampur.

## Arah desain dan masalah yang ditemukan

- **Dua jalur masuk.** Orang yang ingin mengenal Ilmi bisa langsung membaca CV, karya, riset, dan kontak. Orang yang ingin menjelajah mengikuti Oyen. Tiap rute harus tetap bermanfaat meski pengunjung berhenti setelah 30 detik.
- **Bahan dan pencahayaan.** Jati madu untuk siang, kayu tua untuk malam, kuningan pada sambungan, kertas terang atau tinta gading. Gunakan serat hanya di area bingkai. Pusat baca harus tenang. Benda yang disentuh harus tampak bisa digenggam.
- **Acuan gambar.** Foto hiu menjadi patokan bayangan dan pembiasan di pasir. Terumbu ilustratif mengarahkan susunan warna tepi dan ruang kosong tengah. Ilustrasi gurita menentukan proporsi kepala, arah tatapan, genggaman lengan dan kedalaman papan. Dua cuplikan lama memperlihatkan masalah panel gelap dan kepala yang terlalu kecil. Semua tangkapan di galeri berasal dari situs.
- **Keterbacaan dan gerak.** Tulisan tetap HTML. Gerak pembawa papan berhenti saat tombol dipakai. Teks yang melampaui bidang baca perlu isyarat gulir, fokus keyboard dan cara menutup. Gerak air di belakangnya tidak boleh menutupi tombol.
- **Isi yang bisa dipercaya.** Gunakan JSON pemilik sebagai rujukan. Bedakan demonstrasi lokal dan data asli. Hindari metrik bisnis, nama pengguna dan dokumentasi klien yang tidak tersedia. Perubahan di admin lokal baru mengubah halaman statis setelah sumber disimpan dan build dijalankan.
- **Risiko teknis.** Skrip yang terlalu kecil sempat ditanam oleh pembangun situs sehingga diblokir CSP. Fitur kritis wajib diuji dengan aturan produksi. Angka 174 menyatakan jumlah entri katalog. Bentuk serta gerak tiap spesies perlu diperiksa per kelompok. Target 60 FPS dinilai dari waktu bingkai dan lonjakan, bukan satu angka terbaik.

## Cara merilis secara manual

1. Mulai dari hasil terakhir yang bisa dipakai. Tentukan rute yang akan berubah, catat gambar pembanding dan pasangkan modul yang saling bergantung. Jangan menerbitkan separuh pergantian data dan antarmuka.
2. Kerjakan satu tahap. Sediakan rute yang bisa langsung dibuka. Pertahankan alamat lama, akses CV, kontrol sentuh dan keyboard, penyimpanan dan admin. Fitur belum layak disembunyikan sampai lulus uji. Jangan tampilkan tombol buntu.
3. Jalankan npx tsc --noEmit, npm run build dan node --test tests/ocean.test.js. Periksa dist dengan CSP produksi, 1280 × 720 serta 390 × 844. Gunakan akun kosong dan progres lama. Uji kembali pembuka, masuk air, buka dan tutup satu papan, peta, admin dan CV. Rekam galat konsol, tindakan, angka FPS, gambar dan sisa risiko.
4. Tinjau gambar dan interaksi sebelum persetujuan penerbitan. Push ke main memicu Vercel. Perbarui versi cache saat menerbitkan, cek ulang jalur publik, simpan identitas revisi dan cara kembali. Bila ada regresi, kembalikan versi terakhir yang lulus dan pertahankan data pengguna. Tidak ada jadwal otomatis.
5. Saat pekerjaan berhenti, simpan nomor tahap, bagian terakhir yang diuji, rujukan gambar dan pekerjaan berikutnya. Untuk sesi panjang, catat titik lanjut paling lambat setiap lima jam kerja. Semua pemeriksaan di bagian “Uji penerimaan” merupakan prosedur yang harus dilakukan sebelum menyebut tahap lulus penuh.

## Arsip pemeriksaan lokal sebelum revisi lanjutan

- npx tsc --noEmit dan npm run build lulus. Build menghasilkan 31 halaman statis. Skrip halaman utama dan admin juga diperiksa terpisah. Satu pengujian node --test tests/ocean.test.js lulus untuk penyimpanan dan data publik.
- Chrome desktop dan emulasi sentuh memuat pembuka, berpindah dari dermaga ke air dan membuka peta dua skala. Perpindahan ke villa, gerbang, laut lepas, palung, goa dan badai memakai kendali pengujian lokal agar tiap titik dapat dibandingkan. Uji ini belum membuktikan seluruh lintasan renang antarwilayah.
- Kedua ukuran masuk portal, memicu gerak lambat, mengubah tema, membuka misi serta evolusi dan menuntaskan satu putaran sampai papan hasil dengan progres 1. Sepuluh tab admin terbuka. Log dua rute tidak memuat galat konsol. Pemeriksaan fitur dilaksanakan bertahap selama pengembangan.
- Satu putaran melalui 17 judul pada papan selesai di kedua ukuran. Semua judul memiliki alamat karya. Tur gerbang, Gurindam, Nail Art, OneQR, paus dan profil berakhir dengan tombol Selesai. Album sesi dan unduhan JPEG menghasilkan berkas pada kedua ukuran.
- Di bawah CSP produksi, pencarian Laravel menghasilkan 4 karya, kata acak menghasilkan 0 dan kolom kosong mengembalikan 17. Presensi contoh beralih dari 0 ke 1 lalu kembali 0. CV, kedua indeks serta seluruh 25 halaman detail dapat dibuka dengan JavaScript dinonaktifkan.
- Pengujian luring setelah mengunjungi CV berhasil di kedua ukuran. Berkas progres sah dapat diimpor. Berkas rusak dengan XP negatif ditolak dan profil tetap utuh. Filter Ketua menemukan 6 dari 9 peran, Moderator menemukan 6 dari 35 kepanitiaan. Halaman admin menampilkan pratinjau dan hasil pemeriksaan format tautan. Validitas alamat tidak menjamin situs pihak ketiga sedang aktif.
- Pengukuran rute memakai Chrome headless, Intel UHD Graphics dan Direct3D 11. Ponsel menggunakan emulasi sentuh pada komputer yang sama. Pengukuran aktual per lokasi ditulis sebagai rata-rata FPS, p95 waktu bingkai dalam milidetik, dan durasi terburuk. Angka p95 berarti 95 persen bingkai selesai dalam durasi tersebut atau lebih cepat. Resolusi berikut adalah ukuran buffer render.
- Desktop 1280 × 720 · Laguna 6,5 detik · 947 × 532 · 51,2 FPS · p95 41,6 ms · terlama 76,4 ms.
- Desktop 1280 × 720 · Berenang 5,5 detik · 947 × 532 · 58,8 FPS · p95 34,7 ms · terlama 104 ms.
- Desktop 1280 × 720 · Kapal 5 detik · 947 × 532 · 38,5 FPS · p95 41,7 ms · terlama 55,6 ms.
- Desktop 1280 × 720 · Badai 5 detik · 947 × 532 · 111 FPS · p95 14,1 ms · terlama 48,7 ms.
- Desktop 1280 × 720 · Kembali ke laguna 5 detik · 947 × 532 · 75,7 FPS · p95 21 ms · terlama 28 ms.
- Emulasi 390 × 844 · Laguna 6,5 detik · 288 × 624 · 86,4 FPS · p95 20,8 ms · terlama 55,3 ms.
- Emulasi 390 × 844 · Berenang 5,5 detik · 288 × 624 · 83,3 FPS · p95 20,7 ms · terlama 90,3 ms.
- Emulasi 390 × 844 · Kapal 5 detik · 288 × 624 · 96,3 FPS · p95 14 ms · terlama 21 ms.
- Emulasi 390 × 844 · Badai 5 detik · 288 × 624 · 132,4 FPS · p95 7,2 ms · terlama 76,4 ms.
- Emulasi 390 × 844 · Kembali ke laguna 5 detik · 288 × 624 · 85,8 FPS · p95 20,8 ms · terlama 34,9 ms.
- Pada satu perbandingan awal, pergantian kualitas di laguna menghasilkan jeda 1.806 ms. Setelah mempertahankan material aktif, maksimum pada pengukuran ulang menjadi 91 ms. Hasil per lokasi di atas berasal dari pengukuran berikutnya. Kinerja berubah menurut beban perangkat dan kualitas otomatis. Target 60 FPS stabil masih terbuka.
- Urutan peninjauan yang disarankan dimulai dari papan proyek dan menu di kedua ukuran. Lanjutkan dengan Oyen, hiu, lantai villa dan tur sampai kontak. Untuk pengujian publik, dahulukan perangkat Android kelas menengah dan Safari iPhone, kontrol dua jempol, cetakan A4, pemulihan GPU serta kinerja saat berpindah lokasi. Gunakan salinan data terpisah untuk uji simpan admin.
- Rilis diterbitkan per tahap. Data asli portfolio.json tetap sesuai basis Git. Rincian terbaru tercantum pada catatan rilis.

## Daftar pemeriksaan

- [01 · Lorong karang dan dua ikan pertama](#t01)
- [02 · Papan yang benar-benar dibawa gurita](#t02)
- [03 · Pengaturan dari kayu jati dan kuningan](#t03)
- [04 · Dermaga, identitas Ilmi dan Oyen](#t04)
- [05 · CV yang bisa dibaca tanpa mesin 3D](#t05)
- [06 · Kamera, kontrol dan rasa berat tubuh](#t06)
- [07 · Hiu karang dengan siluet dan bayangan utuh](#t07)
- [08 · Terumbu dari laguna sampai bibir jurang](#t08)
- [09 · Pengukuran 60 FPS dan kualitas otomatis](#t09)
- [10 · Galeri karya dan alamat setiap proyek](#t10)
- [11 · Gurindam sebagai ciri khas Ilmi](#t11)
- [12 · Dari katalog Nail Art by Araa ke reservasi](#t12)
- [13 · OneQR dan operasi lapangan](#t13)
- [14 · Garis waktu kepemimpinan dan panggung](#t14)
- [15 · Perpustakaan dan bukti riset](#t15)
- [16 · Kontak, tautan langsung dan bahasa Inggris](#t16)
- [17 · Peta kedalaman dan navigasi bebas hambatan](#t17)
- [18 · Galeri bangkai kapal](#t18)
- [19 · Pari dan penyu di hutan kelp](#t19)
- [20 · Paus 25 meter dan kawanan lumba-lumba](#t20)
- [21 · Empat ruang goa yang bisa dikenali](#t21)
- [22 · Palung dan kehidupan di sekitar kerangka paus](#t22)
- [23 · Villa pesisir yang dapat dimasuki](#t23)
- [24 · Manusia dan kehidupan pantai](#t24)
- [25 · Cuaca, pusaran dan ruang suara](#t25)
- [26 · Ensiklopedia 174 biota yang dapat diamati](#t26)
- [27 · Kamera foto dan album penyelaman](#t27)
- [28 · Misi, koleksi dan ruang ganti ikan](#t28)
- [29 · Balap arus dan papan dua gurita](#t29)
- [30 · Progres dan kepercayaan pengunjung](#t30)
- [31 · Studio konten untuk pemilik](#t31)
- [32 · Aksesibilitas, luring dan pemulihan](#t32)
- [33 · Tur pilihan Ilmi dan peninjauan akhir](#t33)

<a id="t01"></a>

## 01 · Lorong karang dan dua ikan pertama

**Target yang terlihat**

Berenang dari dermaga ke profil melalui gerbang batu kapur. Lihat sirip dari samping, pola cahaya di pasir, spons berlubang dan karang bercabang.

**Perubahan di ruang kerja**

Jalur pasir, gerbang batu, cahaya terbiaskan bersama di pasir dan ikan, sirip serta mata baru untuk dua spesies awal.

**Langkah kerja terperinci**

1. Pertahankan tiga bidang pandang. Gunakan lamun dan spons di depan, jalur pasir dan kerang di tengah, siluet biru di kejauhan. Buka jalur dua arah untuk kamera.
2. Satu permukaan kulit menyambungkan moncong ke pangkal ekor. Selaraskan gelombang tulang belakang, iris, rahang dan kayuhan dada ikan badut serta kepe-kepe dengan kecepatan.
3. Hitung pembiasan cahaya melalui peta gelombang yang dipakai bersama untuk pasir dan kulit. Sesuaikan detail dan bayangan dengan jarak serta ukuran koloni di layar.

**Bukti atau titik pemeriksaan**

Masuk laguna dan ganti arah. Lihat foto Gerbang.

**Uji penerimaan sebelum rilis**

Lalui gerbang lima kali, berhenti, mundur, putar kamera dan buka profil. Rekam transisi misi. Pastikan kerang tidak memotong kamera dan label hanya satu. Bandingkan p95 dan lonjakan >50 ms.

**Sisa pekerjaan dan risiko**

Periksa jarak dekat di setiap sisi gerbang, terutama saat berbalik cepat pada kualitas rendah.

**Jalur pemulihan**

Kembalikan kamera, letak kerang dan batas tabrakannya sebagai satu kesatuan. Jangan mengubah ID zona.

_Bagian terkait · OceanWorld.ts, coralGarden.ts, reefLight.ts, fishSpecies.ts_

<a id="t02"></a>

## 02 · Papan yang benar-benar dibawa gurita

**Target yang terlihat**

Buka Nail Art by Araa. Gurita jingga naik dari bawah, mencengkeram tepi papan, menstabilkannya saat dibaca, lalu menyelam pergi.

**Perubahan di ruang kerja**

Gurita jingga bervolume, delapan lengan, pengisap, lilitan tali, kayu dan daun baca HTML. Papan berhenti berayun agar tombol tetap stabil.

**Langkah kerja terperinci**

1. Gunakan ilustrasi kiriman sebagai acuan komposisi. Buat kepala organik, mata dengan iris dan pantulan, mulut, tekstur mantel, delapan lengan meruncing, serta pengisap yang mengikuti lekukan.
2. Letakkan lengan di depan dan di belakang papan. Bangun bilah kayu bervolume, tali terpilin, pasak, dan bayangan kontak. Pusat papan harus tenang agar teks panjang terbaca.
3. Pertahankan teks HTML yang bisa dipilih dan tautan asli. Sinkronkan perubahan ukuran dan gerak dengan objek 3D. Saat mengganti isi, pertahankan pegangan dan gerakkan papan sebentar.

**Bukti atau titik pemeriksaan**

Siklus 17 tombol berikutnya diselesaikan pada dua ukuran. Seluruh judul menunjuk ke 17 alamat karya dan siklus kembali ke awal. DOI panjang juga terbuka.

**Uji penerimaan sebelum rilis**

Rekam masuk, ganti 10 kali cepat, lalu tutup dan buka lagi. Periksa 17 proyek, DOI terpanjang dan dua gurita pada peringkat. Tidak boleh ada teks menabrak lengan, melompat, atau tertinggal.

**Sisa pekerjaan dan risiko**

Periksa teks 200%, kemampuan menggulir dengan pembaca layar dan pemisahan tepi tangan dari judul.

**Jalur pemulihan**

Jika WebGL gagal, buka detail HTML pada lembar kayu statis. Pertahankan semua tindakan utama.

_Bagian terkait · octopusShowcase.ts, index.astro, global.css_

<a id="t03"></a>

## 03 · Pengaturan dari kayu jati dan kuningan

**Target yang terlihat**

Menu, peta, CV, tombol dunia dan panel balap tampak sebagai perlengkapan satu kapal. Tampilan malam menggunakan kayu gelap hangat dan tulisan gading.

**Perubahan di ruang kerja**

Kayu madu, kayu malam dan ikut perangkat. Bahan jati, tinta gading, pegangan dan tab bernama menggantikan panel biru tua.

**Langkah kerja terperinci**

1. Ganti latar biru generik dengan serat kayu mengikuti arah bilah, sisipan untuk isi, kuningan kusam, tali dan aksen hijau laut. Cadangkan tekstur kuat untuk tepi.
2. Gunakan nama tab yang jelas, pilihan aktif yang dikenali dari bentuk, pengaturan suara dan grafis yang terlihat tanpa membaca ikon. Pada HP sediakan gulir horizontal dengan tab aktif selalu terlihat.
3. Sediakan pilihan siang, malam dan mengikuti perangkat. Jaga latar tulisan tetap rata dan kontras di bawah cuaca apa pun. Simpan preferensi secara lokal dan pulihkan bila penyimpanan diblokir.

**Bukti atau titik pemeriksaan**

Uji perubahan Setelan ke Balap di desktop dan ponsel. Pilihan kayu malam diwarisi halaman bahasa Inggris. Bandingkan dua foto pengaturan.

**Uji penerimaan sebelum rilis**

Coba seluruh tab, masukan nama, daftar biota, pilihan cuaca, balap, peta dan CV dalam dua tema. Uji fokus keyboard, pembesaran 200 persen dan lebar 320 piksel. Periksa teks kecil dengan sasaran kontras 4,5 banding 1.

**Sisa pekerjaan dan risiko**

Periksa semua tab dengan font besar dan pilihan tema sistem setelah memuat ulang.

**Jalur pemulihan**

Gunakan warna solid hangat saat tekstur gagal. Semua tombol dan teks harus berfungsi tanpa gambar.

_Bagian terkait · index.astro, global.css, komponen menu_

<a id="t04"></a>

## 04 · Dermaga, identitas Ilmi dan Oyen

**Target yang terlihat**

Pembuka memperkenalkan Ilmi sambil memperlihatkan Oyen mengamati ikan. Satu sentuhan kaki memulai perjalanan dari permukaan masuk ke laguna.

**Perubahan di ruang kerja**

Identitas di papan gantung, tubuh Oyen mengikuti jarak tempuh. Telinga, kedipan, posisi mata, langkah, cakar, bayangan kontak dan lintasan ikan diperbarui.

**Langkah kerja terperinci**

1. Susun posisi kamera terpisah untuk ponsel dan desktop. Tampilkan nama, peran, aksi menyelam, akses CV dan suara tanpa menutupi mata Oyen atau titik kontak kaki.
2. Oyen bernapas, memutar telinga, mengamati ikan, memindahkan berat tubuh ke belakang, merunduk dan menjulurkan satu kaki. Kaitkan langkah dengan jarak. Tahan kaki tumpu dan beri ekor gerak susulan.
3. Satukan waktu sentuhan, impuls ikan, cipratan saat menyentuh tinggi gelombang dan perubahan suara. Mulai kamera dari pose pembuka yang sama. Lewati intro kapan saja dan sediakan jalur gerak minimum.

**Bukti atau titik pemeriksaan**

Rekaman diam saat menunggu, mendekat dan menyelam. Enter memulai adegan.

**Uji penerimaan sebelum rilis**

Bandingkan 6 bingkai dari diam hingga menyelam, termasuk sesaat sebelum dan sesudah sentuhan. Tekan Enter dua kali, lewati saat jatuh, coba tanpa suara serta pada orientasi tegak dan mendatar.

**Sisa pekerjaan dan risiko**

Kalibrasikan sentuhan telapak pada laju bingkai rendah dan rotasi perangkat. Tinjau bentuk bulu dan ekspresi jarak dekat.

**Jalur pemulihan**

Gunakan gambar pembuka statis dan akses langsung ke laguna jika perangkat tidak sanggup memutar intro.

_Bagian terkait · orangeCat.ts, OceanWorld.ts, index.astro, audio.ts_

<a id="t05"></a>

## 05 · CV yang bisa dibaca tanpa mesin 3D

**Target yang terlihat**

Perekrut langsung membuka /cv/ walau WebGL, JavaScript atau animasi gagal. Tersedia ringkasan yang nyaman dicetak dan arsip lengkap.

**Perubahan di ruang kerja**

Halaman CV HTML dicetak ringkas atau lengkap. Tautan karya dan riset langsung ke halaman permanen. Data asli dipakai saat build.

**Langkah kerja terperinci**

1. Bangun HTML saat Astro melakukan build dari sumber CV yang sama. Utamakan peran, kota, kontak serta tiga karya dengan bukti berbeda. Pertahankan seluruh data asli.
2. Hubungkan pembuka dan papan profil ke alamat tetap. Tampilkan tautan asli, dukung tombol kembali, dan pastikan tidak ada kewajiban menunggu progres 100 persen.
3. Tata bagian cetak agar periode dan jabatan tidak terpisah. Izinkan simpan PDF dari peramban. Perlihatkan alamat email yang bisa disalin walau izin clipboard ditolak.

**Bukti atau titik pemeriksaan**

Tanpa JS ditemukan 17 tautan karya dan 8 publikasi. Media cetak ringkas menyisakan 3 proyek. Pratinjau A4 dapat dibuat.

**Uji penerimaan sebelum rilis**

Nonaktifkan JavaScript dan WebGL secara terpisah. Pastikan seluruh 17 proyek dan kontak dapat dijangkau. Cek cetak A4, urutan baca dan bahwa /cv/ tidak mengunduh Three.js.

**Sisa pekerjaan dan risiko**

Periksa margin kertas A4 nyata dan pemenggalan nama panjang saat admin mengganti data.

**Jalur pemulihan**

Gunakan daftar HTML sederhana dan semua tautan dari data bila filter atau panel gagal.

_Bagian terkait · halaman CV, BaseLayout.astro, portfolio.json_

<a id="t06"></a>

## 06 · Kamera, kontrol dan rasa berat tubuh

**Target yang terlihat**

Berbelok sempit, menyelam, berhenti di atas pasir, melihat ikan dari samping dan kembali ke kamera kejar terasa terkendali.

**Perubahan di ruang kerja**

Kamera mengubah jarak menurut fase, ukuran tubuh dan rasio layar. Mode pengamatan menempatkan hiu atau paus di tengah dan pemain di bagian bawah. Kamera memendek di tangga villa.

**Langkah kerja terperinci**

1. Pisahkan arah pandang, arah kecepatan dan tulang belakang. Sesuaikan kecepatan rotasi, perlambatan dan sudut miring dengan ukuran serta jenis hewan.
2. Uji jalur kamera terhadap lantai, kapal, goa, kerang dan karang. Jika terhalang, rapatkan perlahan dan kembalikan jarak saat aman.
3. Tambahkan kontrol kidal, sensitivitas, pembalikan sumbu dan gerak minimum. Hentikan input saat membaca, kehilangan fokus, membatalkan sentuhan atau memutar layar.

**Bukti atau titik pemeriksaan**

Perpindahan dari intro ke air berhasil. Cek lintasan dari foto laguna, kapal, jurang dan villa.

**Uji penerimaan sebelum rilis**

Coba delapan spesies pada profil uji. Rekam putaran 180 derajat, dash, naik, turun dan transisi orang pertama. Lepas dua jari dalam urutan terbalik. Pastikan tidak ada tombol tersangkut.

**Sisa pekerjaan dan risiko**

Uji benturan batu, langit-langit dan jempol ganda pada perangkat fisik.

**Jalur pemulihan**

Pertahankan kamera kejar stabil dan tombol sentuh lama jika pengaturan baru tidak dikenali.

_Bagian terkait · OceanWorld.ts, colliders.ts, index.astro_

<a id="t07"></a>

## 07 · Hiu karang dengan siluet dan bayangan utuh

**Target yang terlihat**

Dari peta, saksikan hiu melintas di atas pasir dengan bayangan sirip yang mengikuti relief seperti acuan laut realistis.

**Perubahan di ruang kerja**

Hiu patroli dan pemain berbagi profil tubuh melengkung, insang, mata gelap, sirip punggung ganda, ekor asimetris dan animasi tulang belakang. Satu hiu tenang berpatroli di jalur pasir.

**Langkah kerja terperinci**

1. Bentuk penampang kepala, rahang bawah, bahu dan pangkal ekor. Tambahkan insang, sirip bertepi tipis serta lobus ekor asimetris. Pakai profil yang sama untuk hiu liar dan pemain.
2. Warnai punggung berbintik, perut terang dan mata lateral. Gunakan tekstur mikro yang tetap lembut ketika kamera mendekat dan pola cahaya yang serasi dengan pasir.
3. Pindahkan gelombang dari bahu ke ekor sambil menstabilkan kepala. Atur kemiringan sirip saat berbelok. Pertahankan patroli tanpa pengejaran paksa.

**Bukti atau titik pemeriksaan**

Gunakan menu Balap, bagian Ekspedisi, lalu Hiu karang. Foto memperlihatkan badan menyamping serta bayangan di pasir. Sebelumnya ada batu memotong tubuh.

**Uji penerimaan sebelum rilis**

Rekam delapan detik tanpa potongan dari samping, tiga perempat dan arah atas. Periksa gerak bayangan saat jarak hiu ke dasar meningkat, pada dua preset berbeda.

**Sisa pekerjaan dan risiko**

Bandingkan kelenturan pangkal ekor dan kualitas bayangan dengan acuan pada beberapa kondisi cuaca.

**Jalur pemulihan**

Kembalikan patroli lama jika jalur sinematik belum aman. Pertahankan bentuk dan progres spesies.

_Bagian terkait · fishSpecies.ts, wildlife.ts, biosphere/geometries.ts_

<a id="t08"></a>

## 08 · Terumbu dari laguna sampai bibir jurang

**Target yang terlihat**

Ketika bergerak menjauh, pengunjung menemukan taman spons, kipas laut, padang lamun dan karang meja yang berbeda di tiap habitat.

**Perubahan di ruang kerja**

Karang bercabang, meja, spons dan vegetasi digabung dalam kelompok geometri agar jumlah panggilan gambar terkendali.

**Langkah kerja terperinci**

1. Hitung kemungkinan tumbuh berdasarkan kedalaman, kemiringan dan arah arus. Sisakan ruang pasir dan lorong untuk karya. Hindari menanam spesies dangkal di palung.
2. Variasikan umur, ukuran, cabang patah, endapan dan fauna kecil di celah. Ikat akar ke normal tanah dan pisahkan warna polip dari batu.
3. Satukan objek serupa dengan instancing, kelompokkan menurut sel pandang dan pertahankan siluet saat detail beralih. Pakai distribusi konsisten setelah muat ulang.

**Bukti atau titik pemeriksaan**

Bandingkan bingkai laguna, bibir jurang dan gerbang dengan arah pandang yang berbeda.

**Uji penerimaan sebelum rilis**

Bandingkan 12 titik tetap pada tiga preset. Putar kamera perlahan, periksa benda mengambang, pola berulang dan jalan buntu. Semua monumen harus dapat dijangkau.

**Sisa pekerjaan dan risiko**

Audit pengulangan bentuk dari atas dan lubang antarpetak pada jarak pergantian detail.

**Jalur pemulihan**

Kurangi lapisan mikro terlebih dahulu. Pertahankan batu utama, titik interaksi serta koridor.

_Bagian terkait · coralGarden.ts, reefWorld.ts, noise.ts_

<a id="t09"></a>

## 09 · Pengukuran 60 FPS dan kualitas otomatis

**Target yang terlihat**

Pengunjung memilih otomatis atau mengunci kualitas. Panel diagnostik opsional menunjukkan resolusi sebenarnya, FPS dan waktu bingkai.

**Perubahan di ruang kerja**

Panel setelan menampilkan resolusi render, FPS, kualitas dan kendali otomatis. Saat beban tinggi, jalur otomatis mempertahankan jenis material saat resolusi berubah agar kompilasi shader tidak terulang.

**Langkah kerja terperinci**

1. Pisahkan waktu pembuatan shader, simulasi, matriks dan penggambaran. Ukur pemuatan dingin terpisah dari rute hangat. Hindari perekaman video ketika mengukur.
2. Pakai ulang buffer, siapkan model sebelum pergantian, kurangi logika kawanan jauh, dan batasi bayangan berdasarkan bidang pandang. Profilkan lonjakan di gerbang.
3. Turunkan resolusi, pantulan dan detail bertahap, pakai ambang pemulihan terpisah agar kualitas tidak berkedip. Kurangi beban ketika tab tersembunyi dan hormati pilihan manual.

**Bukti atau titik pemeriksaan**

Lihat catatan pengukuran. Ukur gerak, diam, badai dan kunjungan ulang secara terpisah.

**Uji penerimaan sebelum rilis**

Tiga putaran minimal 60 detik per profil di delapan area. Target desktop rata-rata ≥60 FPS, p95 sekitar 16,7 ms, p99 ≤25 ms dan <180 draw call. Jelaskan semua jeda >50 ms dan laporkan HP fisik terpisah.

**Sisa pekerjaan dan risiko**

Target 60 FPS konsisten belum disahkan. Ukur puncak waktu bingkai saat objek dan papan pertama kali muncul.

**Jalur pemulihan**

Kunci preset stabil terakhir dan sediakan akses CV ringan sejak awal.

_Bagian terkait · OceanWorld.ts, BiosphereSystem.ts, pengujian rute_

<a id="t10"></a>

## 10 · Galeri karya dan alamat setiap proyek

**Target yang terlihat**

Cari 17 proyek berdasarkan judul, kategori atau teknologi. Peti, CV dan daftar karya mengarah ke proyek yang sama.

**Perubahan di ruang kerja**

Katalog 17 proyek, pencarian judul dan teknologi, hasil nol, parameter q dan 17 halaman detail tersedia.

**Langkah kerja terperinci**

1. Buat halaman statis per ID dan daftar yang tetap tersedia tanpa filter. Tampilkan enam unggulan serta kategori bahasa, produk klien, sistem operasional dan riset.
2. Tampilkan masalah, kontribusi, teknologi dan bukti yang tersedia. Gunakan gambar produk berizin atau diagram. Jangan menampilkan hasil bisnis rekaan.
3. Utamakan demo bila tersedia. Pertahankan GitHub, alamat langsung, jumlah hasil, reset pencarian, dan riwayat gulir setelah kembali.

**Bukti atau titik pemeriksaan**

Laravel memberi 4 hasil, zzzzzz memberi nol. Setelah dibersihkan tampil 17. Seluruh alamat detail merespons.

**Uji penerimaan sebelum rilis**

Periksa 17 ID berbeda dan 13 alamat demo di sumber. Uji pencarian Laravel, hasil kosong, kembali dari detail, tautan langsung dan proyek tanpa demo.

**Sisa pekerjaan dan risiko**

Uji tautan eksternal milik pihak lain setelah perubahan data dan jaga alamat lama bila ID berganti.

**Jalur pemulihan**

Tampilkan katalog HTML bila pencarian tidak aktif. Jangan mengganti ID yang sudah dibagikan.

_Bagian terkait · portfolio.json, /karya/, monuments.ts_

<a id="t11"></a>

## 11 · Gurindam sebagai ciri khas Ilmi

**Target yang terlihat**

Pembaca menjalankan contoh terpandu Gurindam dan melihat akibat tiap baris lewat gerak kawanan. Versi teks menunjukkan hubungan yang sama.

**Perubahan di ruang kerja**

Halaman Gurindam mengangkat istilah lokal, LSP, HTTP, SQLite dan tautan proyek. Percobaan jumlah ikan memberi visual sebab dan akibat.

**Langkah kerja terperinci**

1. Pilih cuplikan pendek dari proyek dengan sumber dan versi terverifikasi. Jelaskan satu gagasan bahasa, misalnya penyebab galat yang dinyatakan eksplisit dengan kosakata Melayu Siak.
2. Tampilkan masukan dan hasil tersimpan yang dapat direproduksi. Sorot satu langkah, akibat pada keadaan program dan gerak ilustrasi. Bedakan simulasi dari playground asli.
3. Sediakan diagram dari sumber ke keluaran dan hubungan bahasa dengan LSP serta layanan web bila tersedia. Hindari menjalankan masukan bebas di halaman portofolio.

**Bukti atau titik pemeriksaan**

Ubah jumlah ke 8 di desktop dan ponsel. Keluaran menjelaskan bahwa sebagian ikan mencari ruang baru. Contoh menggambarkan konsep dan tidak menjalankan kode Gurindam.

**Uji penerimaan sebelum rilis**

Reproduksi contoh dari sumber. Coba tombol langkah, ulang dan gerak minimum. Pembaca bisa menemukan kode asli serta playground dalam dua tindakan.

**Sisa pekerjaan dan risiko**

Pastikan contoh sintaks dan keluaran sesuai versi proyek sebelum menampilkan eksekusi langsung.

**Jalur pemulihan**

Gunakan penjelasan dan tautan asli jika hasil contoh belum tervalidasi.

_Bagian terkait · /karya/gurindam/, bahan contoh_

<a id="t12"></a>

## 12 · Dari katalog Nail Art by Araa ke reservasi

**Target yang terlihat**

Ikuti perjalanan pelanggan memilih desain, lalu lihat tanggung jawab pengelola dan keputusan teknis di balik layar.

**Perubahan di ruang kerja**

Tersedia penjelasan dua sisi reservasi, teknologi, akses demo dan formulir desain serta jam contoh yang membentuk ringkasan untuk pengelola.

**Langkah kerja terperinci**

1. Pilih tiga tampilan nyata berizin atau diagram tanpa identitas pelanggan. Kaitkan kebutuhan salon dengan urutan katalog, pilihan jadwal dan konfirmasi.
2. Jelaskan kontribusi yang dibuktikan sumber, peran Laravel, React, TypeScript dan alur penerbitan ke cPanel. Angkat satu keputusan yang memengaruhi perawatan produk.
3. Tampilkan kondisi kosong dan gagal sebagai evaluasi bila perilaku produksi belum diketahui. Hubungkan demo, repositori dan jalur diskusi proyek sejenis.

**Bukti atau titik pemeriksaan**

Pilih Mutiara. Hasil pada dua ukuran menampilkan Mutiara pukul 10.00. Tidak ada pesanan dikirim.

**Uji penerimaan sebelum rilis**

Uji layar 390 piksel dan keyboard. Periksa bahwa pratinjau tidak mengirim reservasi, formulir atau pesan ke bisnis. Verifikasi izin dan teks alternatif gambar.

**Sisa pekerjaan dan risiko**

Perlu bukti visual alur pengguna yang boleh dipublikasikan. Jangan gunakan data pelanggan sebenarnya.

**Jalur pemulihan**

Gunakan diagram alur tanpa materi klien yang belum disetujui.

_Bagian terkait · /karya/nailartbyaraa/, galeri bukti_

<a id="t13"></a>

## 13 · OneQR dan operasi lapangan

**Target yang terlihat**

Pengunjung mengikuti satu pemindaian di acara contoh melalui sudut pandang peserta, panitia dan pengelola laporan.

**Perubahan di ruang kerja**

OneQR mempunyai contoh presensi tiga tokoh fiktif dan hitungan lokal terpisah dari acara nyata.

**Langkah kerja terperinci**

1. Bangun diagram proses yang dibuktikan proyek. Tampilkan contoh lokal dengan tiga nama fiktif dan perubahan status yang mudah diikuti.
2. Jelaskan sinkronisasi Google Sheets, laporan, sertifikat dan tanggung jawab komponen sesuai implementasi asli. Bedakan usulan penanganan koneksi putus dari perilaku yang terverifikasi.
3. Beri simulasi ulang dan tabel pembanding. Sediakan akses repositori tanpa meminta kamera atau akun sungguhan.

**Bukti atau titik pemeriksaan**

Pilih satu peserta. Keluaran berubah menjadi 1 dari 3 hadir. Mulai ulang mengembalikan 0 dari 3 di kedua ukuran layar.

**Uji penerimaan sebelum rilis**

Reset simulasi dua kali dan cocokkan hitungan. Periksa tampilan 200 persen serta tidak adanya penulisan data contoh ke layanan produksi.

**Sisa pekerjaan dan risiko**

Lengkapi skenario duplikasi dan contoh ringkasan pengelola tanpa data pribadi.

**Jalur pemulihan**

Pertahankan diagram statis dan tabel jika simulasi gagal dimuat.

_Bagian terkait · /karya/pkkmb-oneqr/, data contoh lokal_

<a id="t14"></a>

## 14 · Garis waktu kepemimpinan dan panggung

**Target yang terlihat**

Dari villa pilih jalur Pengembang, Organisasi atau Panggung. Temukan satu peran dan lihat bukti yang berkaitan.

**Perubahan di ruang kerja**

CV memuat pengalaman, rincian, kepanitiaan, pendidikan dan prestasi dengan jangkar serta pencarian peran atau acara. Dua monumen di villa membuka papan pengalaman dan panggung dengan jalur ke CV.

**Langkah kerja terperinci**

1. Satukan 9 pengalaman, 35 kepanitiaan, 2 pendidikan dan 16 prestasi. Pertahankan keterangan tanggal asli saat bulan tidak diketahui.
2. Susun ringkasan terpilih dan akses ke arsip lengkap. Jelaskan kontribusi COO KaryaKita sebatas data yang ada. Kaitkan 10 keahlian dengan bukti terkait tanpa grafik persentase subjektif.
3. Sediakan filter tahun dan jenis peran serta tautan kembali ke periode yang dibaca. Aktifkan navigasi yang sama di CV dan villa.

**Bukti atau titik pemeriksaan**

Pencarian Ketua menemukan 6 dari 9 pengalaman. Moderator menemukan 6 dari 35 kepanitiaan. Kedua hasil sama pada dua ukuran. Cetakan lengkap mengabaikan filter layar.

**Uji penerimaan sebelum rilis**

Uji riwayat yang tumpang tindih, gabungan filter, pencarian kosong, cetak dan keyboard. Cocokkan jumlah awal dengan JSON.

**Sisa pekerjaan dan risiko**

Tinjau peran yang merangkap beberapa tanggung jawab dan bukti tiap acara sebelum menerbitkan dokumentasi baru.

**Jalur pemulihan**

Hapus kaitan meragukan dan gunakan arsip per kategori sebagai tampilan dasar.

_Bagian terkait · portfolio.json, /cv/, coast.ts_

<a id="t15"></a>

## 15 · Perpustakaan dan bukti riset

**Target yang terlihat**

Ikan lentera membawa bacaan pilihan. Delapan publikasi dapat dijangkau juga dari perpustakaan yang tenang.

**Perubahan di ruang kerja**

Indeks dan delapan halaman publikasi memiliki metadata, tautan sumber, teks rujukan dan tombol salin.

**Langkah kerja terperinci**

1. Label di atas hewan menggunakan judul pendek. Detail mandiri menyimpan judul lengkap, jenis, tahun, sumber, DOI dan salin sitasi bila tersedia.
2. Sajikan pertanyaan serta metode artikel SARIMA dan Prophet dengan sumber yang dapat diperiksa. Hanya masukkan hasil terverifikasi.
3. Pisahkan rancangan skripsi deteksi Alzheimer dari daftar publikasi terbit. Tampilkan status, batas riset dan bukti yang tersedia tanpa membuat klaim klinis.

**Bukti atau titik pemeriksaan**

Delapan halaman terbuka tanpa JS. Papan publikasi juga terbuka di air.

**Uji penerimaan sebelum rilis**

Buka delapan entri, satu buku, DOI dan judul terpanjang pada HP. Pastikan tautan kembali ke tempat pengunjung meninggalkan laut.

**Sisa pekerjaan dan risiko**

Tinjau format penulis sesuai sumber primer sebelum menyebutnya sitasi akademis lengkap.

**Jalur pemulihan**

Gunakan metadata asli dan sumber langsung jika ringkasan belum lolos peninjauan.

_Bagian terkait · publications, wildlife.ts, /publikasi/_

<a id="t16"></a>

## 16 · Kontak, tautan langsung dan bahasa Inggris

**Target yang terlihat**

Bagikan satu studi kasus dengan alamat tetap. Penerimanya langsung membaca isi serta mengetahui cara menghubungi Ilmi.

**Perubahan di ruang kerja**

Halaman memiliki alamat kanonis, judul dan tautan kontak. Subjek email diisi berdasarkan karya. Ringkasan berbahasa Inggris di /en/ menyorot tiga proyek dan menjelaskan bahasa bacaan lanjutan.

**Langkah kerja terperinci**

1. Sediakan judul, deskripsi, URL kanonis dan kartu berbagi per karya. Tambahkan peta situs untuk halaman publik dan pertahankan admin di luar indeks.
2. Buat versi Inggris untuk halaman utama, CV serta tiga studi kasus. Pertahankan nama lokal dan jelaskan istilah. Simpan konteks ketika berganti bahasa.
3. Siapkan pratinjau pesan untuk diskusi perangkat lunak, riset atau undangan pembicara. Pengunjung sendiri yang mengirim. Sediakan email yang bisa disalin.

**Bukti atau titik pemeriksaan**

Buka alamat detail langsung tanpa melewati pembuka. Rute /en/ menggunakan lang en. Tema kayu malam ikut terbawa.

**Uji penerimaan sebelum rilis**

Uji jendela baru tanpa penyimpanan sebelumnya, tombol kembali, tautan bahasa dan pratinjau kartu sosial. Pastikan isi inti tersedia tanpa WebGL.

**Sisa pekerjaan dan risiko**

Terjemahan Inggris mencakup ringkasan pilihan. Tinjau gelar dan istilah bila memperluasnya ke seluruh arsip.

**Jalur pemulihan**

Jika terjemahan belum siap, arahkan ke teks Indonesia berlabel dan pertahankan alamat permanen.

_Bagian terkait · BaseLayout.astro, /karya/, /en/, robots.txt_

<a id="t17"></a>

## 17 · Peta kedalaman dan navigasi bebas hambatan

**Target yang terlihat**

Lihat posisi, arah, kedalaman dan tujuan. Pilih Berenang, Langsung ke lokasi atau Buka isi.

**Perubahan di ruang kerja**

Peta laguna dan skala samudra, kedalaman saat ini, jalur menuju zona serta daftar tujuan ekspedisi mempersingkat perjalanan. Navigasi keyboard pada ponsel tidak perlu dua ketukan.

**Langkah kerja terperinci**

1. Satukan koordinat objek, peta, kamera dan titik kedatangan. Buat kontur dari seabedHeight sehingga posisi tebing dan pintu goa sesuai.
2. Gunakan nama dan bentuk penanda berbeda untuk lokasi yang telah dikunjungi. Berikan daftar lokasi ekuivalen untuk keyboard serta ikon pulang.
3. Hitung jalur aman sesuai ukuran hewan. Perlambat saat tiba. Batalkan ketika pengunjung menggerakkan kontrol. Jika jalan buntu, tawarkan perpindahan setelah lingkungan tujuan siap.

**Bukti atau titik pemeriksaan**

Buka dari tombol peta, ubah skala, tutup dengan Escape dan pindah ke villa.

**Uji penerimaan sebelum rilis**

Kunjungi semua tujuan dari permukaan, goa dan palung. Batalkan perjalanan di tengah. Periksa kesesuaian daftar, peta dan objek yang dipilih.

**Sisa pekerjaan dan risiko**

Cek kesetaraan seluruh pilihan untuk pembaca layar dan bedakan tujuan terkunci dari area bebas.

**Jalur pemulihan**

Pertahankan daftar dan perpindahan aman bila pencarian lintasan gagal.

_Bagian terkait · OceanWorld.ts, index.astro, noise.ts_

<a id="t18"></a>

## 18 · Galeri bangkai kapal

**Target yang terlihat**

Masuk melalui lambung pecah dan telusuri kelompok peti menurut bidang karya sambil tetap bisa keluar dari dua sisi.

**Perubahan di ruang kerja**

Area kapal dan akses proyek lewat papan tersedia. Daftar HTML menyediakan jalur cepat ke semua karya.

**Langkah kerja terperinci**

1. Bentuk lunas melengkung, rusuk terbuka, papan retak, tali berayun dan layar sobek. Tambahkan sedimen serta terumbu di sambungan dengan bayangan kontak.
2. Susun peti dengan ikon timbul dan penanda terdekat tunggal. Sediakan daftar ketika beberapa proyek berdekatan, lalu hubungkan dengan galeri.
3. Perbaiki tabrakan dek, sela rangka dan gerakan kamera. Jaga alur baca gurita untuk 17 proyek dengan halaman berikut dan sebelumnya.

**Bukti atau titik pemeriksaan**

Lihat lambung di foto kapal dan ganti proyek di papan.

**Uji penerimaan sebelum rilis**

Masuk kedua arah, buka semua peti, lalu tekan berikutnya berulang sambil menutup. Cek tidak ada judul salah, papan tertinggal atau hambatan tak terlihat.

**Sisa pekerjaan dan risiko**

Cocokkan tiap kelompok peti dengan kategori katalog saat data diterbitkan ulang.

**Jalur pemulihan**

Gunakan lambung sederhana dan daftar proyek dengan posisi peti yang sudah lulus.

_Bagian terkait · reefWorld.ts, monuments.ts, octopusShowcase.ts_

<a id="t19"></a>

## 19 · Pari dan penyu di hutan kelp

**Target yang terlihat**

Amati perbedaan pola kayuhan melalui jendela pandang alami di antara kelp.

**Perubahan di ruang kerja**

Sirip penyu mengayuh dan kembali meluncur. Cangkang memiliki lempeng. Pari pembawa publikasi berenang naik turun dengan pasangan sirip dan lobus dekat mulut. Titik Pari & penyu menghadap kawasan kelp.

**Langkah kerja terperinci**

1. Satukan tubuh manta dengan sayap. Tambahkan sirip kepala, mata lateral dan perut. Jalarkan kelenturan dari pangkal ke ujung serta dari depan ke belakang.
2. Bentuk karapas berpelat, plastron, paruh, leher dan empat sirip penyu. Bedakan tenaga, pemulihan serta luncuran. Tahan cangkang sebagai massa yang stabil.
3. Gunakan medan arus bersama untuk kelp, partikel dan hewan. Tahan akar, beri waktu susul di ujung, serta jaga jalan ke monumen pengalaman.

**Bukti atau titik pemeriksaan**

Gunakan Balap → Ekspedisi → Pari & penyu dan amati gerak melintang di depan pemain.

**Uji penerimaan sebelum rilis**

Periksa dua siklus pada tiga kecepatan dari atas, bawah dan kedua sisi pada pemain serta satwa liar. Tidak ada bagian lepas atau cangkang lentur.

**Sisa pekerjaan dan risiko**

Perhalus deformasi tepi sayap dan gerak sendi bahu saat berbelok tajam.

**Jalur pemulihan**

Kurangi detail pelat dan ujung daun lebih dahulu. Jaga bentuk dan pola gerak.

_Bagian terkait · fishSpecies.ts, wildlife.ts, shaders.ts_

<a id="t20"></a>

## 20 · Paus 25 meter dan kawanan lumba-lumba

**Target yang terlihat**

Lereng menghilang perlahan dan pod mengantar pengunjung ke pertemuan dengan paus biru berskala dunia.

**Perubahan di ruang kerja**

Rombongan pelagis, paus 25 m dan lintasan lumba-lumba tersedia dari daftar ekspedisi. Titik datang dihitung dari arah gerak paus agar tubuh dibaca dari samping.

**Langkah kerja terperinci**

1. Bentuk tebing bertingkat dan retakan. Pakai pelunturan warna dan partikel sebagai pembanding jarak sehingga laut lepas tidak terasa berupa ruang kosong.
2. Bedakan orca, paus dan lumba-lumba melalui dahi, moncong, lipatan tenggorokan, pola kulit, ekor horizontal dan sirip. Gerakkan ekor secara vertikal dengan periode sesuai ukuran.
3. Sinkronkan semburan napas dengan permukaan dan gelombang. Atur formasi serta lintasan berpapasan. Kamera pengamatan bisa dibatalkan setiap saat.

**Bukti atau titik pemeriksaan**

Buka Paus dan lumba-lumba dan lihat arah gerak dari titik tiba.

**Uji penerimaan sebelum rilis**

Ukur panjang model. Berenang di bawah, sisi dan belakang paus. Periksa pergantian menjadi paus dan jalur yang cukup luas. Rekam dari lereng dalam satu pengambilan.

**Sisa pekerjaan dan risiko**

Pastikan kepala dan ekor tidak menembus permukaan pada dasar dangkal sepanjang satu orbit.

**Jalur pemulihan**

Kurangi anggota jauh, pertahankan paus, jalur keluar dan satu pembanding skala.

_Bagian terkait · coast.ts, noise.ts, fishSpecies.ts_

<a id="t21"></a>

## 21 · Empat ruang goa yang bisa dikenali

**Target yang terlihat**

Masuk lewat batu, temukan ruang gema dan kubah bercahaya, lalu kembali dengan mengikuti tanda alami.

**Perubahan di ruang kerja**

Goa, pintu keluar dan jalur perpindahan jauh tersedia. Pintu masuk dapat dikenali oleh status lokasi.

**Langkah kerja terperinci**

1. Gunakan empat pusat ruang yang sudah ada. Beri bentuk, palet, organisme dan pantulan suara berbeda. Ganti bentuk lorong yang terlalu seragam dan hilangkan ujung kolom cahaya persegi.
2. Samakan permukaan visual dengan dinding, atap dan lantai tabrakan. Sediakan jalur lebar atau pilihan berganti bentuk tanpa kehilangan progres untuk hewan besar.
3. Tampilkan pola organisme penunjuk keluar, simbol arah dan peta opsional. Tambahkan pertemuan satwa langka dan tombol kembali ke mulut goa.

**Bukti atau titik pemeriksaan**

Masuk dari ekspedisi dan uji portal dari ujung peta. Keluar menuju mulut goa.

**Uji penerimaan sebelum rilis**

Masuk dari laut dan pusaran. Lintasi empat ruang dua arah pada Low dan High. Tidak ada tembus atap, layar hitam atau pintu satu arah yang menjebak.

**Sisa pekerjaan dan risiko**

Bedakan suara dan tengara setiap ruang. Tinjau jalur pulang tanpa peta.

**Jalur pemulihan**

Tutup cabang bermasalah dengan penanda sementara. Pertahankan ruang utama dan jalan pulang.

_Bagian terkait · seaCave.ts, noise.ts, colliders.ts_

<a id="t22"></a>

## 22 · Palung dan kehidupan di sekitar kerangka paus

**Target yang terlihat**

Sorot ikan lentera membuka jalan ke kerangka paus dan publikasi CoSciTech setelah cahaya permukaan meredup.

**Perubahan di ruang kerja**

Rusuk dan rahang sekarang diletakkan pada tepian pasir yang diratakan dengan transisi bertahap. Ikan lentera membawa publikasi dan pencahayaan papan tetap mandiri.

**Langkah kerja terperinci**

1. Sambungkan potongan medan menuju lantai palung. Pisahkan lokasi ventilasi dan kerangka. Redupkan warna hangat secara bertahap.
2. Bentuk tengkorak, rahang, tulang belakang, rusuk dengan ukuran bervariasi dan bagian yang terkubur sedimen. Gunakan bayangan kontak serta fauna dasar di sekitarnya.
3. Tata partikel dan kilau berjangkauan pendek. Arahkan ikan lentera di sela tulang tanpa menembusnya. Pulihkan posisi setelah artikel ditutup.

**Bukti atau titik pemeriksaan**

Sebelum penyesuaian dasar, rusuk tertimbun. Foto setelah perbaikan memperlihatkan ruas tulang, rusuk dan rahang bersama ikan lentera.

**Uji penerimaan sebelum rilis**

Turun manual dan langsung. Periksa pada tiga kedalaman dan Low. Pembaca tetap mampu mengenali kontur, membuka artikel dan menemukan jalan naik.

**Sisa pekerjaan dan risiko**

Cek kontras biota pada kualitas terendah serta hubungan bacaan dengan titik fokus setempat.

**Jalur pemulihan**

Gunakan cahaya minimum serta lokasi artikel tetap jika navigasi hewan bermasalah.

_Bagian terkait · coast.ts, wildlife.ts, reefWorld.ts_

<a id="t23"></a>

## 23 · Villa pesisir yang dapat dimasuki

**Target yang terlihat**

Berjalan dari pasir melalui teras ke ruang karya dan ruang baca. Jendela membingkai mercusuar, kapal serta laut.

**Perubahan di ruang kerja**

Atap miring, balok, susuran, lampu teras, rak buku, meja dan tanaman berpadu dalam geometri statis. Tiga karya pilihan dan bacaan memiliki titik interaksi di dalam bangunan.

**Langkah kerja terperinci**

1. Gunakan tangga masuk akal, sambungan kolom, kisi kayu, atap berlapis dan bukaan lebar dengan skala pintu berdasarkan tinggi tokoh. Hubungkan bahan bangunan dengan kayu dermaga.
2. Tata interior dengan meja kerja Ilmi, rak publikasi dan maket proyek yang benar-benar dapat dibuka. Hindari benda hias menyerupai tombol interaktif.
3. Tambahkan bayangan atap, suara langkah per bahan, transisi basah ke kering dan pencahayaan malam dari dalam. Sembunyikan interior yang tidak terlihat.

**Bukti atau titik pemeriksaan**

Kamera awal terhalang atap, lalu peti bercahaya sempat menutupi jalur pemain. Kamera didekatkan dan koleksi dipindahkan ke sisi ruangan. Dari pantai, berjalan lurus membawa pemain ke lantai pada y 4,45 di desktop dan ponsel.

**Uji penerimaan sebelum rilis**

Tempuh pantai ke meja, buka tiga karya lalu pulang dengan keyboard dan sentuh. Cek anak tangga, ambang pintu dan sudut sempit serta bandingkan siang malam.

**Sisa pekerjaan dan risiko**

Uji tepi undakan, sudut furnitur dan perubahan kamera saat pemain meninggalkan teras.

**Jalur pemulihan**

Pertahankan teras serta rak terbuka sebagai akses alternatif jika bagian interior perlu ditutup.

_Bagian terkait · coast.ts, pierAndBeach.ts, colliders.ts_

<a id="t24"></a>

## 24 · Manusia dan kehidupan pantai

**Target yang terlihat**

Pengunjung pantai berjalan berpasangan, beristirahat, membaca di teras dan memperhatikan kapal. Pemain bisa beralih ke mode manusia.

**Perubahan di ruang kerja**

Bahu, leher, siku, lutut, telapak, sandal, rambut, pakaian dan ekspresi dibedakan. Langkah mengikuti perpindahan posisi.

**Langkah kerja terperinci**

1. Ganti bentuk kotak dengan anatomi kepala, leher, bahu, siku, pinggul, lutut, pergelangan serta telapak. Bedakan siluet dan cara berjalan melalui proporsi serta pakaian.
2. Sesuaikan panjang langkah dengan jarak. Tandai fase tumpuan kaki, ikuti kemiringan pasir dan alihkan berat ketika menaiki tangga. Hindari kaki meluncur atau tertanam.
3. Buat rutinitas sederhana dengan tujuan, antrean, jarak aman dan gerak saat menunggu. Gunakan model sederhana untuk kerumunan jauh dan tingkatkan detail wajah ketika dekat.

**Bukti atau titik pemeriksaan**

Pemain berjalan dari pasir sampai ke dalam villa. Pengunjung tangga dan pengunjung teras terlihat selama kunjungan.

**Uji penerimaan sebelum rilis**

Rekam jalan, lari, duduk, putar balik, naik tangga dan lompatan kembali ke air. Amati dua menit agar orang tidak menembus meja, pagar atau satu sama lain.

**Sisa pekerjaan dan risiko**

Perinci gerak tangan saat membaca dan transisi berpasangan. Uji pijakan di perbatasan air.

**Jalur pemulihan**

Kurangi populasi jauh terlebih dahulu. Pemain, transisi ke air dan akses villa harus tetap tersedia.

_Bagian terkait · coast.ts, OceanWorld.ts, animasi tokoh_

<a id="t25"></a>

## 25 · Cuaca, pusaran dan ruang suara

**Target yang terlihat**

Sepuluh cuaca mengubah ombak, pakaian cahaya dan bunyi. Kilat memantul di permukaan sebelum guntur terdengar.

**Perubahan di ruang kerja**

Pilihan cuaca, siklus, musik, badai, kilat dan pusaran tersedia melalui setelan dan ekspedisi.

**Langkah kerja terperinci**

1. Satukan waktu gelombang antara shader, perahu, busa dan batas pendengaran di permukaan. Sesuaikan cuaca dengan lokasi dan transisi menyelam.
2. Bentuk awan berlapis, hujan miring, percikan dan cabang petir. Batasi kecerahan dan sediakan opsi mengurangi kilatan serta goyangan secara terpisah.
3. Perlihatkan arah rotasi pusaran sejak jauh dan jalan menjauh sebelum tertangkap. Hubungkan perjalanan menuju goa dengan transisi audio dan kamera yang mulus.

**Bukti atau titik pemeriksaan**

Kunjungi pusaran dan ubah cuaca kembali ke cerah. Uji volume dari menu.

**Uji penerimaan sebelum rilis**

Uji 10 cuaca pada pantai dan bawah air. Mute harus bertahan saat masuk goa dan memuat ulang. Tidak ada perahu melayang atau layar putih penuh saat kilat.

**Sisa pekerjaan dan risiko**

Dengarkan arah dan waktu guntur di perangkat nyata, periksa kilat dengan pengurangan gerak.

**Jalur pemulihan**

Pertahankan cuaca cerah yang stabil, opsi senyap, dan akses langsung ke goa.

_Bagian terkait · weatherSystem.ts, maelstrom.ts, audio.ts_

<a id="t26"></a>

## 26 · Ensiklopedia 174 biota yang dapat diamati

**Target yang terlihat**

Lihat hewan di habitatnya, identifikasi dan buka catatan perilakunya. Koleksi membantu menemukan lokasi tanpa memaksa penyelesaian permainan.

**Perubahan di ruang kerja**

Daftar 174 biota dapat disaring menurut nama, kelompok dan status penemuan. Angka koleksi ada di pratinjau.

**Langkah kerja terperinci**

1. Audit seluruh ID, habitat, rentang kedalaman, ukuran, bentuk dan bahan. Susun lembar siluet per kelompok. Hindari menyebut 174 model unik jika bentuknya masih memakai satu rig bersama.
2. Bedakan renang lateral, kayuhan, gerak medusa, gerak dasar dan meluncur. Terapkan pemisahan, penyelarasan arah, fokus kawanan dan penghindaran rintangan.
3. Sediakan filter habitat, favorit dan pencarian nama. Ketika data perilaku belum terverifikasi, gunakan deskripsi permainan dan hindari klaim ilmiah.

**Bukti atau titik pemeriksaan**

Buka Biota saat koleksi kosong dan setelah memasuki gerbang. Bandingkan hitungan.

**Uji penerimaan sebelum rilis**

Cocokkan 174 ID dan pastikan setiap jenis punya titik temuan yang bisa dicapai. Periksa sampel tiap kelompok pada tiga jarak dan muat ulang progres.

**Sisa pekerjaan dan risiko**

Jumlah entri katalog tidak menyatakan bahwa semua model sudah memiliki detail anatomi unik.

**Jalur pemulihan**

Kembalikan bentuk bersama yang stabil untuk spesies bermasalah. ID koleksi tidak berubah.

_Bagian terkait · catalog.ts, BiosphereSystem.ts, geometries.ts_

<a id="t27"></a>

## 27 · Kamera foto dan album penyelaman

**Target yang terlihat**

Bekukan momen bersama paus atau di gerbang karang. Atur kamera, sembunyikan HUD dan simpan foto lokal.

**Perubahan di ruang kerja**

Cuplikan tanpa teks antarmuka diambil saat menu dibuka. Foto dapat diunduh sebagai JPEG. Enam foto terbaru disimpan di memori tab, dapat dihapus dan hilang setelah muat ulang.

**Langkah kerja terperinci**

1. Pisahkan kamera foto dari posisi pemain. Beri batas agar tidak tembus permukaan serta tombol kembali ke orientasi sebelumnya.
2. Sediakan pilihan bersih, nama lokasi atau catatan spesies. Tampilkan pratinjau sebelum unduh. Simpan hanya setelah tindakan pengunjung tanpa unggahan otomatis.
3. Ambil gambar melalui target render sementara dengan batas piksel sesuai perangkat. Lepaskan memori segera. Hindari membekukan waktu papan peringkat saat lomba.

**Bukti atau titik pemeriksaan**

Tambahkan satu foto dari pratinjau. Kedua ukuran menghasilkan berkas JPEG berisi data. Foto disimpan di perangkat.

**Uji penerimaan sebelum rilis**

Simpan sepuluh gambar berurutan dan batalkan sekali. Cek orientasi, warna, kegagalan memori, gambar hitam dan pemulihan kontrol. Tidak ada nama atau nomor pribadi ikut tercetak.

**Sisa pekerjaan dan risiko**

Uji penyimpanan pada iOS, batas ruang lokal dan pemilihan resolusi foto.

**Jalur pemulihan**

Pertahankan fungsi sembunyikan HUD dan tangkapan beresolusi layar jika ekspor besar gagal.

_Bagian terkait · OceanWorld.ts, index.astro, menu kamera_

<a id="t28"></a>

## 28 · Misi, koleksi dan ruang ganti ikan

**Target yang terlihat**

Pilih spesies yang sudah terbuka sambil melihat gerakan sebenarnya. Setiap misi menjelaskan tempat dan imbalannya.

**Perubahan di ruang kerja**

Panel gaya, warna, evolusi, indikator penemuan dan misi tersedia. Progres memengaruhi pilihan spesies.

**Langkah kerja terperinci**

1. Tata delapan jalur spesies dengan kebutuhan misi dan XP yang dapat dipahami. Jangan mengubah spesies pilihan ketika melintasi pemicu berikutnya tanpa kendali pengunjung.
2. Tampilkan pratinjau sisi dan depan untuk warna, pola, aksesori serta cahaya. Pertahankan iris, mulut dan ciri khas anatomi ketika warna diganti.
3. Buat misi opsional yang menghubungkan eksplorasi dengan proyek, publikasi dan ekosistem. Tidak ada konten profesional terkunci di balik skor.

**Bukti atau titik pemeriksaan**

Buka Rona, ubah pilihan, lanjutkan ke Evolusi dan Misi tanpa keluar dari menu.

**Uji penerimaan sebelum rilis**

Gunakan profil kosong serta lama. Coba syarat persis di bawah dan tepat saat ambang terbuka, pemuatan ulang, reset tampilan dan ganti spesies di ruang sempit.

**Sisa pekerjaan dan risiko**

Tinjau ekonomi koin dari profil baru sampai tahap terakhir dan pemulihan semua penampilan.

**Jalur pemulihan**

Buka pemilih dasar dan pulihkan profil lokal terakhir tanpa menghapus koleksi atau gaya.

_Bagian terkait · portfolioStore.ts, fishSpecies.ts, OceanWorld.ts_

<a id="t29"></a>

## 29 · Balap arus dan papan dua gurita

**Pembaruan permainan setelah koreksi tahap 1–8**

Sirkuit tertutup sepanjang 488,51 m dilalui tiga kali. Ada 21 titik per lap, arus lateral yang semakin kuat, percepatan beruntun, pelampung berduri bergerak, semburan, pecahan, perlambatan dan dorongan. Minimal 12 penguat dan kombo 3 untuk mencatat peringkat. Waktu latihan tetap terlihat. Catatan sebelumnya tetap tersimpan terpisah.

Chrome desktop mencatat 81,322 detik dalam uji awal. Versi ini masih terlalu mudah. Setelah perbaikan, simulasi logika pada 20, 60 dan 120 Hz tanpa membelok menghasilkan kombo 2 sehingga gagal lolos pada ketiganya. Kendali terarah lulus ketiganya. Di Chrome 390 × 844 dengan input keyboard, uji menghasilkan 25,226 + 25,145 + 25,427 = 75,798 detik, 25 penguat, 2 benturan dan kombo 7. Balap lagi kembali ke lap 1, gerbang 0. Pemeriksaan 22.000 sampel melintang terhadap tinggi dasar laut menghasilkan jarak minimal 6,02 m sebelum dekorasi. Masih perlu uji stik di ponsel fisik dan permainan kompetitif dengan banyak pemain.

**Revisi atas masukan pemain**

1. Jadikan lintasan sirkuit tiga lap yang benar-benar kembali ke awal. Tiap lap memperkuat arus samping, mengubah posisi rintangan dan menampilkan waktu antara. Periksa kesinambungan posisi serta arah kamera di sambungan lap.
2. Ganti tabung garis yang statis dengan aliran partikel searah lintasan, pita riak dan gerbang berbentuk jelas. Tampilkan petunjuk berikutnya sejak jauh. Saat keluar dari balap singkirkan semua dekorasi lomba dari jalur wisata.
3. Tambahkan pelampung peledak dengan tanda bahaya, jarak aman, dorongan menjauh, hilangnya kecepatan dan semburan gelembung. Uji jalur aman serta tabrakan. Hindari lampu berkedip dan hentikan guncangan saat preferensi minim gerak aktif.
4. Tawarkan risiko dan hadiah melalui jalur penguat beruntun, rekap tiga waktu, catatan tabrakan dan kesempatan mengulang. Pisahkan rekor lama dari sirkuit baru. Periksa mulai, keluar, mulai lagi, berpindah tab dan kendali sentuh.


**Target yang terlihat**

Ikuti gerbang arus, hindari ubur-ubur dan lihat waktu terbaik. Dua gurita mengangkat papan hasil dengan gerakan saling tarik singkat.

**Perubahan di ruang kerja**

Gerbang arus, waktu putaran, umpan balik, peringkat dan pasangan gurita menggunakan satu sesi permainan.

**Langkah kerja terperinci**

1. Buat arah masuk terlihat jelas sebelum mulai. Bedakan pintu penguat dan bahaya dengan bentuk serta warna. Kurangi efek tabung di luar lomba.
2. Ukur waktu dengan jam monotonic, validasi gerbang berurutan dan pisahkan rekor latihan dari hasil kompetitif. Tahan input ganda dan tangani kehilangan fokus.
3. Selaraskan efek tong, gelembung, serpihan dan kembali dari gerak lambat. Beri mode minim gerak. Pisahkan peringkat perangkat dan global dengan label yang jelas.

**Bukti atau titik pemeriksaan**

Dua putaran terpisah, masing-masing satu di desktop dan emulasi ponsel, mencapai progres 1. Papan peringkat lokal muncul dan misi balap tercatat.

**Uji penerimaan sebelum rilis**

Selesaikan lomba normal, ulang, batal, tab tersembunyi, koneksi putus dan kembali. Uji nama panjang serta tombol tutup ketika dua gurita masuk.

**Sisa pekerjaan dan risiko**

Uji beberapa pemain sungguhan dan latensi jaringan jika layanan sinkronisasi diaktifkan.

**Jalur pemulihan**

Gunakan papan waktu lokal, tahan pengiriman skor bermasalah dan biarkan latihan berjalan.

_Bagian terkait · current.ts, octopusShowcase.ts, api/ocean.js_

<a id="t30"></a>

## 30 · Progres dan kepercayaan pengunjung

**Target yang terlihat**

Setiap penyimpanan menyatakan apakah data ada di perangkat atau tersinkron. Pengunjung dapat mengekspor, memulihkan dan menghapus salinan lokal secara sadar.

**Perubahan di ruang kerja**

Berkas JSON berversi memuat progres tanpa nomor telepon. Pemeriksaan struktur, nilai XP, misi, jenis dan warna dilakukan sebelum pemulihan. Ada konfirmasi perubahan dan reset. Profil WA lama tetap opsional.

**Langkah kerja terperinci**

1. Versikan format penyimpanan, periksa struktur impor dan tampilkan perbedaan sebelum menimpa. Pisahkan pengaturan, koleksi, skor, dan data kontak.
2. Hindari nomor pribadi dalam URL, kunci penyimpanan baru, log dan daftar peringkat. Terapkan migrasi data lama yang dapat dibatalkan. Jelaskan fungsi kode pemulihan dan retensi.
3. Aktifkan sinkronisasi setelah konfigurasi server tersedia dan pengujian terisolasi lulus. Tangani batas permintaan, waktu tunggu dan konflik versi tanpa menimpa kemajuan diam-diam.

**Bukti atau titik pemeriksaan**

Berkas versi 1 berhasil diekspor. Impor berisi XP negatif ditolak. Setelah berkas sah diimpor, XP 130, spesies dan zona tetap sesuai. Uji unit penyimpanan lulus.

**Uji penerimaan sebelum rilis**

Uji data rusak, penyimpanan ditolak, dua tab, putus jaringan dan profil contoh lintas perangkat. Periksa data publik dan status kegagalan. Catat hasil simulasi terpisah dari layanan langsung.

**Sisa pekerjaan dan risiko**

Sebelum membuka sinkronisasi publik, uji persetujuan, penghapusan, batas layanan dan kegagalan koneksi dengan akun uji.

**Jalur pemulihan**

Nonaktifkan integrasi daring saja dan pertahankan impor serta ekspor lokal yang tervalidasi.

_Bagian terkait · api/ocean.js, tests/ocean.test.js, portfolioStore.ts_

<a id="t31"></a>

## 31 · Studio konten untuk pemilik

**Target yang terlihat**

Admin memperlihatkan pratinjau karya, tautan bermasalah dan dampak perubahan sebelum simpan. Pengunjung bisa membedakan demo lokal dari penerbitan.

**Perubahan di ruang kerja**

Sepuluh tab admin dan simpan dev dipertahankan. Pratinjau draf proyek berubah saat mengetik. Pengaturan memperlihatkan jumlah entri dan format tautan. Impor memeriksa ID dan menampilkan perubahan jumlah sebelum disimpan.

**Langkah kerja terperinci**

1. Pertahankan 10 tab serta impor ekspor. Bedakan simpan browser, simpan ke disk saat pengembangan dan status publik. Kode lokal tidak digunakan sebagai autentikasi server.
2. Buat validasi ID, tautan dan jumlah sebelum sesudah impor. Beri pratinjau kartu, peringatan perubahan belum disimpan serta tindakan batal.
3. Uji penerbitan CV, peta dan proyek dari sumber yang sama. Cegah perubahan data uji menyentuh data asli. Pertahankan noindex dan jalur simpan khusus pengembangan.

**Bukti atau titik pemeriksaan**

Semua sepuluh tab dapat dipilih. Pratinjau draf kosong muncul. Pemeriksa format di Pengaturan menghitung 17 proyek, 8 publikasi dan 0 tautan berformat keliru. Status hidup tautan eksternal belum diuji.

**Uji penerimaan sebelum rilis**

Jalankan 10 tab dengan salinan contoh, uji tambah, ubah, urut, impor invalid dan batal. Pastikan 35 kepanitiaan, 8 publikasi dan 17 proyek asli tetap ada.

**Sisa pekerjaan dan risiko**

Pratinjau draf lokal dapat berbeda dari HTML statis sampai build diterbitkan. Uji impor dan pemulihan memakai salinan.

**Jalur pemulihan**

Kembali ke ekspor JSON dan pemulihan cadangan jika editor baru gagal. Jangan hapus data pengunjung.

_Bagian terkait · admin.astro, portfolioStore.ts, astro.config.mjs_

<a id="t32"></a>

## 32 · Aksesibilitas, luring dan pemulihan

**Target yang terlihat**

Situs menangani kegagalan jaringan, pembaruan cache dan kehilangan WebGL tanpa menjebak pembaca di layar kosong.

**Perubahan di ruang kerja**

Cache v13 hanya membersihkan keluarga cache aplikasi, mengecualikan API dan menyiapkan CV, katalog dan perpustakaan. Skrip halaman kecil dipisah agar sesuai CSP.

**Langkah kerja terperinci**

1. Audit fokus modal, tombol Escape, urutan tab, nama kontrol sentuh, teks alternatif dan ukuran huruf. Uji gerak minimum sejak tahap pertama dan telusuri kembali semua alur di sini.
2. Pisahkan cache shell aplikasi dengan data privat. Hapus hanya cache milik aplikasi ini. Sediakan navigasi cadangan HTML untuk dokumen saja dan pemberitahuan versi baru.
3. Simpan keadaan sebelum pemulihan konteks. Hentikan simulasi yang tidak perlu di latar. Pakai tautan CV jika pemulihan tidak berhasil.

**Bukti atau titik pemeriksaan**

Pencarian dan presensi yang sempat diblokir CSP berhasil setelah skrip dipisah. Sesudah kunjungan tersambung, muat ulang CV tanpa jaringan menampilkan nama Ilmi pada kedua ukuran.

**Uji penerimaan sebelum rilis**

Uji pemuatan pertama, kunjungan ulang, offline setelah kunjungan, versi sebelumnya, kontras, pembesaran, pembaca layar, rotasi serta kehilangan konteks. Catat perangkat yang belum tersedia.

**Sisa pekerjaan dan risiko**

Uji perangkat kehabisan memori, kehilangan konteks WebGL dan penggunaan luring setelah pembaruan versi.

**Jalur pemulihan**

Gunakan halaman statis dan jalur jaringan langsung jika cache baru gagal. Pertahankan akses CV dan cadangan lokal.

_Bagian terkait · sw.js, sw-register.js, BaseLayout.astro, global.css_

<a id="t33"></a>

## 33 · Tur pilihan Ilmi dan peninjauan akhir

**Target yang terlihat**

Tawarkan perjalanan ringkas dari Oyen ke gerbang, tiga karya, satu momen laut lepas dan kontak. Pengunjung bebas menghentikannya di setiap titik.

**Perubahan di ruang kerja**

Tur enam titik tersedia dari menu. Pengunjung memilih langkah dan dapat berhenti kapan saja. Gambar berbagi diambil dari tampilan situs pada 1200 × 630.

**Langkah kerja terperinci**

1. Buat tur opsional 60 sampai 90 detik. Utamakan Gurindam, proyek klien dan OneQR. Jangan memutar sendiri ketika halaman dibuka. Tampilkan daftar tujuan ekuivalen untuk layar ringan.
2. Rekam galeri akhir semua skenario di desktop dan seluler, perbarui OG 1200 × 630, cache dan daftar aset berlisensi. Periksa performa setelah integrasi penuh.
3. Periksa data dan tautan, admin, rute statis, bunyi, sentuh, CSP, pemulihan, profil lama dan panggilan layanan. Susun catatan versi, kekurangan, bukti dan jalur kembali sebelum peninjauan publik.

**Bukti atau titik pemeriksaan**

Di kedua ukuran, uji menyusuri gerbang, Gurindam, Nail Art, OneQR, paus dan profil sampai tombol Selesai menutup tur.

**Uji penerimaan sebelum rilis**

Jalankan skenario perekrut 15 detik, penjelajah lima menit, tur, dan sesi panjang 30 menit. Tidak ada galat konsol, pelanggaran CSP atau layar hitam. Semua bukti per tahap harus tersedia sebelum dinyatakan tuntas.

**Sisa pekerjaan dan risiko**

Pengujian lanjutan di perangkat fisik dan penilaian artistik tetap terbuka.

**Jalur pemulihan**

Jika tur gagal, pertahankan pembuka dan navigasi bebas. Bila rilis bermasalah, gunakan versi terakhir yang lulus beserta aset yang sesuai.

_Bagian terkait · seluruh situs, vercel.json, public/og-image.png, pengujian akhir_
