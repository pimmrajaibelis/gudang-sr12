
"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";

type Product = {
  id: string;
  sku: string;
  name: string;
  category: string;
  stock: number;
  reserved: number;
  price: number;
  location: string;
  updatedAt: string;
};

type View = "dashboard" | "products" | "sync" | "settings";

const initialProducts: Product[] = [
  { id: "1", sku: "SKU-001", name: "Kopi Arabika 250g", category: "Minuman", stock: 42, reserved: 5, price: 68000, location: "Rak A-01", updatedAt: "2026-10-16T08:30:00.000Z" },
  { id: "2", sku: "SKU-002", name: "Gula Aren 500g", category: "Bahan baku", stock: 12, reserved: 2, price: 32000, location: "Rak A-02", updatedAt: "2026-10-16T08:15:00.000Z" },
  { id: "3", sku: "SKU-003", name: "Botol Minum 750ml", category: "Peralatan", stock: 8, reserved: 1, price: 45000, location: "Rak B-01", updatedAt: "2026-10-15T14:20:00.000Z" },
  { id: "4", sku: "SKU-004", name: "Teh Melati 100g", category: "Minuman", stock: 65, reserved: 8, price: 27000, location: "Rak A-03", updatedAt: "2026-10-16T07:50:00.000Z" },
  { id: "5", sku: "SKU-005", name: "Susu Oat 1L", category: "Minuman", stock: 4, reserved: 1, price: 39000, location: "Rak C-02", updatedAt: "2026-10-15T10:00:00.000Z" },
  { id: "6", sku: "SKU-006", name: "Kantong Kemasan", category: "Kemasan", stock: 120, reserved: 10, price: 500, location: "Rak D-01", updatedAt: "2026-10-14T09:45:00.000Z" },
];

const fmt = (value: number) =>
  new Intl.NumberFormat("id-ID").format(value);

const money = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

const dateFmt = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

const escapeCsv = (value: string | number) =>
  `"${String(value).replace(/"/g, '""')}"`;

function createProductId(): string {
  return `product-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [view, setView] = useState<View>("dashboard");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [threshold, setThreshold] = useState(15);
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "Umum",
    stock: "0",
    reserved: "0",
    price: "0",
    location: "Gudang utama",
  });

  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("gudangsync-theme-v1");
      const saved = localStorage.getItem("gudangsync-products-v1");
      const savedThreshold = localStorage.getItem("gudangsync-threshold-v1");

      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
      }

      if (saved) {
        const parsed: unknown = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setProducts(parsed as Product[]);
        }
      }

      if (savedThreshold) {
        setThreshold(Math.max(1, Number(savedThreshold) || 15));
      }
    } catch {
      setToast("Data lokal tidak dapat dibaca.");
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "gudangsync-products-v1",
        JSON.stringify(products)
      );
    } catch {
      setToast("Gagal menyimpan data lokal. Periksa ruang penyimpanan browser.");
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem("gudangsync-theme-v1", theme);
      document.documentElement.dataset.theme = theme;
    } catch {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem("gudangsync-threshold-v1", String(threshold));
    } catch {
      setToast("Pengaturan batas stok tidak dapat disimpan.");
    }
  }, [threshold]);

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => setToast(""), 3200);

    return () => window.clearTimeout(timer);
  }, [toast]);

  const lowStock = products.filter(
    (p) => p.stock - p.reserved <= threshold
  );

  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);

  const totalValue = products.reduce(
    (sum, p) => sum + p.stock * p.price,
    0
  );

  const filteredProducts = useMemo(
    () =>
      products.filter((p) => {
        const matchesQuery = `${p.sku} ${p.name} ${p.category} ${p.location}`
          .toLowerCase()
          .includes(query.toLowerCase());

        const matchesFilter =
          filter === "all" ||
          (filter === "low"
            ? p.stock - p.reserved <= threshold
            : p.stock - p.reserved > threshold);

        return matchesQuery && matchesFilter;
      }),
    [products, query, filter, threshold]
  );

  function openNew() {
    setEditing(null);
    setForm({
      sku: "",
      name: "",
      category: "Umum",
      stock: "0",
      reserved: "0",
      price: "0",
      location: "Gudang utama",
    });
    setModal(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      stock: String(product.stock),
      reserved: String(product.reserved),
      price: String(product.price),
      location: product.location,
    });
    setModal(true);
  }

  function saveProduct() {
    const sku = form.sku.trim();
    const name = form.name.trim();

    if (!sku || !name) {
      setToast("SKU dan nama produk wajib diisi.");
      return;
    }

    if (
      products.some(
        (p) =>
          p.sku.toLowerCase() === sku.toLowerCase() &&
          p.id !== editing?.id
      )
    ) {
      setToast("SKU sudah digunakan produk lain.");
      return;
    }

    const stock = Number(form.stock);
    const reserved = Number(form.reserved);
    const price = Number(form.price);

    if (
      !Number.isFinite(stock) ||
      !Number.isFinite(reserved) ||
      !Number.isFinite(price) ||
      stock < 0 ||
      reserved < 0 ||
      price < 0
    ) {
      setToast("Stok, jumlah pesanan, dan harga tidak boleh negatif.");
      return;
    }

    if (reserved > stock) {
      setToast("Stok dipesan tidak boleh melebihi stok fisik.");
      return;
    }

    const product: Product = {
      id: editing?.id ?? createProductId(),
      sku,
      name,
      category: form.category.trim() || "Umum",
      stock,
      reserved,
      price,
      location: form.location.trim() || "Gudang utama",
      updatedAt: new Date().toISOString(),
    };

    setProducts((old) =>
      editing
        ? old.map((p) => (p.id === editing.id ? product : p))
        : [product, ...old]
    );

    setModal(false);
    setToast(
      editing
        ? "Produk berhasil diperbarui."
        : "Produk berhasil ditambahkan."
    );
  }

  function deleteProduct(product: Product) {
    if (!window.confirm(`Hapus produk ${product.name}?`)) return;

    setProducts((old) => old.filter((p) => p.id !== product.id));
    setToast("Produk dihapus.");
  }

  function exportCsv() {
    const rows = [
      [
        "SKU",
        "Nama Produk",
        "Kategori",
        "Stok Fisik",
        "Stok Dipesan",
        "Stok Tersedia",
        "Harga",
        "Lokasi",
        "Diperbarui",
      ],
      ...products.map((p) => [
        p.sku,
        p.name,
        p.category,
        p.stock,
        p.reserved,
        p.stock - p.reserved,
        p.price,
        p.location,
        p.updatedAt,
      ]),
    ];

    const csv =
      "\uFEFF" +
      rows.map((row) => row.map((v) => escapeCsv(v)).join(",")).join("\r\n");

    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" })
    );

    const link = document.createElement("a");
    link.href = url;
    link.download = `gudangsync-stok-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast("File CSV berhasil diekspor dan bisa dibuka di Excel.");
  }

  function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = "";
    let quoted = false;
    const source = text.replace(/^\uFEFF/, "");

    for (let i = 0; i < source.length; i++) {
      const c = source[i];

      if (c === '"' && quoted && source[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        quoted = !quoted;
      } else if (c === "," && !quoted) {
        row.push(cell);
        cell = "";
      } else if ((c === "\n" || c === "\r") && !quoted) {
        if (c === "\r" && source[i + 1] === "\n") i++;

        row.push(cell);

        if (row.some((v) => v.trim())) rows.push(row);

        row = [];
        cell = "";
      } else {
        cell += c;
      }
    }

    row.push(cell);

    if (row.some((v) => v.trim())) rows.push(row);

    return rows;
  }

  async function importCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      const rows = parseCsv(await file.text());

      if (rows.length < 2) {
        throw new Error("File tidak berisi data produk.");
      }

      const headers = rows[0].map((h) => h.trim().toLowerCase());

      const index = (...names: string[]) =>
        headers.findIndex((h) => names.includes(h));

      const skuIndex = index("sku", "kode sku");
      const nameIndex = index("nama produk", "nama", "name");

      if (skuIndex < 0 || nameIndex < 0) {
        throw new Error(
          "Kolom wajib: SKU dan Nama Produk. Gunakan file CSV dengan format yang benar."
        );
      }

      const mapped = rows
        .slice(1)
        .map((r, i): Product | null => {
          const sku = (r[skuIndex] ?? "").trim();
          const name = (r[nameIndex] ?? "").trim();

          if (!sku || !name) return null;

          const read = (names: string[], fallback: string) => {
            const idx = index(...names);
            return idx < 0 ? fallback : (r[idx] ?? fallback).trim();
          };

          const stockValue = Number(
            read(["stok fisik", "stok", "stock"], "0")
          );

          const reservedValue = Number(
            read(["stok dipesan", "reserved"], "0")
          );

          const priceValue = Number(read(["harga", "price"], "0"));

          const stock = Number.isFinite(stockValue)
            ? Math.max(0, stockValue)
            : 0;

          const reserved = Number.isFinite(reservedValue)
            ? Math.max(0, reservedValue)
            : 0;

          const price = Number.isFinite(priceValue)
            ? Math.max(0, priceValue)
            : 0;

          if (reserved > stock) {
            throw new Error(`Stok dipesan melebihi stok fisik pada SKU ${sku}.`);
          }

          return {
            id: `import-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            sku,
            name,
            category: read(["kategori", "category"], "Umum") || "Umum",
            stock,
            reserved,
            price,
            location: read(["lokasi", "location"], "Gudang utama") || "Gudang utama",
            updatedAt: new Date().toISOString(),
          };
        })
        .filter((p): p is Product => p !== null);

      if (!mapped.length) {
        throw new Error("Tidak ada baris produk valid yang dapat diimpor.");
      }

      setProducts((old) => {
        const bySku = new Map(old.map((p) => [p.sku.toLowerCase(), p]));

        for (const p of mapped) {
          const existing = bySku.get(p.sku.toLowerCase());

          bySku.set(p.sku.toLowerCase(), {
            ...p,
            id: existing?.id ?? p.id,
          });
        }

        return Array.from(bySku.values());
      });

      setToast(`${mapped.length} produk berhasil diimpor/diperbarui.`);
      setView("products");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal membaca file.");
    } finally {
      event.target.value = "";
    }
  }

  const navItems: { id: View; label: string; icon: string }[] = [
    { id: "dashboard", label: "Ringkasan", icon: "▦" },
    { id: "products", label: "Produk & Stok", icon: "▤" },
    { id: "sync", label: "Sinkronisasi", icon: "⇄" },
    { id: "settings", label: "Pengaturan", icon: "⚙" },
  ];

  return (
    <main className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">G</div>
          <div>
            <strong>GudangSync</strong>
            <span>INVENTORY WORKSPACE</span>
          </div>
        </div>

        <div className="workspace-label">MENU UTAMA</div>

        <nav>
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${view === item.id ? "active" : ""}`}
              onClick={() => setView(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {item.id === "products" && (
                <span className="nav-count">{products.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-dot" />
          <div>
            <strong>Mode lokal aktif</strong>
            <span>API Shopee belum terhubung</span>
          </div>
        </div>

        <div className="sidebar-foot">
          GudangSync <span>v1.0</span>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span>{" "}
            <strong>{navItems.find((i) => i.id === view)?.label}</strong>
          </div>
          <div className="topbar-right">
            <span className="demo-pill">
              <i /> DATA DEMO
            </span>
            <div className="avatar">GS</div>
          </div>
        </header>

        <div className="content">
          {view === "dashboard" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">RINGKASAN INVENTORI</div>
                  <h1>Selamat datang di GudangSync</h1>
                  <p>
                    Pantau persediaan barang dan kelola stok gudang dalam satu
                    tempat.
                  </p>
                </div>
                <button className="primary-btn" onClick={openNew}>
                  <span>＋</span> Tambah produk
                </button>
              </div>

              <div className="notice">
                <div className="notice-icon">i</div>
                <div>
                  <strong>Belum terhubung ke Shopee</strong>
                  <p>
                    Data saat ini tersimpan di browser perangkat ini. Impor
                    file CSV dari Excel untuk mulai menggunakan data produk
                    sendiri.
                  </p>
                </div>
                <button
                  className="notice-action"
                  onClick={() => setView("sync")}
                >
                  Lihat koneksi <span>→</span>
                </button>
              </div>

              <div className="stats-grid">
                <article className="stat-card">
                  <div className="stat-top">
                    <span>Total produk</span>
                    <span className="stat-icon blue">▤</span>
                  </div>
                  <div className="stat-value">{fmt(products.length)}</div>
                  <div className="stat-foot">SKU terdaftar di inventori</div>
                </article>

                <article className="stat-card">
                  <div className="stat-top">
                    <span>Total stok fisik</span>
                    <span className="stat-icon violet">▦</span>
                  </div>
                  <div className="stat-value">
                    {fmt(totalUnits)} <small>unit</small>
                  </div>
                  <div className="stat-foot">
                    Termasuk stok yang dipesan
                  </div>
                </article>

                <article className="stat-card">
                  <div className="stat-top">
                    <span>Stok hampir habis</span>
                    <span className="stat-icon amber">⚠</span>
                  </div>
                  <div className="stat-value">{fmt(lowStock.length)}</div>
                  <div className="stat-foot">
                    <span className="warning-text">Perlu diperiksa</span> ·
                    batas {threshold} unit
                  </div>
                </article>

                <article className="stat-card">
                  <div className="stat-top">
                    <span>Nilai persediaan</span>
                    <span className="stat-icon green">Rp</span>
                  </div>
                  <div className="stat-value money-value">
                    {money(totalValue)}
                  </div>
                  <div className="stat-foot">
                    Perkiraan berdasarkan harga produk
                  </div>
                </article>
              </div>

              <div className="dashboard-grid">
                <section className="card table-card">
                  <div className="card-heading">
                    <div>
                      <h2>Produk terbaru</h2>
                      <p>Ringkasan produk dalam inventori</p>
                    </div>
                    <button
                      className="text-btn"
                      onClick={() => setView("products")}
                    >
                      Lihat semua <span>→</span>
                    </button>
                  </div>
                  <ProductTable
                    products={[...products]
                      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                      .slice(0, 5)}
                    threshold={threshold}
                    onEdit={openEdit}
                    onDelete={deleteProduct}
                    compact
                  />
                </section>

                <section className="card low-card">
                  <div className="card-heading">
                    <div>
                      <h2>Perhatian stok</h2>
                      <p>Stok tersedia di bawah batas</p>
                    </div>
                    <span className="count-badge">{lowStock.length}</span>
                  </div>

                  {lowStock.length ? (
                    <div className="low-list">
                      {lowStock.slice(0, 5).map((p) => (
                        <div className="low-item" key={p.id}>
                          <div className="product-mini-icon">
                            {p.name.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="low-info">
                            <strong>{p.name}</strong>
                            <span>{p.sku}</span>
                          </div>
                          <span className="stock-warning">
                            {fmt(p.stock - p.reserved)} unit
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <span>✓</span>
                      <strong>Semua stok aman</strong>
                      <p>Tidak ada produk di bawah batas stok.</p>
                    </div>
                  )}

                  <button
                    className="secondary-btn full-btn"
                    onClick={() => {
                      setFilter("low");
                      setView("products");
                    }}
                  >
                    Periksa stok rendah <span>→</span>
                  </button>
                </section>
              </div>

              <section className="card quick-card">
                <div>
                  <div className="quick-icon">⇅</div>
                  <div>
                    <h2>Kelola data inventori</h2>
                    <p>
                      Gunakan CSV untuk memindahkan data antara Excel dan
                      GudangSync.
                    </p>
                  </div>
                </div>
                <div className="quick-actions">
                  <button
                    className="secondary-btn"
                    onClick={() => fileRef.current?.click()}
                  >
                    ↑ Impor CSV
                  </button>
                  <button className="secondary-btn" onClick={exportCsv}>
                    ↓ Ekspor ke Excel
                  </button>
                </div>
              </section>
            </>
          )}

          {view === "products" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">MANAJEMEN INVENTORI</div>
                  <h1>Produk & Stok</h1>
                  <p>
                    Kelola SKU, jumlah stok, harga, dan lokasi penyimpanan.
                  </p>
                </div>
                <button className="primary-btn" onClick={openNew}>
                  <span>＋</span> Tambah produk
                </button>
              </div>

              <div className="toolbar">
                <div className="search-box">
                  <span>⌕</span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari nama produk, SKU, kategori..."
                  />
                </div>

                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  aria-label="Filter stok"
                >
                  <option value="all">Semua stok</option>
                  <option value="low">Stok hampir habis</option>
                  <option value="safe">Stok aman</option>
                </select>

                <button
                  className="secondary-btn"
                  onClick={() => fileRef.current?.click()}
                >
                  ↑ Impor CSV
                </button>
                <button className="secondary-btn" onClick={exportCsv}>
                  ↓ Ekspor
                </button>
              </div>

              <section className="card full-table-card">
                <div className="table-summary">
                  <span>
                    Menampilkan <strong>{filteredProducts.length}</strong>{" "}
                    dari <strong>{products.length}</strong> produk
                  </span>
                  <span>
                    Stok rendah:{" "}
                    <strong className="warning-text">{lowStock.length}</strong>
                  </span>
                </div>

                <ProductTable
                  products={filteredProducts}
                  threshold={threshold}
                  onEdit={openEdit}
                  onDelete={deleteProduct}
                />

                {filteredProducts.length === 0 && (
                  <div className="empty-state">
                    <strong>Produk tidak ditemukan</strong>
                    <p>Coba ubah kata kunci atau filter.</p>
                  </div>
                )}
              </section>
            </>
          )}

          {view === "sync" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">INTEGRASI PLATFORM</div>
                  <h1>Sinkronisasi</h1>
                  <p>
                    Kelola sumber data dan persiapan koneksi marketplace.
                  </p>
                </div>
              </div>

              <section className="card integration-card">
                <div className="integration-logo shopee-logo">S</div>
                <div className="integration-copy">
                  <div className="integration-title">
                    <h2>Shopee</h2>
                    <span className="status-badge offline">
                      <i /> Belum terhubung
                    </span>
                  </div>
                  <p>
                    Hubungkan toko Shopee melalui API resmi setelah akses
                    developer disetujui.
                  </p>
                  <div className="integration-meta">
                    <span>Produk & stok</span>
                    <span>•</span>
                    <span>Pesanan</span>
                    <span>•</span>
                    <span>Variasi SKU</span>
                  </div>
                </div>
                <button
                  className="secondary-btn"
                  onClick={() =>
                    setToast(
                      "API Shopee belum tersedia. Daftar melalui open.shopee.com terlebih dahulu."
                    )
                  }
                >
                  Panduan koneksi ↗
                </button>
              </section>

              <div className="section-title">
                <h2>Langkah berikutnya</h2>
                <p>Persiapan sebelum menghubungkan toko sebenarnya.</p>
              </div>

              <div className="steps-grid">
                <article className="step-card">
                  <span className="step-number">01</span>
                  <div className="step-icon">↗</div>
                  <h3>Daftar developer</h3>
                  <p>
                    Buka Shopee Open Platform dan ajukan akses aplikasi sesuai
                    kebutuhan toko.
                  </p>
                  <a
                    href="https://open.shopee.com/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Buka Open Platform ↗
                  </a>
                </article>

                <article className="step-card">
                  <span className="step-number">02</span>
                  <div className="step-icon">⌘</div>
                  <h3>Siapkan kredensial</h3>
                  <p>
                    Setelah disetujui, simpan kredensial API di environment
                    server, bukan di browser.
                  </p>
                  <span className="step-muted">
                    Menunggu akses developer
                  </span>
                </article>

                <article className="step-card">
                  <span className="step-number">03</span>
                  <div className="step-icon">⇄</div>
                  <h3>Uji sinkronisasi</h3>
                  <p>
                    Petakan SKU toko dengan SKU gudang, lalu uji pembacaan
                    stok sebelum otomatisasi.
                  </p>
                  <span className="step-muted">Belum dimulai</span>
                </article>
              </div>

              <section className="card sync-history">
                <div className="card-heading">
                  <div>
                    <h2>Riwayat sinkronisasi</h2>
                    <p>Aktivitas sinkronisasi yang tercatat di aplikasi</p>
                  </div>
                  <span className="status-badge offline">
                    <i /> Belum ada koneksi
                  </span>
                </div>
                <div className="history-empty">
                  <div className="history-icon">⇄</div>
                  <strong>Belum ada aktivitas sinkronisasi</strong>
                  <p>
                    Aktivitas akan muncul setelah koneksi API Shopee
                    dikonfigurasi.
                  </p>
                </div>
              </section>
            </>
          )}

          {view === "settings" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">PREFERENSI APLIKASI</div>
                  <h1>Pengaturan</h1>
                  <p>Atur batas stok dan pengelolaan data lokal.</p>
                </div>
              </div>

              <section className="card settings-card">
                <div className="settings-heading">
                  <div>
                    <h2>Tampilan aplikasi</h2>
                    <p>
                      Pilih tampilan yang nyaman untuk siang atau malam.
                      Pilihan tersimpan di perangkat ini.
                    </p>
                  </div>
                  <div className="theme-switch" role="group" aria-label="Pilih tema">
                    <button
                      type="button"
                      className={theme === "light" ? "selected" : ""}
                      onClick={() => setTheme("light")}
                      aria-pressed={theme === "light"}
                    >
                      <span>☀</span> Light
                    </button>
                    <button
                      type="button"
                      className={theme === "dark" ? "selected" : ""}
                      onClick={() => setTheme("dark")}
                      aria-pressed={theme === "dark"}
                    >
                      <span>☾</span> Dark
                    </button>
                  </div>
                </div>

                <div className="settings-divider" />

                <div className="settings-heading">
                  <div>
                    <h2>Batas stok hampir habis</h2>
                    <p>
                      Produk akan ditandai jika stok tersedia sama dengan atau
                      di bawah angka ini.
                    </p>
                  </div>
                  <input
                    className="threshold-input"
                    type="number"
                    min="1"
                    max="100000"
                    value={threshold}
                    onChange={(e) =>
                      setThreshold(Math.max(1, Number(e.target.value) || 1))
                    }
                  />
                </div>

                <div className="settings-divider" />

                <div className="settings-heading">
                  <div>
                    <h2>Penyimpanan data</h2>
                    <p>
                      Data produk saat ini disimpan di penyimpanan lokal browser
                      ini. Data belum tersimpan di server.
                    </p>
                  </div>
                  <span className="status-badge local">
                    <i /> Lokal
                  </span>
                </div>

                <div className="settings-actions">
                  <button className="secondary-btn" onClick={exportCsv}>
                    ↓ Cadangkan data ke CSV
                  </button>
                  <button
                    className="danger-btn"
                    onClick={() => {
                      if (
                        window.confirm(
                          "Hapus semua produk dari penyimpanan lokal? Pastikan data sudah dicadangkan."
                        )
                      ) {
                        setProducts([]);
                        setToast("Semua data produk lokal telah dihapus.");
                      }
                    }}
                  >
                    Hapus semua produk
                  </button>
                </div>
              </section>

              <section className="card settings-card">
                <h2>Notifikasi browser</h2>
                <p>
                  Fitur notifikasi perangkat memerlukan konfigurasi server dan
                  autentikasi. Pengaturan ini tidak diperlukan untuk mengelola
                  stok lokal.
                </p>
                <button
                  className="secondary-btn"
                  onClick={() =>
                    setToast(
                      "Notifikasi dapat dikonfigurasi setelah autentikasi dan server tersedia."
                    )
                  }
                >
                  Lihat status notifikasi
                </button>
              </section>
            </>
          )}
        </div>

        <footer className="main-footer">
          <span>© 2026 GudangSync</span>
          <span>
            Manajemen inventori sederhana <b>•</b> Mode lokal
          </span>
        </footer>
      </section>

      <input
        ref={fileRef}
        className="hidden-file"
        type="file"
        accept=".csv,text/csv"
        onChange={importCsv}
      />

      {toast && (
        <div className="toast" role="status">
          <span>✓</span>
          {toast}
          <button onClick={() => setToast("")} aria-label="Tutup notifikasi">
            ×
          </button>
        </div>
      )}

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal(false);
          }}
        >
          <section
            className="product-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-heading">
              <div>
                <div className="eyebrow">DATA INVENTORI</div>
                <h2 id="modal-title">
                  {editing ? "Edit produk" : "Tambah produk baru"}
                </h2>
              </div>
              <button
                className="close-btn"
                onClick={() => setModal(false)}
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveProduct();
              }}
            >
              <div className="form-grid">
                <label>
                  SKU <b>*</b>
                  <input
                    value={form.sku}
                    onChange={(e) =>
                      setForm({ ...form, sku: e.target.value })
                    }
                    placeholder="Contoh: SKU-007"
                    autoFocus
                    required
                  />
                </label>

                <label>
                  Nama produk <b>*</b>
                  <input
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    placeholder="Nama produk"
                    required
                  />
                </label>

                <label>
                  Kategori
                  <input
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    placeholder="Kategori"
                  />
                </label>

                <label>
                  Lokasi penyimpanan
                  <input
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value })
                    }
                    placeholder="Rak A-01"
                  />
                </label>

                <label>
                  Stok fisik
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Stok dipesan
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.reserved}
                    onChange={(e) =>
                      setForm({ ...form, reserved: e.target.value })
                    }
                    required
                  />
                </label>

                <label className="wide-field">
                  Harga satuan (Rp)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    required
                  />
                </label>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className="primary-btn">
                  Simpan produk
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

function ProductTable({
  products,
  threshold,
  onEdit,
  onDelete,
  compact = false,
}: {
  products: Product[];
  threshold: number;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
  compact?: boolean;
}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>PRODUK</th>
            <th>KATEGORI</th>
            <th>STOK FISIK</th>
            <th>TERSEDIA</th>
            {!compact && <th>HARGA</th>}
            <th>LOKASI</th>
            <th>DIPERBARUI</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const available = p.stock - p.reserved;
            const isLow = available <= threshold;

            return (
              <tr key={p.id}>
                <td>
                  <div className="product-cell">
                    <div className="product-avatar">
                      {p.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <strong>{p.name}</strong>
                      <span>{p.sku}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="category-pill">{p.category}</span>
                </td>
                <td>{fmt(p.stock)}</td>
                <td>
                  <span className={`stock-pill ${isLow ? "low" : "safe"}`}>
                    <i />
                    {fmt(available)} unit
                  </span>
                </td>
                {!compact && <td className="price-cell">{money(p.price)}</td>}
                <td className="location-cell">{p.location}</td>
                <td className="date-cell">{dateFmt(p.updatedAt)}</td>
                <td>
                  <div className="row-actions">
                    <button
                      onClick={() => onEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      title="Edit produk"
                    >
                      ✎
                    </button>
                    <button
                      onClick={() => onDelete(p)}
                      aria-label={`Hapus ${p.name}`}
                      title="Hapus produk"
                    >
                      ×
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
