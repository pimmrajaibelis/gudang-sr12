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
- UI responsif untuk desktop dan perangkat seluler.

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
