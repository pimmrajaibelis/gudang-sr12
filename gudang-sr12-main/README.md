# GudangSync — Starter Dashboard Inventori

Dashboard Next.js untuk mengelola data inventori secara lokal, impor/ekspor Excel `.xlsx` dan CSV, serta halaman persiapan integrasi marketplace.

## Fitur
- Dashboard ringkasan stok, nilai persediaan, dan stok hampir habis.
- Tambah, edit, hapus, cari, dan filter produk.
- Impor Excel `.xlsx` / `.xls` dan CSV dengan kolom `SKU` dan `Nama Produk` wajib; kolom lain opsional.
- Ekspor workbook Excel `.xlsx` dengan nama tetap `GudangSync-Inventori.xlsx`.
- SKU yang sudah ada akan diperbarui saat impor; SKU baru akan ditambahkan. Produk yang tidak ada di file impor tidak dihapus.
- Data disimpan pada `localStorage` browser yang sedang digunakan.
- Halaman persiapan integrasi Shopee Open Platform.
; npm- UI responsif untuk desktop dan perangkat seluler.

## Riwayat stok
Menu **Riwayat Stok** mencatat setiap perubahan stok fisik: siapa, kapan, berapa (sebelum → sesudah), dan kenapa. Pencatatan otomatis di server, satu transaksi dengan perubahan stoknya:

| Jenis | Kapan tercatat |
| --- | --- |
| Stok awal | Produk baru ditambahkan (dari web, impor, atau Google Sheet) |
| Barang keluar | Invoice pengeluaran (nomor invoice ikut tersimpan) |
| Koreksi stok | Stok diubah lewat Edit produk (kolom alasan muncul saat angka stok diubah) |
| Impor data | Impor Excel/CSV mengubah stok |
| Google Sheet | Stok diubah di sheet lalu tersinkron ke web |
| Produk dihapus | Produk dihapus saat masih punya stok |

Semua role bisa melihat; ekspor CSV butuh izin ekspor data. Klik SKU di tabel (atau tombol ↺ di Produk & Stok) untuk melihat riwayat satu produk. Riwayat hanya ditambah, tidak diubah, dan bertahan walau produknya dihapus. Tabel `StockMovement` dibuat oleh migrasi `20261214000000_stock_movements`: jalankan `npx prisma migrate deploy` sebelum memakai fitur ini. Perubahan yang terjadi sebelum migrasi tidak punya riwayat.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` atau port yang dicetak Next.js.

## Format impor dan ekspor Excel

Gunakan tombol **Ekspor Excel** untuk mengunduh `GudangSync-Inventori.xlsx`. Edit file tersebut di Microsoft Excel, lalu pilih **Impor Excel** untuk memasukkan perubahan kembali. Nama file ekspor tetap sama setiap kali diunduh. Browser membuat unduhan baru; file yang sudah tersimpan di komputer atau link berbagi cloud tidak ditimpa otomatis.

Sheet pertama dibaca dengan header:

`SKU,Nama Produk,Kategori,Stok Fisik,Stok Dipesan,Stok Tersedia,Harga,Lokasi,Diperbarui`

Kolom minimal yang dibutuhkan: `SKU` dan `Nama Produk`. Jika SKU sudah ada, baris impor memperbarui produk tersebut.

## Format impor CSV

CSV tetap didukung untuk kompatibilitas. Kolom minimal yang dibutuhkan adalah `SKU` dan `Nama Produk`.

## Batasan penting

Versi ini belum terhubung ke API Shopee, belum menggunakan autentikasi, dan belum menyimpan data ke database server. Data tersimpan hanya pada browser/perangkat ini dan tidak otomatis dibagikan ke perangkat lain. Fitur sinkronisasi Shopee baru dapat diimplementasikan setelah akses aplikasi Shopee Open Platform dan izin yang diperlukan tersedia. Impor/ekspor Excel berjalan di browser dan tidak mengubah file asli di OneDrive/Google Drive secara otomatis.

## API kustom untuk sinkronisasi stok

Buka menu **Sinkronisasi API** pada aplikasi. Isi URL dasar, path endpoint produk, header autentikasi, dan token jika API Anda memerlukannya. Tombol **Tes koneksi** memeriksa apakah endpoint merespons; **Ambil stok dari API** membaca data lalu menggabungkannya berdasarkan SKU; **Kirim stok ke API** mengirim payload JSON.

Kontrak endpoint yang didukung:

- `GET {URL_DASAR}{PATH_PRODUK}` mengembalikan array produk `[{"sku":"SKU-001","name":"Nama produk","stock":10,"reserved":0,"price":1000,"category":"Umum","location":"Gudang utama"}]` atau objek `{"products":[...]}`.
- `POST {URL_DASAR}{PATH_PRODUK}` menerima JSON `{"products":[...]}`.
- Jika menggunakan bearer token, set header menjadi `Authorization` dan prefix `Bearer `. Untuk API key dengan header khusus, isi nama header dan kosongkan prefix jika tidak diperlukan.

**Penting:** implementasi ini adalah konektor REST generik, bukan integrasi otomatis untuk semua format API. API tujuan harus mendukung kontrak di atas atau disesuaikan. Shopee Open Platform memakai autentikasi/tanda tangan request resmi dan tidak bisa terhubung hanya dengan URL + API key generik. Pengaturan koneksi disimpan pada browser perangkat ini; gunakan token berizin terbatas, jangan gunakan token admin permanen, dan pindahkan rahasia ke penyimpanan server yang terlindungi sebelum digunakan banyak pengguna/produksi.


## Mode mandiri dan persiapan API marketplace

GudangSync tetap dapat dibuka dan digunakan tanpa kredensial marketplace.
Kosongkan seluruh variabel `SHOPEE_*` dan `TIKTOK_*` serta biarkan flag
`SHOPEE_ENABLED` dan `TIKTOK_SHOP_ENABLED` bernilai `false`.

### Tempat konfigurasi API

1. Salin `.env.example` menjadi `.env` di folder utama project.
2. Simpan kredensial Shopee hanya pada variabel `SHOPEE_*`.
3. Simpan kredensial TikTok Shop hanya pada variabel `TIKTOK_*`.
4. Setelah akses API resmi didapat dan adapter sudah diimplementasikan,
   ubah flag terkait menjadi `true`, lalu restart server.
5. Jangan pernah mengisi kredensial marketplace ke variabel `NEXT_PUBLIC_*`,
   source code frontend, atau mengirimkannya ke GitHub.

Endpoint `GET /api/integrations/status` hanya menampilkan status aktif/tidak
aktif tanpa membocorkan nilai rahasia.

### Batasan integrasi saat ini

Paket ini menyiapkan lokasi konfigurasi dan pemeriksaan status API. Ini
**belum** merupakan integrasi Shopee/TikTok Shop yang aktif: adapter resmi,
tanda tangan/autentikasi request, refresh token, webhook pesanan, deduplikasi
event, antrean retry, serta pembaruan stok ke marketplace masih harus dibuat
dan diuji setelah akses developer dan izin toko tersedia.

Aplikasi yang ada masih menyimpan produk di `localStorage` browser. Karena
itu, mode mandiri saat ini cocok untuk penggunaan pada browser/perangkat
yang sama, tetapi belum menjadi database pusat multi-perangkat. Untuk
sinkronisasi stok lintas perangkat dan marketplace secara andal, tahap
berikutnya adalah memindahkan inventori dan transaksi ke database server
dengan transaksi atomik sebelum mengaktifkan konektor marketplace.


## Login & Role (Owner / Admin / Staf)

Aplikasi sekarang wajib login. Hanya ada 3 role:

| Fitur | Owner | Admin | Staf |
|---|:-:|:-:|:-:|
| Ringkasan & lihat produk | ✓ | ✓ | ✓ |
| Keluarkan barang (invoice) | ✓ | ✓ | ✓ |
| Tambah / edit produk | ✓ | ✓ | — |
| Impor & ekspor Excel/CSV | ✓ | ✓ | — |
| Ubah batas stok | ✓ | ✓ | — |
| Hapus produk / hapus semua | ✓ | — | — |
| Sinkronisasi API | ✓ | — | — |
| Kelola pengguna | ✓ | — | — |

Matriks ada di `src/lib/permissions.ts` (satu-satunya tempat yang perlu diubah).

### Setup
1. Isi `SESSION_SECRET` (minimal 32 karakter, `openssl rand -base64 48`) di `.env`.
2. `npx prisma migrate deploy && npx prisma generate`
3. Buat akun Owner: `SEED_OWNER_EMAIL=... SEED_OWNER_PASSWORD=... SEED_OWNER_NAME=... npm run seed`
4. `npm run dev`, buka `/login`. Owner menambah Admin/Staf dari menu **Pengguna**.

Catatan: data produk masih di `localStorage`, jadi pembatasan role pada data produk hanya berlaku di tampilan. Yang dijaga di server: `/api/custom-sync`, `/api/users`, dan route notifikasi. Pindahkan produk ke database agar semua aksi stok ikut dijaga server.

## Streak api Dusi
Api di sidebar menyala saat user login (atau membuka dashboard dengan sesi aktif) dan berevolusi seiring streak harian.

| Streak | Tahap |
|---|---|
| Day 1 | Percikan Kecil |
| Day 7 | Api Bertumbuh |
| Day 30 | Api Berkobar |
| Day 100 | Api Mistik |
| Day 365 | Inferno Legendaris |
| Day 1000 | Api Abadi |

- Satu check-in per hari kalender WIB. Hari berikutnya = streak + 1. Melewatkan satu hari penuh = api padam, nyala lagi dari Day 1.
- Ambang evolusi: `STAGES[].from` di `src/lib/streak-shared.ts`. Zona waktu: `STREAK_TZ_OFFSET_HOURS`.
- Setelah update: `npx prisma migrate deploy && npx prisma generate` (kolom baru `streakCount`, `bestStreak`, `lastStreakDate`).
- Pratinjau semua animasi tanpa menunggu: buka `/?streak=demo` (panel tombol muncul di bawah kartu api, tidak menyimpan data).
- Gambar api ada di `public/flame/stage-1..6.png`.

## Maskot karakter
Lima karakter (Jas, Ninja, Paket, Pemancing, Petani) menggantikan maskot lama. Dipilih di Profil > Appearance, di halaman login, dan dipakai sebagai avatar profil.
- Idle: badan atas bernapas (dada naik-turun) dan tubuh bergoyang pelan. Kaki diam; gambar dipotong di pinggang (`waist` di `src/components/Mascot.tsx`).
- Klik: Jas mengangguk + 👍, Ninja menghilang dalam asap + shuriken, Paket melompat + kardus beterbangan, Pemancing mengayun pancing + ikan melompat, Petani menghentak tanah + sayuran muncrat.
- Tangan: lengan/properti dipisah jadi lapisan sendiri (`public/mascots/<id>-<lengan>.webp`, data posisi + poros bahu di `SKINS[].arms`), jadi bergerak ekspresif saat idle dan klik.
- Gambar: `public/mascots/<id>.webp` (badan tanpa lengan), `<id>-<lengan>.webp` (lengan), `avatar-*.webp` (wajah).

## Semak dan daun
`src/components/LeafBorder.tsx` + `src/app/leaves.css`: hiasan semak dan daun statis (SVG) berwarna sage, krem, dan peach sesuai tema, dengan varian dark mode. Dipakai di dasar halaman login dan di bawah dashboard. Pasang di tempat lain dengan `<LeafBorder className="..." />`.

## Sulur menjuntai
`src/components/VineHang.tsx` (alat gambar bersama di `leafkit.tsx`): tali sulur berdaun, tendril, dan buah/bunga kecil, statis dan berwarna pastel. Menggantung dari tepi bawah header di semua halaman dashboard (`.vn-hang`) dan dari tepi atas layar di halaman login. Pasang di tempat lain dengan `<VineHang className="..." />`.


## Keuangan sederhana (PRD SR12 v0.4, bagian 3.4)
Menu **Keuangan** berisi empat bagian: **Ringkasan**, **Pemasukan**, **Pengeluaran**, **Riwayat**. Tanpa transfer antar-akun, jurnal, buku besar, atau rekonsiliasi.

- Saldo sederhana = saldo awal + pemasukan terkonfirmasi − pengeluaran terkonfirmasi.
- Pembanding **+ / −**: setiap angka dibandingkan dengan periode sebelumnya (Hari ini vs kemarin, 7 hari vs 7 hari sebelumnya, 30 hari vs 30 hari sebelumnya, Bulan ini vs rentang hari yang sama bulan lalu). Hijau = kabar baik, merah = perlu perhatian (pengeluaran naik berwarna merah).
- Invoice dari **Keluarkan Barang** belum dihitung sebagai uang masuk. Muncul di kartu *Menunggu konfirmasi*; tombol **Lunas** membuat catatan pemasukan.
- Koreksi tidak menghapus: catatan diberi status *Dibatalkan* dengan alasan wajib, tidak dihitung ke saldo, tetap tampil di riwayat.
- Riwayat bisa difilter (jenis, tanggal, kata kunci) dan diekspor ke CSV.
- Hak akses (`src/lib/permissions.ts`): `finance:view` dan `finance:write` untuk Owner dan Admin; Staf tidak melihat menu Keuangan.
- Data disimpan di `localStorage` (`gudangsync-finance-v1`) seperti data produk, jadi belum tersinkron antar-perangkat dan pembatasan role hanya di tampilan. Pindahkan ke database server sebelum dipakai banyak pengguna.
- Tombol **Isi data contoh** (saat kosong) memuat data demo yang bisa dihapus dari tab Riwayat.
- Kode: `src/components/FinancePanel.tsx`, gaya: `src/app/finance.css`.

### Posisi menu Keuangan
Desktop: item **Keuangan** berada tepat setelah **Keluarkan Barang** di sidebar. Mobile (<= 760px): nav menjadi kisi 3 kolom tanpa geser, dan Keuangan berada di kolom yang sama tepat di bawah **Keluarkan Barang** (aturan `data-view="finance"` di `src/app/finance.css`). Di mobile header menu tidak lagi menempel (sticky) karena tinggi kisi 3 baris.


## Sinkronisasi Google Spreadsheet dua arah

GudangSync memeriksa perubahan Google Spreadsheet setiap 15 detik ketika halaman GudangSync terbuka dan tab browser aktif. Perubahan stok dari website dikirim ke Google Apps Script setelah jeda singkat. Perubahan dari Spreadsheet akan terbaca pada pemeriksaan berikutnya. Ini adalah sinkronisasi berkala, bukan real-time instan; minimal satu sesi browser GudangSync harus terbuka untuk memperbarui tampilan website.

### Pengaturan

1. Buka Google Spreadsheet, lalu Ekstensi → Apps Script.
2. Salin seluruh `apps-script/Code.gs` dari repositori ini ke editor Apps Script.
3. Ganti nilai `SECRET` dengan rahasia acak panjang. Jangan bagikan rahasia tersebut.
4. Deploy → New deployment → Web app. Pilih Execute as: Me dan akses: Anyone.
5. Masukkan URL `/exec` dan rahasia yang sama ke environment variables server: `GOOGLE_SCRIPT_URL` dan `GOOGLE_SCRIPT_SECRET`.
6. Pastikan `GOOGLE_SHEET_ID` mengarah ke spreadsheet yang benar. Restart/redeploy aplikasi setelah mengubah environment variables.

### Penting tentang rumus stok

Apps Script sengaja tidak menimpa sel tujuan yang berisi rumus (`OVERWRITE_FORMULA = false`). Jika kolom STOK AKHIR di spreadsheet dihitung dengan rumus, perubahan dari website akan ditolak demi menjaga rumus. Agar dua arah bekerja untuk stok tersebut, tentukan satu kolom input stok yang memang boleh diedit (bukan sel rumus), lalu sesuaikan pemetaan kolom parser dan Apps Script ke kolom input itu. Jangan mengaktifkan `OVERWRITE_FORMULA` tanpa memastikan rumus tidak dibutuhkan.

Sinkronisasi membaca Spreadsheet yang dapat diakses publik sebagai pelihat sesuai konfigurasi endpoint saat ini. Jangan menyimpan data rahasia pelanggan pada spreadsheet publik.


## Data di database (produk & invoice)

Produk, stok, dan invoice pengeluaran tersimpan di MySQL (Prisma), bukan lagi di `localStorage`, sehingga semua pengguna dan perangkat melihat data yang sama.

Setelah menimpa file, jalankan sekali:

```bash
npx prisma migrate deploy   # membuat tabel Product & OutgoingInvoice
npx prisma generate
```

- Sinkronisasi Google Sheet ↔ database berjalan di server (`src/lib/sheet-sync.ts`, dipanggil lewat `POST /api/sheet-sync/run`).
- Pengeluaran barang (`POST /api/outgoing`) mengurangi stok dalam satu transaksi database sehingga stok tidak bisa minus walau dua petugas bekerja bersamaan.
- Saat pertama kali login, invoice lama di browser dipindahkan otomatis ke database (satu kali).
- Penguncian sinkronisasi memakai memori proses server; jalankan satu instance aplikasi.

## Masuk dengan QR (scan di kamera HP)
Di halaman login ada tab **Scan QR**. Alurnya seperti "WhatsApp Web":
1. Komputer menampilkan QR (berlaku 2 menit, sekali pakai).
2. Pindai dengan **kamera bawaan HP** → buka tautan → (masuk di HP bila belum) → halaman `/qr` menampilkan perangkat yang meminta masuk → tekan **Izinkan**.
3. Layar login di komputer otomatis masuk sebagai akun yang menyetujui (role mengikuti akun itu).

Keamanan: QR hanya berisi `token` publik, sedangkan `secret` penukar sesi hanya dipegang layar login yang membuat QR. HP wajib sudah login dan menyetujui secara sadar setelah melihat perangkat dan IP peminta. Pembuatan QR dibatasi 12 kali per 5 menit per IP.

### Setup
- `npm install` (menambah paket `qrcode`), lalu `npx prisma migrate deploy && npx prisma generate` (tabel baru `QrLogin`).
- HP harus bisa membuka alamat web. Di jaringan lokal, buka web lewat IP komputer (mis. `http://192.168.1.10:3000`), atau isi `QR_BASE_URL` di `.env`. Jika dibuka lewat `localhost`, server otomatis mengganti ke IP Wi-Fi bila ada.
- Mode `npm run dev` dari IP jaringan mungkin menampilkan peringatan cross-origin Next.js. Itu hanya peringatan dev. Di produksi (`npm run build && npm start`) tidak ada.
- Berkas: `src/lib/qr-login.ts`, `src/app/api/auth/qr/*`, `src/components/QrLoginPanel.tsx`, `src/app/qr/page.tsx`.


## Kotak pesan notifikasi (lonceng di header)

- **Login**: saat **Admin** atau **Staf** masuk (email/password maupun QR), **Owner** dan **Admin** lain menerima notifikasi. Login Owner tidak dinotifikasikan. Aturannya ada di `LOGIN_WATCHERS` / `LOGIN_WATCHED` pada `src/lib/inbox.ts`.
- **Perubahan stok**: barang keluar, edit/koreksi produk, produk baru/dihapus, impor Excel/CSV, dan sinkron Google Sheet. Semua pengguna aktif menerimanya **kecuali pelakunya sendiri**. Impor dan sinkron Sheet digabung menjadi satu notifikasi ringkasan.
- Tiap pengguna bisa mematikan jenis notifikasi lewat ikon ⚙ di dalam panel lonceng (`NotificationSettings.loginAlert` / `stockChange`).
- Panel memuat ulang otomatis tiap 15 detik saat tab terlihat; notifikasi baru memunculkan toast dan lonceng bergoyang.
- Notifikasi ini hanya tampil di aplikasi (tidak dikirim lewat Web Push).

Setelah mengambil kode ini, jalankan migrasi: `npx prisma migrate deploy` (di Railway otomatis bila migrasi sudah ada di start command), lalu `npx prisma generate`.
