import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Link, Navigate } from "react-router";
import { ALAMAT, MENU, REKENING, WA } from "./toko";

export const rp = (n: number) => "Rp " + n.toLocaleString("id-ID");
export const daftarMenu = MENU.map((m) => ({
  ...m,
  gambar: `/images/${m.gambar}.png`,
  deskripsi: m.info,
  stok: m.habis ? 0 : 100,
  kategori: m.id === 6 ? "Minuman" : "Makanan",
}));
export type Menu = (typeof daftarMenu)[number];

/* Keranjang disimpan di browser pembeli */
type Isi = Record<string, number>;
let keranjang: Isi = {};
try { keranjang = JSON.parse(localStorage.getItem("keranjang") || "{}"); } catch { /* kosong */ }
// buang isi lama yang menunya sudah habis atau dihapus, supaya angka di tombol tidak salah
keranjang = Object.fromEntries(
  Object.entries(keranjang).filter(([id]) => daftarMenu.some((m) => m.id === Number(id) && m.stok)),
);
const pendengar = new Set<() => void>();
export const useKeranjang = () =>
  useSyncExternalStore(
    (f) => { pendengar.add(f); return () => { pendengar.delete(f); }; },
    () => keranjang,
  );
export function aturJumlah(id: number, n: number) {
  const v = { ...keranjang }, q = Math.max(0, Math.min(n, 100));
  if (q) v[id] = q; else delete v[id];
  keranjang = v;
  try { localStorage.setItem("keranjang", JSON.stringify(v)); } catch { /* diblokir */ }
  pendengar.forEach((f) => f());
}
function kosongkanKeranjang() {
  keranjang = {};
  try { localStorage.removeItem("keranjang"); } catch { /* diblokir */ }
  pendengar.forEach((f) => f());
}
const useIsi = () => {
  const cart = useKeranjang();
  const items = daftarMenu.filter((m) => cart[m.id] && m.stok).map((m) => ({ ...m, qty: cart[m.id] }));
  return { items, total: items.reduce((t, m) => t + m.harga * m.qty, 0) };
};

export const Kepala = ({ foto, judul, teks }: { foto: "warung" | "kayu" | "meja"; judul: string; teks: string }) => (
  <div className={`kepala ${foto}`}>
    <h1>{judul}</h1>
    <p>{teks}</p>
  </div>
);
const Rincian = ({ items, total }: ReturnType<typeof useIsi>) => (
  <>
    {items.map((m) => (
      <div className="baris" key={m.id}><span>{m.qty}x {m.nama}</span><b>{rp(m.harga * m.qty)}</b></div>
    ))}
    <div className="baris total"><span>Total dibayar</span><b>{rp(total)}</b></div>
  </>
);

export function Keranjang() {
  const isi = useIsi();
  return (
    <section className="halaman">
      <Kepala foto="warung" judul="Keranjang Belanja" teks="Periksa dan atur pesananmu." />
      <div className="badan"><div className="halaman-form">
        {!isi.items.length ? (
          <div className="card"><p>Keranjang masih kosong.</p><Link className="btn" to="/order">Pilih Menu</Link></div>
        ) : (
          <>
            {isi.items.map((m) => (
              <div className="card item" key={m.id}>
                <img src={m.gambar} alt="" />
                <div><b>{m.nama}</b><small>{rp(m.harga)}</small><b>{rp(m.harga * m.qty)}</b></div>
                <div className="jumlah">
                  <button aria-label={`Kurangi ${m.nama}`} onClick={() => aturJumlah(m.id, m.qty - 1)}>−</button>
                  <b>{m.qty}</b>
                  <button aria-label={`Tambah ${m.nama}`} onClick={() => aturJumlah(m.id, m.qty + 1)}>+</button>
                  <button className="link" onClick={() => aturJumlah(m.id, 0)}>Hapus</button>
                </div>
              </div>
            ))}
            <div className="card"><Rincian {...isi} /></div>
            <div className="aksi-belanja">
              <Link className="btn ghost" to="/order">Tambah Menu Lain</Link>
              <Link className="btn" to="/checkout">Pesan</Link>
            </div>
          </>
        )}
      </div></div>
    </section>
  );
}

export function Checkout() {
  const isi = useIsi();
  const [metode, setMetode] = useState("Ambil di toko");
  if (!isi.items.length) return <Navigate to="/keranjang" replace />;
  const kirim = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const teks = [
      "Halo Good Bite, saya mau pesan.", "",
      `Nama: ${f.nama}`,
      `Telepon: ${f.telepon}`,
      `Cara menerima: ${metode}`,
      ...(metode === "Diantar" ? [`Alamat: ${f.alamat}`] : []),
      ...(f.catatan ? [`Catatan: ${f.catatan}`] : []),
      "", "Pesanan:",
      ...isi.items.map((m) => `- ${m.qty}x ${m.nama}: ${rp(m.harga * m.qty)}`),
      "",
      `Total: ${rp(isi.total)}`,
      "Pembayaran: Transfer Bank",
      REKENING ? `Saya akan transfer ke rekening: ${REKENING}` : "Mohon kirimkan nomor rekening untuk transfer.",
      "Setelah membayar, saya akan mengirim screenshot bukti transfer di chat ini.",
    ].join("\n");
    window.location.href = `https://wa.me/${WA}?text=${encodeURIComponent(teks)}`;
    kosongkanKeranjang(); // keranjang jadi 0 setelah diarahkan ke WhatsApp
  };
  return (
    <section className="halaman">
      <Kepala foto="meja" judul="Form Pengiriman" teks="Lengkapi data, lalu kirim lewat WhatsApp." />
      <div className="badan"><div className="halaman-form">
        <div className="card"><h2>Detail Pemesanan</h2><Rincian {...isi} /></div>
        <div className="card">
          <form onSubmit={kirim}>
            <label>Nama<input name="nama" maxLength={80} required /></label>
            <label>Nomor Telepon<input name="telepon" type="tel" maxLength={20} required /></label>
            <label>Cara Menerima
              <select value={metode} onChange={(e) => setMetode(e.target.value)}>
                <option>Ambil di toko</option><option>Diantar</option>
              </select>
            </label>
            <label>Catatan (opsional)<input name="catatan" maxLength={200} /></label>
            {metode === "Diantar" ? (
              <label>Alamat Pengiriman<textarea name="alamat" maxLength={300} required /></label>
            ) : (
              <p><b>Alamat pengambilan:</b> {ALAMAT}</p>
            )}
            <button>Pesan lewat WhatsApp</button>
          </form>
        </div>
      </div></div>
    </section>
  );
}
