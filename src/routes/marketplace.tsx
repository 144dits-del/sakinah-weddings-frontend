import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { TemplateCard } from "@/components/site/TemplateCard";
import { templates } from "@/lib/dummy-data";
import { useState } from "react";
import {
  Search,
  Sparkles,
  Smartphone,
  Gift,
  ShieldCheck,
  Music2,
  Clock,
  ArrowRight,
  Eye,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/marketplace")({ component: Marketplace });

interface UpcomingTheme {
  id: string;
  name: string;
  subtitle: string;
  category: "Klasik & Mewah" | "Modern & Kalem" | "Floral & Pastel";
  palette: { name: string; color: string; border?: string }[];
  bgGradient: string;
  borderAccent: string;
  tagColor: string;
  monogram: string;
  expectedDate: string;
}

const UPCOMING_THEMES: UpcomingTheme[] = [
  {
    id: "upcoming-emerald",
    name: "Royal Emerald",
    subtitle: "Nuansa hijau zamrud mewah beraksen emas klasik untuk pesta tema botanical & royal garden.",
    category: "Klasik & Mewah",
    palette: [
      { name: "Forest Emerald", color: "#0f2e22" },
      { name: "Deep Jade", color: "#194433" },
      { name: "Pale Gold", color: "#d4b58a" },
      { name: "Silk Cream", color: "#f4f8f5", border: "#c2d1c6" },
    ],
    bgGradient: "from-[#0f2e22] via-[#163a2c] to-[#0a1f17]",
    borderAccent: "border-[#d4b58a]/40",
    tagColor: "bg-[#194433] text-[#e3f2ea] border-[#316952]",
    monogram: "🌿",
    expectedDate: "Q2 2026",
  },
  {
    id: "upcoming-onyx",
    name: "Midnight Onyx",
    subtitle: "Monokrom kontemporer berbalut tipografi modern, disukai pasangan yang menginginkan kesan clean & timeless.",
    category: "Modern & Kalem",
    palette: [
      { name: "Noir Black", color: "#121316" },
      { name: "Charcoal Slate", color: "#252830" },
      { name: "Champagne Silver", color: "#d8cfc4" },
      { name: "Off White", color: "#f8f9fa", border: "#d0d4dc" },
    ],
    bgGradient: "from-[#1a1b20] via-[#242730] to-[#121316]",
    borderAccent: "border-[#d8cfc4]/30",
    tagColor: "bg-[#252830] text-[#f0f2f5] border-[#3a3e4b]",
    monogram: "✦",
    expectedDate: "Q3 2026",
  },
  {
    id: "upcoming-rose",
    name: "Rose Champagne",
    subtitle: "Keanggunan romantis bernuansa floral lembut dengan kilau sentuhan rose gold feminin.",
    category: "Floral & Pastel",
    palette: [
      { name: "Dusty Maroon", color: "#5c2a38" },
      { name: "Rose Mauve", color: "#8a4557" },
      { name: "Rose Gold", color: "#e8b8be" },
      { name: "Warm Silk", color: "#fff5f6", border: "#e8ccd0" },
    ],
    bgGradient: "from-[#5c2a38] via-[#431d28] to-[#290f18]",
    borderAccent: "border-[#e8b8be]/40",
    tagColor: "bg-[#753445] text-[#ffebee] border-[#9c4b5e]",
    monogram: "❀",
    expectedDate: "Q3 2026",
  },
];

function Marketplace() {
  const [filterTab, setFilterTab] = useState<"all" | "active" | "upcoming">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const activeMatches = templates.filter((t) =>
    searchQuery === "" ? true : t.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const upcomingMatches = UPCOMING_THEMES.filter((theme) => {
    if (searchQuery === "") return true;
    const query = searchQuery.toLowerCase();
    return (
      theme.name.toLowerCase().includes(query) ||
      theme.subtitle.toLowerCase().includes(query) ||
      theme.category.toLowerCase().includes(query)
    );
  });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-14 pb-12 md:py-20 border-b border-border/40 bg-gradient-to-b from-muted/30 via-background to-background">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(199,169,121,0.12),transparent_70%)] pointer-events-none" />

          <div className="relative mx-auto max-w-5xl px-4 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold/40 bg-gold/10 text-gold text-xs font-medium mb-5 shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Koleksi Eksklusif SakinahWeb 2026</span>
            </div>

            <h1 className="font-display text-4xl md:text-6xl font-normal tracking-tight text-foreground leading-[1.15]">
              Tema &amp; Desain Undangan Digital
            </h1>

            <p className="mt-4 text-sm md:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Didesain khusus untuk layar smartphone dengan sensasi membuka amplop nyata, navigasi 4-tab intuitif, dan alur konfirmasi kehadiran yang mulus.
            </p>

            {/* Feature Pills */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border">
                <Smartphone className="h-3.5 w-3.5 text-gold" />
                Mobile-First 4 Tab
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border">
                <Music2 className="h-3.5 w-3.5 text-gold" />
                Audio Latar Otomatis
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border">
                <Gift className="h-3.5 w-3.5 text-gold" />
                Kado Digital &amp; Salin Rekening
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border">
                <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                RSVP &amp; Buku Tamu
              </span>
            </div>
          </div>
        </section>

        {/* Filter and Search Bar */}
        <section className="mx-auto max-w-6xl px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-6 border-b border-border/50">
            {/* Filter Tabs */}
            <div className="flex items-center p-1 bg-muted/60 rounded-xl border border-border/60 text-xs w-full md:w-auto">
              <button
                type="button"
                onClick={() => setFilterTab("all")}
                className={`flex-1 md:flex-initial px-4 py-2 rounded-lg font-medium transition cursor-pointer ${
                  filterTab === "all" ? "bg-card text-foreground shadow-xs font-semibold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Semua Desain ({templates.length + UPCOMING_THEMES.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterTab("active")}
                className={`flex-1 md:flex-initial px-4 py-2 rounded-lg font-medium transition cursor-pointer ${
                  filterTab === "active" ? "bg-card text-foreground shadow-xs font-semibold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Aktif &amp; Siap Pakai ({templates.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterTab("upcoming")}
                className={`flex-1 md:flex-initial px-4 py-2 rounded-lg font-medium transition cursor-pointer ${
                  filterTab === "upcoming" ? "bg-card text-foreground shadow-xs font-semibold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Koleksi Mendatang ({UPCOMING_THEMES.length})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Cari tema, gaya, atau palet..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs h-10 rounded-xl bg-card border-border/70 focus-visible:ring-gold/30"
              />
            </div>
          </div>

          {/* Catalog Grid */}
          <div className="mt-10">
            {/* Active Themes Section */}
            {(filterTab === "all" || filterTab === "active") && activeMatches.length > 0 && (
              <div className="mb-14">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-foreground">
                      Desain Aktif &amp; Siap Diterbitkan
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      Dukungan penuh integrasi data, amplop interaktif, RSVP tamu, dan pemutar musik.
                    </p>
                  </div>
                  <Badge variant="outline" className="border-gold/50 text-gold bg-gold/5 text-xs font-mono">
                    Official Release
                  </Badge>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                  <div className="lg:col-span-5 flex flex-col">
                    {templates.map((t) => (
                      <TemplateCard key={t.id} t={t} />
                    ))}
                  </div>

                  <div className="lg:col-span-7 rounded-3xl border border-border/80 bg-card p-6 md:p-8 flex flex-col justify-between shadow-sm">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono text-gold uppercase tracking-wider mb-2">
                        <Sparkles className="h-4 w-4" />
                        <span>Arsitektur Desain Resmi</span>
                      </div>
                      <h3 className="font-display text-2xl font-bold text-foreground">
                        Standar Kemewahan Warahmah • Burgundy
                      </h3>
                      <p className="text-xs md:text-sm text-muted-foreground mt-2 leading-relaxed">
                        Kami memfokuskan seluruh keahlian desain pada satu arsitektur mobile berstandar tinggi, memastikan setiap detail—dari tekstur amplop hingga kemudahan transfer kado—berfungsi tanpa cacat di ponsel semua tamu.
                      </p>

                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                          <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#6e1e33]" />
                            Dual-Screen Experience
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            Cover amplop interaktif dengan segel 3D yang terbuka mulus ke 4 tab konten utama.
                          </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                          <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#6e1e33]" />
                            Docking Bebas Hambatan
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            Navigasi bawah yang ramah jempol dengan safe-area inset otomatis untuk iPhone &amp; Android.
                          </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                          <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#6e1e33]" />
                            Kado Digital Terintegrasi
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            Kartu rekening bank dengan tombol salin instan dan integrasi kode QRIS resmi.
                          </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                          <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#6e1e33]" />
                            Audio Latar Otomatis
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            Pemutar musik latar berformat WAV ringan dengan tombol kendali yang tidak bertabrakan.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/15 -mx-6 -mb-6 md:-mx-8 md:-mb-8 p-6 rounded-b-3xl">
                      <div>
                        <div className="text-xs font-semibold text-foreground">
                          Ingin melihat simulasi langsung?
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Jalankan pratinjau mobile interaktif di layar browser Anda sekarang.
                        </div>
                      </div>
                      <Link to="/preview" search={{ theme: "t15" }} target="_blank">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 px-4 text-xs font-medium cursor-pointer rounded-xl border-border bg-card hover:bg-secondary/60 text-foreground"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1.5" />
                          Simulasi Mobile Penuh
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Upcoming Themes Section */}
            {(filterTab === "all" || filterTab === "upcoming") && upcomingMatches.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-foreground">
                      Koleksi Palet Mendatang
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      Variasi harmoni warna eksklusif yang sedang dipersiapkan oleh tim desainer SakinahWeb.
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    Dalam Pengembangan
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {upcomingMatches.map((theme) => (
                    <div
                      key={theme.id}
                      className="group rounded-3xl border border-border/70 bg-card overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col opacity-90 hover:opacity-100"
                    >
                      {/* Upcoming Thumbnail Preview */}
                      <div
                        className={`relative aspect-[3/4] bg-gradient-to-b ${theme.bgGradient} overflow-hidden flex flex-col justify-between p-5 text-white select-none`}
                      >
                        <div className={`absolute inset-3 border ${theme.borderAccent} rounded-2xl pointer-events-none`} />

                        {/* Top Tag */}
                        <div className="relative z-10 flex items-center justify-between">
                          <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${theme.tagColor}`}>
                            {theme.category}
                          </span>
                          <span className="text-[10px] tracking-wider uppercase font-mono text-white/70">
                            {theme.expectedDate}
                          </span>
                        </div>

                        {/* Center Mockup */}
                        <div className="relative z-10 my-auto text-center py-4 px-2">
                          <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-xl">
                            {theme.monogram}
                          </div>
                          <p className="text-[10px] uppercase tracking-[0.25em] text-white/70 font-serif mb-1.5">
                            THE WEDDING OF
                          </p>
                          <h3 className="font-display text-2xl font-normal text-white tracking-wide">
                            {theme.name}
                          </h3>
                          <p className="mt-2 text-[11px] text-white/75 max-w-[22ch] mx-auto leading-relaxed">
                            Preview harmoni warna &amp; tipografi tematik
                          </p>
                        </div>

                        {/* Bottom Swatches */}
                        <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/15 text-[11px] text-white/80">
                          <span className="font-serif italic text-xs">Palet Warna</span>
                          <div className="flex items-center gap-1.5">
                            {theme.palette.map((p, pIdx) => (
                              <span
                                key={pIdx}
                                className="w-3.5 h-3.5 rounded-full shadow-xs"
                                style={{
                                  backgroundColor: p.color,
                                  border: p.border ? `1px solid ${p.border}` : "1px solid rgba(255,255,255,0.3)",
                                }}
                                title={p.name}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Details */}
                      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-xl font-bold text-foreground">
                              {theme.name}
                            </h3>
                            <Badge variant="outline" className="text-[10px] font-medium text-muted-foreground border-border">
                              Segera Hadir
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                            {theme.subtitle}
                          </p>
                        </div>

                        <div className="pt-2">
                          <Button
                            variant="secondary"
                            disabled
                            className="w-full text-xs h-10 rounded-xl cursor-not-allowed opacity-80"
                          >
                            <Clock className="h-3.5 w-3.5 mr-1.5" />
                            Rilis {theme.expectedDate}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty Search State */}
            {activeMatches.length === 0 && upcomingMatches.length === 0 && (
              <div className="text-center py-16 border border-dashed border-border rounded-3xl bg-muted/20">
                <p className="text-sm text-muted-foreground">
                  Tidak ada desain atau tema yang cocok dengan pencarian "{searchQuery}".
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                  className="mt-4 text-xs cursor-pointer"
                >
                  Reset Pencarian
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Feature Highlights Section */}
        <section className="border-t border-border/50 bg-muted/20 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-semibold uppercase tracking-widest text-gold">
                STANDAR DESAIN SAKINAHWEB
              </span>
              <h2 className="font-display text-3xl font-bold text-foreground mt-2">
                Mengapa Undangan Kami Terasa Lebih Hidup?
              </h2>
              <p className="text-xs md:text-sm text-muted-foreground mt-2">
                Bukan sekadar lembaran web panjang yang membosankan. Kami merancang arsitektur mobile yang nyaman dinavigasi para tamu.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="rounded-2xl border border-border/70 bg-card p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-gold/10 border border-gold/30 flex items-center justify-center text-gold">
                  <Smartphone className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground">
                  4-Tab Dock Navigation
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Tamu dapat berpindah antara Home, Acara, Galeri, dan RSVP tanpa perlu scroll berkali-kali.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-card p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-gold/10 border border-gold/30 flex items-center justify-center text-gold">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground">
                  Amplop &amp; Segel Wax 3D
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Efek visual membuka amplop yang personal kepada setiap tamu undangan di tempat.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-card p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-gold/10 border border-gold/30 flex items-center justify-center text-gold">
                  <Gift className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground">
                  Kado Digital &amp; Rekening
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Tombol salin nomor rekening sekali klik untuk memudahkan tamu mengirimkan tanda kasih.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-card p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-gold/10 border border-gold/30 flex items-center justify-center text-gold">
                  <Music2 className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground">
                  Audio Otomatis &amp; Kontrol Musik
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Musik syahdu mengiringi pembukaan undangan dengan tombol pemutar yang mudah dijangkau.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Call to Action Banner */}
        <section className="py-16 px-4">
          <div className="mx-auto max-w-4xl rounded-3xl bg-gradient-to-br from-[#551a29] to-[#39131e] p-8 md:p-12 text-center text-white relative overflow-hidden shadow-xl border border-[#c7a979]/40">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(199,169,121,0.2),transparent_70%)] pointer-events-none" />

            <div className="relative z-10 max-w-xl mx-auto space-y-4">
              <span className="text-xs font-mono tracking-widest uppercase text-[#dec2a2]">
                MULAI SEKARANG
              </span>
              <h2 className="font-display text-3xl md:text-4xl font-normal leading-tight text-[#fff8ee]">
                Siap Membuat Undangan Pernikahan Kalian?
              </h2>
              <p className="text-xs md:text-sm text-[#ebd4bc] leading-relaxed">
                Buat draf gratis dalam hitungan menit, atur data akad dan resepsi, lalu bagikan tautan kepada keluarga tercinta.
              </p>
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link to="/wizard">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto bg-[#c7a979] hover:bg-[#d5b98a] text-[#2d0c16] font-semibold text-xs px-7 h-11 rounded-xl shadow-md cursor-pointer"
                  >
                    Buat Undangan Gratis
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Button>
                </Link>
                <Link to="/preview" search={{ theme: "t15" }} target="_blank">
                  <Button
                    size="lg"
                    variant="ghost"
                    className="w-full sm:w-auto border border-[#c7a979]/70 bg-transparent text-[#fff8ee] hover:bg-white/10 hover:text-white text-xs px-6 h-11 rounded-xl cursor-pointer"
                  >
                    <Eye className="h-4 w-4 mr-1.5" />
                    Coba Pratinjau Interaktif
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
