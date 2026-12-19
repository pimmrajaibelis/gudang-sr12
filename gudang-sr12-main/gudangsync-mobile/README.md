# GudangSync — Starter Dashboard Inventori

Dashboard Next.js untuk mengelola data inventori secara lokal, impor/ekspor CSV yang dapat dibuka di Excel, dan halaman persiapan integrasi Shopee.

## Fitur
- Dashboard ringkasan stok, nilai persediaan, dan stok hampir habis.
- Tambah, edit, hapus, cari, dan filter produk.
- Impor CSV dengan kolom `SKU` dan `Nama Produk` wajib; kolom lain opsional.
- Ekspor CSV berformat UTF-8 BOM untuk dibuka di Excel.
- Data disimpan pada `localStorage` browser yang sedang digunakan.
- Halaman persiapan integrasi Shopee Open Platform.
- UI responsif untuk desktop dan perangkat seluler.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` atau port yang dicetak Next.js.

## Format impor CSV

Ekspor data dari aplikasi untuk mendapatkan template dengan header:

`SKU,Nama Produk,Kategori,Stok Fisik,Stok Dipesan,Stok Tersedia,Harga,Lokasi,Diperbarui`

Kolom minimal yang dibutuhkan: `SKU` dan `Nama Produk`. Jika SKU sudah ada, baris impor memperbarui produk tersebut.

## Batasan penting

Versi ini belum terhubung ke API Shopee, belum menggunakan autentikasi, dan belum menyimpan data ke database server. Data tersimpan hanya pada browser/perangkat ini dan tidak otomatis dibagikan ke perangkat lain. Fitur sinkronisasi Shopee baru dapat diimplementasikan setelah akses aplikasi Shopee Open Platform dan izin yang diperlukan tersedia. File Excel `.xlsx` belum diproses langsung; gunakan CSV yang dibuka atau disimpan melalui Excel.

## API kustom untuk sinkronisasi stok

Buka menu **Sinkronisasi API** pada aplikasi. Isi URL dasar, path endpoint produk, header autentikasi, dan token jika API Anda memerlukannya. Tombol **Tes koneksi** memeriksa apakah endpoint merespons; **Ambil stok dari API** membaca data lalu menggabungkannya berdasarkan SKU; **Kirim stok ke API** mengirim payload JSON.

Kontrak endpoint yang didukung:

- `GET {URL_DASAR}{PATH_PRODUK}` mengembalikan array produk `[{"sku":"SKU-001","name":"Nama produk","stock":10,"reserved":0,"price":1000,"category":"Umum","location":"Gudang utama"}]` atau objek `{"products":[...]}`.
- `POST {URL_DASAR}{PATH_PRODUK}` menerima JSON `{"products":[...]}`.
- Jika menggunakan bearer token, set header menjadi `Authorization` dan prefix `Bearer `. Untuk API key dengan header khusus, isi nama header dan kosongkan prefix jika tidak diperlukan.

**Penting:** implementasi ini adalah konektor REST generik, bukan integrasi otomatis untuk semua format API. API tujuan harus mendukung kontrak di atas atau disesuaikan. Shopee Open Platform memakai autentikasi/tanda tangan request resmi dan tidak bisa terhubung hanya dengan URL + API key generik. Pengaturan koneksi disimpan pada browser perangkat ini; gunakan token berizin terbatas, jangan gunakan token admin permanen, dan pindahkan rahasia ke penyimpanan server yang terlindungi sebelum digunakan banyak pengguna/produksi.
