import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type CSSProperties,
} from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";
import {
  MapPin,
  Star,
  Plus,
  Minus,
  Clock,
  History,
  Heart,
  Facebook,
  Instagram,
  Globe,
  Phone,
  Twitter,
  Leaf,
  ShoppingBag,
  CalendarDays,
  ShoppingCart,
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import {
  Keranjang,
  Checkout,
  Kepala,
  useKeranjang,
  aturJumlah,
  daftarMenu,
  rp,
  type Menu,
} from "./pelanggan";
import { ALAMAT, WA } from "./toko";

// Isi hanya dengan ulasan ASLI dari pembeli. Kosong = bagian ulasan disembunyikan.
const ULASAN: { nama: string; komentar: string }[] = [];

const foto = [
  "risol",
  "bomboloni",
  "dimsum",
  "minuman",
  "macaroni",
  "ricebowl",
];

// Remah risol setiap kali menekan apa pun
function remah(x: number, y: number) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 11; i++) {
    const s = document.createElement("span");
    s.className = i ? "remah" : "kriuk";
    s.textContent = i ? "" : "nyam!";
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    document.body.append(s);
    const dx = i ? (Math.random() - 0.5) * 110 : 0,
      dy = i ? Math.random() * 70 - 20 : -46;
    s.animate(
      [
        { transform: "translate(-50%,-50%)", opacity: 1 },
        {
          transform: `translate(${dx}px,${dy}px) rotate(${dx * 3}deg)`,
          opacity: 0,
        },
      ],
      600,
    ).onfinish = () => s.remove();
  }
}

function Efek() {
  useEffect(() => {
    const tekan = (e: globalThis.PointerEvent) => remah(e.clientX, e.clientY);
    addEventListener("pointerdown", tekan);
    return () => removeEventListener("pointerdown", tekan);
  }, []);
  return null;
}

/* Poin 5: foto bisa dipindah-pindahkan dan miring seperti 3D */
function Drag({
  nama,
  className,
  gaya,
}: {
  nama: string;
  className: string;
  gaya?: CSSProperties;
}) {
  const [s, setS] = useState({ x: 0, y: 0, rx: 0, ry: 0, aktif: false });
  const awal = useRef<{
    x: number;
    y: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  } | null>(null);
  const laju = useRef({ x: 0, y: 0, vx: 0, vy: 0, t: 0 }),
    bingkai = useRef(0);
  const jepit = (n: number, min: number, max: number) =>
    Math.min(max, Math.max(min, n));
  useEffect(() => {
    const ulang = () => {
      cancelAnimationFrame(bingkai.current);
      setS((v) => ({ ...v, x: 0, y: 0 }));
    };
    addEventListener("resize", ulang);
    return () => {
      cancelAnimationFrame(bingkai.current);
      removeEventListener("resize", ulang);
    };
  }, []);

  const [pulang, setPulang] = useState(false),
    [dilepas, setDilepas] = useState(0),
    bergeser = s.x !== 0 || s.y !== 0;
  useEffect(() => {
    if (!dilepas) return;
    const timer = window.setTimeout(() => {
      cancelAnimationFrame(bingkai.current);
      setPulang(true);
      setS((v) => ({ ...v, x: 0, y: 0 }));
    }, 10_000);
    return () => clearTimeout(timer);
  }, [dilepas]);

  const ambil = (e: PointerEvent<HTMLImageElement>) => {
    setPulang(false);
    setDilepas(0);
    cancelAnimationFrame(bingkai.current); // bisa ditangkap lagi saat masih meluncur
    const el = e.currentTarget,
      r = el.getBoundingClientRect(),
      b = el.closest(".kolam, section")!.getBoundingClientRect();
    awal.current = {
      x: e.clientX - s.x,
      y: e.clientY - s.y,
      minX: s.x + b.left - r.left,
      maxX: s.x + b.right - r.right,
      minY: s.y + b.top - r.top,
      maxY: s.y + b.bottom - r.bottom,
    };
    laju.current = { x: s.x, y: s.y, vx: 0, vy: 0, t: performance.now() };
    el.setPointerCapture(e.pointerId);
  };
  const gerak = (e: PointerEvent<HTMLImageElement>) => {
    const r = e.currentTarget.getBoundingClientRect(),
      ry = ((e.clientX - r.left) / r.width - 0.5) * 50,
      rx = (0.5 - (e.clientY - r.top) / r.height) * 50;
    const a = awal.current;
    if (!a) return setS((v) => ({ ...v, rx, ry, aktif: true }));
    const x = jepit(e.clientX - a.x, a.minX, a.maxX),
      y = jepit(e.clientY - a.y, a.minY, a.maxY);
    const l = laju.current,
      t = performance.now(),
      dt = Math.max(t - l.t, 8);
    laju.current = { x, y, vx: (x - l.x) / dt, vy: (y - l.y) / dt, t };
    setS({ x, y, rx, ry, aktif: true });
  };
  const lepas = () => {
    const a = awal.current;
    awal.current = null;
    setS((v) => ({ ...v, aktif: false }));
    if (!a) return;
    setDilepas(Date.now());
    let { x, y, vx, vy, t } = laju.current;
    if (performance.now() - t > 100) return; // ditahan diam dulu, jadi tidak meluncur
    let lalu = performance.now();
    const luncur = (kini: number) => {
      const dt = Math.min(Math.max(kini - lalu, 0), 32),
        gesek = Math.pow(0.96, dt / 16);
      lalu = kini;
      x += vx * dt;
      y += vy * dt;
      if (x < a.minX || x > a.maxX) {
        vx = -vx * 0.7;
        x = jepit(x, a.minX, a.maxX);
      } // memantul di tepi
      if (y < a.minY || y > a.maxY) {
        vy = -vy * 0.7;
        y = jepit(y, a.minY, a.maxY);
      }
      vx *= gesek;
      vy *= gesek;
      setS((v) => ({ ...v, x, y }));
      if (Math.hypot(vx, vy) > 0.02)
        bingkai.current = requestAnimationFrame(luncur);
    };
    bingkai.current = requestAnimationFrame(luncur);
  };

  return (
    <img
      className={`drag ${className}`}
      src={`/images/${nama}.png`}
      alt=""
      draggable={false}
      onPointerDown={ambil}
      onPointerMove={gerak}
      onPointerUp={lepas}
      onPointerCancel={lepas}
      onTransitionEnd={() => setPulang(false)}
      onPointerLeave={() =>
        !awal.current && setS((v) => ({ ...v, aktif: false }))
      }
      style={{
        ...gaya,
        transition: pulang ? "translate 1.2s ease" : undefined,
        translate: `${s.x}px ${s.y}px`,
        ...(s.aktif && {
          animation: "none",
          transform: `perspective(400px) rotateX(${s.rx}deg) rotateY(${s.ry}deg) scale(1.15)`,
        }),
      }}
    />
  );
}

/* Poin 1: peta dengan doodle makanan (tetap bisa digeser) */
function Peta({ alamat }: { alamat: string }) {
  return (
    <div className="peta">
      <iframe
        title="Peta lokasi Good Bites"
        loading="lazy"
        src={`https://maps.google.com/maps?q=${encodeURIComponent(alamat)}&z=18&output=embed`}
      />
      {["🥟", "🍩", "🧋", "🍱", "🧀", "🌯", "🥟", "🍩"].map((e, i) => (
        <span key={i} className={`doodle d${i}`} aria-hidden="true">
          {e}
        </span>
      ))}
      <b className="papan">📍 Mampir yuk, jajanannya masih hangat!</b>
    </div>
  );
}

/* Poin 2: footer baru */
function Footer({ alamat }: { alamat: string }) {
  return (
    <footer id="contact" className="kaki">
      <div className="kolom">
        <div>
          <img src="/images/logo.png" alt="" />
          <h3>
            Good <span>Bites</span>
          </h3>
          <p>
            Tasty, Clean & Affordable.
            <br />
            Bahagia di setiap gigitan.
          </p>
        </div>
        <div>
          <h4>Quick Links</h4>
          <a href="/">Home</a>
          <a href="/#about">About Us</a>
          <a href="/#menu">Menu</a>
          <a href="/#location">Location</a>
        </div>
        <div>
          <h4>Layanan</h4>
          <a href="/order">Order Online</a>
          <a href="/keranjang">Keranjang</a>
        </div>
        <div>
          <h4>Contact Us</h4>
          <p>WA +{WA}</p>
          <p>
            <MapPin size={14} /> {alamat}
          </p>
        </div>
      </div>
      <p className="hak">© 2026 Good Bites. All rights reserved.</p>
      <svg
        className="ombak"
        viewBox="0 0 1200 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 40C200 90 400 0 650 35S1050 80 1200 20V80H0Z" />
      </svg>
    </footer>
  );
}

function Header() {
  const jumlah = Object.values(useKeranjang()).reduce((t, n) => t + n, 0);
  return (
    <header>
      <Link to="/" className="brand">
        <img src="/images/logo.png" alt="" />
        Good Bites
      </Link>
      <nav>
        <NavLink to="/order">Order</NavLink>
        <a href="/#about">About Us</a>
        <a href="/#location">Location</a>
        <a href="/#contact">Contact</a>
      </nav>
      <div>
        <Link className="keranjang" to="/keranjang" aria-label={`Keranjang, ${jumlah} item`}>
          <ShoppingCart size={22} />
          Keranjang
          {jumlah > 0 && <span>{jumlah}</span>}
        </Link>
      </div>
    </header>
  );
}

function Reveal({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null),
    [on, setOn] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          o.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={on ? "reveal on" : "reveal"}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

const alamat = ALAMAT;
const info = [
  [
    History,
    "Awal cerita",
    "Good Bites berawal dari toko jajanan rumahan di Kayu Manis yang menyajikan risol, macaroni schotel, dan bomboloni untuk warga sekitar. Semakin dikenal, pesanan di jam sibuk semakin banyak.",
  ],
  [
    ShoppingBag,
    "Dari kertas ke website",
    "Dulu pesanan dicatat di kertas, sehingga ada yang terlewat dan antrean jadi panjang. Website ini dibuat agar Anda bisa memesan tanpa menunggu lama.",
  ],
  [
    Leaf,
    "Janji kami",
    "Makanan disiapkan secara higienis. Pencatatan yang lebih rapi membantu kami memperkirakan produksi dan mengurangi makanan terbuang.",
  ],
  [
    CalendarDays,
    "Layanan",
    "Ambil di toko atau diantar. Pesan lewat WhatsApp, lalu bayar dengan transfer bank.",
  ],
] as const;

// Area khusus bundaran. Tiap bagian punya sebaran sendiri: [kiri %, atas %, ukuran px]
const tata = {
  menu: [
    [0, 75, 80],
    [10, 38, 104],
    [22, 8, 64],
    [35, 0, 122],
    [50, 22, 70],
    [61, 62, 98],
    [73, 95, 60],
    [85, 48, 112],
    [100, 4, 76],
  ], // ombak
  about: [
    [1, 5, 134],
    [15, 62, 70],
    [6, 100, 54],
    [24, 18, 58],
    [56, 92, 66],
    [69, 35, 94],
    [79, 0, 50],
    [88, 78, 126],
    [100, 15, 74],
  ], // dua gerombol
  feedback: [
    [0, 55, 72],
    [17, 2, 124],
    [28, 88, 92],
    [50, 36, 62],
    [63, 100, 56],
    [70, 6, 86],
    [92, 62, 132],
    [100, 0, 58],
  ], // di samping ulasan
  location: [
    [3, 0, 100],
    [20, 100, 76],
    [39, 20, 56],
    [57, 90, 134],
    [77, 8, 68],
    [97, 85, 98],
  ], // zigzag
  masuk: [
    [4, 14, 104],
    [20, 6, 64],
    [13, 34, 76],
    [2, 55, 130],
    [21, 63, 92],
    [9, 84, 68],
    [96, 7, 118],
    [80, 16, 70],
    [87, 39, 96],
    [99, 61, 66],
    [78, 68, 128],
    [90, 87, 80],
    [36, 93, 82],
    [63, 96, 70],
  ], // Sign In & Sign Up: mengisi sisi kiri-kanan, sedikit di bawah
  lain: [
    [0, 20, 92],
    [15, 85, 60],
    [31, 8, 74],
    [47, 72, 106],
    [67, 0, 54],
    [81, 95, 80],
    [100, 30, 96],
  ],
};
function Kolam({ jenis = "lain" }: { jenis?: keyof typeof tata }) {
  const mulai = Object.keys(tata).indexOf(jenis);
  return (
    <div className={`kolam ${jenis}`}>
      {tata[jenis].map(([x, y, u], i) => {
        const ukuran = `clamp(1.9rem, ${u / 12}vw, ${u / 16}rem)`;
        return (
          <Drag
            key={i}
            nama={foto[(i + mulai) % foto.length]}
            className="bola"
            gaya={{
              width: ukuran,
              left: `calc((100% - ${ukuran}) * ${x / 100})`,
              top: `calc(22px + (100% - 26px - ${ukuran}) * ${y / 100})`,
              animationDelay: `${-i * 0.9}s`,
              animationDuration: `${4 + (i % 4)}s`,
            }}
          />
        );
      })}
    </div>
  );
}

// Bundaran menyebar dari atas sampai bawah halaman, di belakang isi
function KolamSebar() {
  const ref = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ atas: 0, tinggi: 0 });
  useEffect(() => {
    const induk = ref.current!.parentElement!;
    const ukur = () => {
      const atas =
        induk.querySelector<HTMLElement>(".kepala")?.offsetHeight ?? 0;
      setArea({ atas, tinggi: induk.offsetHeight - atas });
    };
    const ro = new ResizeObserver(ukur);
    ro.observe(induk);
    return () => ro.disconnect();
  }, []);
  // dua bundaran tiap ~130px: satu di kiri, satu di kanan
  const kiri = [1, 9, 30, 3, 16],
    kanan = [98, 90, 70, 96, 83],
    ukuran = [88, 56, 70, 100, 62];
  const baris = Math.floor(area.tinggi / 130);
  return (
    <div ref={ref} className="kolam sebar" style={{ top: area.atas }}>
      {Array.from({ length: baris * 2 }, (_, i) => {
        const b = Math.floor(i / 2),
          u = ukuran[i % 5],
          lebar = `clamp(2rem, ${u / 12}vw, ${u}px)`;
        return (
          <Drag
            key={i}
            nama={foto[i % foto.length]}
            className="bola"
            gaya={{
              width: lebar,
              left: `calc((100% - ${lebar}) * ${(i % 2 ? kanan : kiri)[b % 5] / 100})`,
              top: b * 130 + (i % 2 ? 70 : 10),
              animationDelay: `${-i * 0.9}s`,
              animationDuration: `${4 + (i % 4)}s`,
            }}
          />
        );
      })}
    </div>
  );
}

function KolamHalaman() {
  const { pathname } = useLocation();
  return ["/order"].includes(
    pathname,
  ) ? (
    <KolamSebar key={pathname} />
  ) : null;
}

/* Rekomendasi: bisa digeser, klik untuk memutar dan melihat detail */
function Unggulan({ menu, pesan }: { menu: Menu[]; pesan: (m: Menu) => void }) {
  const top = menu.slice(0, 3);
  const [k, setK] = useState({ balik: false, depan: 0, belakang: 0 }),
    [pos, setPos] = useState({ x: 0, y: 0 }),
    [dilepas, setDilepas] = useState(0);
  const awal = useRef<{
      px: number;
      py: number;
      x: number;
      y: number;
      r: DOMRect;
      b: DOMRect;
    } | null>(null),
    geser = useRef(false);
  useEffect(() => {
    if (!dilepas) return;
    const t = window.setTimeout(() => setPos({ x: 0, y: 0 }), 10_000);
    return () => clearTimeout(t);
  }, [dilepas]);
  useEffect(() => {
    const ulang = () => setPos({ x: 0, y: 0 });
    addEventListener("resize", ulang);
    return () => removeEventListener("resize", ulang);
  }, []);
  if (!top.length) return null;
  const depan = top[k.depan % top.length],
    belakang = top[k.belakang % top.length];
  const putar = () =>
    setK((v) =>
      v.balik
        ? { ...v, balik: false, depan: (v.belakang + 1) % top.length }
        : { ...v, balik: true, belakang: v.depan },
    );
  return (
    <div
      className={`drag putar${k.balik ? " balik" : ""}`}
      role="button"
      tabIndex={0}
      aria-label={
        k.balik ? `Detail ${belakang.nama}` : `Lihat detail ${depan.nama}`
      }
      style={{ translate: `${pos.x}px ${pos.y}px` }}
      onPointerDown={(e) => {
        const el = e.currentTarget;
        geser.current = false;
        setDilepas(0);
        awal.current = {
          px: e.clientX,
          py: e.clientY,
          ...pos,
          r: el.getBoundingClientRect(),
          b: el.closest("section")!.getBoundingClientRect(),
        };
        el.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const a = awal.current;
        if (!a) return;
        const dx = e.clientX - a.px,
          dy = e.clientY - a.py;
        if (Math.hypot(dx, dy) > 6) geser.current = true;
        if (!geser.current) return;
        const jepit = (n: number, min: number, max: number) =>
          Math.min(max, Math.max(min, n));
        setPos({
          x: a.x + jepit(dx, a.b.left - a.r.left, a.b.right - a.r.right),
          y: a.y + jepit(dy, a.b.top - a.r.top, a.b.bottom - a.r.bottom),
        });
      }}
      onPointerUp={() => {
        awal.current = null;
        setDilepas(Date.now());
        if (!geser.current) putar();
      }}
      onPointerCancel={() => {
        awal.current = null;
        setDilepas(Date.now());
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        putar();
      }}
    >
      <div className="isi-putar">
        <div className="sisi">
          <img src={depan.gambar} alt={depan.nama} draggable={false} />
        </div>
        <div className="sisi punggung">
          <small>Rekomendasi {(k.belakang % top.length) + 1}</small>
          <strong>{belakang.nama}</strong>
          <p>{belakang.deskripsi}</p>
          <b>{rp(belakang.harga)}</b>
          <button
            tabIndex={k.balik ? 0 : -1}
            disabled={!belakang.stok}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            onClick={() => pesan(belakang)}
          >
            {belakang.stok ? "Pesan" : "Stok Habis"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Home() {
  const go = useNavigate(),
    [suka, setSuka] = useState<number[]>([]);
  const data = { menu: daftarMenu };
  const buka = (nama?: string) =>
    go(`/order${nama ? `?q=${encodeURIComponent(nama)}` : ""}`);
  return (
    <>
      <section className="hero">
        <div>
          <span className="lencana">Tasty, Clean & Affordable</span>
          <h1>
            Jajanan Hangat,
            <em>Bikin Bahagia.</em>
          </h1>
          <p>
            Risol, macaroni schotel, rice bowl, bomboloni, dimsum, dan minuman
            segar. Pesan tanpa perlu menunggu antrian di toko.
          </p>
          <div className="aksi-hero">
            <a className="btn" href="#menu">
              Lihat Menu
            </a>
            <button className="ghost" onClick={() => buka()}>
              Order Online
            </button>
          </div>
        </div>
        <div className="kolam wadah">
          <Unggulan
            menu={data.menu}
            pesan={(m) => {
              aturJumlah(m.id, 1);
              go("/keranjang");
            }}
          />
        </div>
      </section>
      <div className="angka">
        <div>
          <b>{daftarMenu.length} Menu</b>Makanan &amp; minuman
        </div>
        <div>
          <b>08.00 – 21.00</b>Buka Senin – Minggu
        </div>
        <div>
          <b>Segar & Higienis</b>Disiapkan setiap hari
        </div>
      </div>
      <section id="menu">
        <div className="judul-fav">
          <i>Favorit Kami</i>
          <h2>Teman Ngemil di Setiap Momen</h2>
        </div>
        <div className="grid">
          {data.menu.map((m, i) => (
            <Reveal key={m.id} delay={(i % 3) * 90}>
              <div className="kartu">
                <button className="food" onClick={() => buka(m.nama)}>
                  <img src={m.gambar} alt="" />
                  <span>
                    <small>{m.kategori}</small>
                    <strong>{m.nama}</strong>
                    <small>{m.deskripsi}</small>
                    <b>{rp(m.harga)}</b>
                  </span>
                </button>
                <button
                  className="hati"
                  aria-label={`Suka ${m.nama}`}
                  aria-pressed={suka.includes(m.id)}
                  onClick={() =>
                    setSuka((v) =>
                      v.includes(m.id)
                        ? v.filter((x) => x !== m.id)
                        : [...v, m.id],
                    )
                  }
                >
                  <Heart
                    size={18}
                    fill={suka.includes(m.id) ? "currentColor" : "none"}
                  />
                </button>
              </div>
            </Reveal>
          ))}
        </div>
        <Kolam jenis="menu" />
      </section>
      <section id="about" className="tint">
        <h2>About Us</h2>
        <p className="lead">
          Good Bites adalah toko makanan dan jajanan yang menjual langsung
          kepada pelanggan, dengan semboyan Tasty, Clean & Affordable: enak,
          bersih, dan terjangkau.
        </p>
        <div className="grid">
          {info.map(([Icon, judul, isi], i) => (
            <Reveal key={judul} delay={i * 90}>
              <div className="card story">
                <Icon />
                <h3>{judul}</h3>
                <p>{isi}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="hours">
          <Clock size={18} /> Buka Senin – Minggu, 08.00 – 21.00 WIB
        </p>
        <Kolam jenis="about" />
      </section>
      {ULASAN.length > 0 && (
      <section id="feedback">
        <div>
          <h2>Top Feedback Pelanggan</h2>
          <div className="grid">
            {ULASAN.map((f, i) => (
              <Reveal key={f.nama} delay={i * 150}>
                <button className="quote">
                  <span className="stars">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={18} fill="currentColor" />
                    ))}
                  </span>
                  <span>“{f.komentar}”</span>
                  <b>{f.nama}</b>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
        <Kolam jenis="feedback" />
      </section>
      )}
      <section id="location">
        <h2>Location</h2>
        <p>
          <MapPin size={18} /> {alamat}
        </p>
        <Peta alamat={alamat} />
        <Kolam jenis="location" />
      </section>
      <div className="ajakan">
        <div>
          <b>Jajanan enak, hati senang.</b>
          <br />
          Yuk mampir ke toko kami.
        </div>
        <a
          className="btn"
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(alamat)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Cari Lokasi Kami
        </a>
      </div>
      <Footer alamat={alamat} />
    </>
  );
}

function Order() {
  const cart = useKeranjang();
  const [p, setP] = useSearchParams();
  const data = { menu: daftarMenu };
  const q = p.get("q") ?? "",
    kat = p.get("kategori") ?? "",
    menu = data.menu;
  const filter = (k: string, v: string) => {
    v ? p.set(k, v) : p.delete(k);
    setP(p, { replace: true });
  };
  return (
    <section className="halaman">
      <Kepala
        foto="meja"
        judul="Order Makanan & Minuman"
        teks="Pilih menu, lalu buka Keranjang di atas untuk memesan."
      />
      <div className="badan">
        <div className="filters">
          <input
            aria-label="Cari menu"
            placeholder="Cari nama menu..."
            value={q}
            onChange={(e) => filter("q", e.target.value)}
          />
          <select
            aria-label="Kategori"
            value={kat}
            onChange={(e) => filter("kategori", e.target.value)}
          >
            <option value="">Semua Kategori</option>
            {[...new Set(menu.map((m) => m.kategori))].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </div>
        <div className="grid">
          {menu
            .filter(
              (m) =>
                m.nama.toLowerCase().includes(q.toLowerCase()) &&
                (!kat || m.kategori === kat),
            )
            .map((m) => (
              <article
                key={m.id}
              >
                <img src={m.gambar} alt={m.nama} />
                <div>
                  <small>{m.kategori}</small>
                  <h3>{m.nama}</h3>
                  <p>{m.deskripsi}</p>
                  <b>{rp(m.harga)}</b>
                  <button
                    disabled={!m.stok}
                    onClick={() =>
                      aturJumlah(m.id, (cart[m.id] ?? 0) + 1)
                    }
                  >
                    {!m.stok
                      ? "Stok Habis"
                      : cart[m.id]
                        ? `Tambah (${cart[m.id]} di keranjang)`
                        : "Tambah"}
                  </button>
                </div>
              </article>
            ))}
        </div>
      </div>
    </section>
  );
}

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Efek />
    <Header />
    <main>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/order" element={<Order />} />
        <Route path="/keranjang" element={<Keranjang />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <KolamHalaman />
    </main>
  </BrowserRouter>,
);
