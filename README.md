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


Buka `http://localhost:3000` atau port yang dicetak Next.js.

## Format impor CSV

Ekspor data dari aplikasi untuk mendapatkan template dengan header:

`SKU,Nama Produk,Kategori,Stok Fisik,Stok Dipesan,Stok Tersedia,Harga,Lokasi,Diperbarui`

Kolom minimal yang dibutuhkan: `SKU` dan `Nama Produk`. Jika SKU sudah ada, baris impor memperbarui produk tersebut.

## Batasan penting

Versi ini belum terhubung ke API Shopee, belum menggunakan autentikasi, dan belum menyimpan data ke database server. Data tersimpan hanya pada browser/perangkat ini dan tidak otomatis dibagikan ke perangkat lain. Fitur sinkronisasi Shopee baru dapat diimplementasikan setelah akses aplikasi Shopee Open Platform dan izin yang diperlukan tersedia. File Excel `.xlsx` belum diproses langsung; gunakan CSV yang dibuka atau disimpan melalui Excel.
