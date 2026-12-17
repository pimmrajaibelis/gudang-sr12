/**
 * GudangSync — penerima tulis stok (web → Google Sheet).
 *
 * Cara pasang (sekali saja):
 *  1. Buka Google Sheet stok  →  Extensions (Ekstensi) → Apps Script.
 *  2. Hapus isi default, tempel seluruh file ini, ganti SECRET di bawah dengan teks acak panjang.
 *  3. Deploy → New deployment → jenis "Web app"
 *       Execute as : Me
 *       Who has access : Anyone
 *     Salin URL yang berakhiran /exec.
 *  4. Di .env aplikasi:
 *       GOOGLE_SCRIPT_URL="https://script.google.com/macros/s/xxxx/exec"
 *       GOOGLE_SCRIPT_SECRET="<SECRET yang sama>"
 *  Setiap kali kode ini diubah, buat "New version" lagi di Manage deployments.
 */
const SECRET = "GANTI_DENGAN_RAHASIA_PANJANG";
// false = sel STOK AKHIR yang berisi RUMUS tidak akan ditimpa (aman). true = rumus diganti angka.
const OVERWRITE_FORMULA = false;

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const body = JSON.parse(e.postData.contents);
    if (!body || body.secret !== SECRET) return out_({ ok: false, message: "Secret tidak cocok." });
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(body.sheet);
    if (!sh) return out_({ ok: false, message: 'Tab "' + body.sheet + '" tidak ditemukan.' });

    const results = (body.updates || []).map(function (u) {
      try {
        const rowVals = sh.getRange(u.row, 1, 1, sh.getLastColumn()).getValues()[0];
        const want = norm_(u.name);
        if (!rowVals.some(function (c) { return norm_(c) === want; }))
          return { sku: u.sku, ok: false, message: "Baris bergeser / nama tidak cocok (" + u.name + ")." };

        const cell = sh.getRange(u.row, u.col);
        if (cell.getFormula() && !OVERWRITE_FORMULA)
          return { sku: u.sku, ok: false, message: "Sel stok berisi rumus, tidak ditimpa (" + u.name + ")." };

        const cur = toNum_(cell.getValue());
        if (typeof u.expect === "number" && cur !== u.expect)
          return { sku: u.sku, ok: false, message: "Sheet sudah berubah (" + cur + "); nilai sheet dipakai." };

        cell.setValue(u.stock);
        return { sku: u.sku, ok: true };
      } catch (err) {
        return { sku: u.sku, ok: false, message: String(err) };
      }
    });
    SpreadsheetApp.flush();
    return out_({ ok: true, results: results });
  } catch (err) {
    return out_({ ok: false, message: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function doGet() { return out_({ ok: true, message: "GudangSync Apps Script aktif." }); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function norm_(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim().toUpperCase(); }
function toNum_(v) { const n = Number(String(v).replace(/,/g, "")); return isFinite(n) ? Math.round(n) : 0; }
