import { Link } from "@tanstack/react-router";
import {
  Bell,
  CalendarDays,
  CalendarPlus,
  Camera,
  Crown,
  Film,
  Gift,
  Heart,
  Images,
  KeyRound,
  Languages,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  MessageSquareHeart,
  Music,
  Palette,
  QrCode,
  Receipt,
  Send,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  User,
  UserCheck,
  UtensilsCrossed,
  Video,
} from "lucide-react";
import { useState, useEffect } from "react";
import { getEffectivePackage, isDemoModeActive } from "@/features/packages/packagePermissions";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export interface NavItemConfig {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface NavSectionConfig {
  title: string;
  items: NavItemConfig[];
}

export const navSections: NavSectionConfig[] = [
  {
    title: "Utama",
    items: [{ name: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Mempelai & Acara",
    items: [
      { name: "Pengaturan Umum", icon: SlidersHorizontal },
      { name: "Pilih Tema", icon: Palette },
      { name: "Mempelai Pria", icon: User },
      { name: "Mempelai Wanita", icon: Sparkles },
      { name: "Cerita Cinta", icon: Heart },
      { name: "Informasi Acara", icon: CalendarDays },
    ],
  },
  {
    title: "Undangan & Tamu",
    items: [
      { name: "Informasi Undangan", icon: Mail },
      { name: "RSVP Undangan", icon: UserCheck },
      { name: "Petugas Check-in", icon: QrCode },
      { name: "Manajemen Kehadiran", icon: Sparkles },
      { name: "Petugas Acara", icon: ShieldCheck },
      { name: "Acara Tambahan", icon: CalendarPlus },
      { name: "Bahasa Custom", icon: Languages },
      { name: "Kirim Undangan", icon: Send },
    ],
  },
  {
    title: "Media & Interaktif",
    items: [
      { name: "Foto Galeri", icon: Images },
      { name: "Background Music", icon: Music },
      { name: "Slide Image", icon: Sliders },
      { name: "Video Galeri", icon: Film },
      { name: "Kado Nikah", icon: Gift },
      { name: "Doa dan Harapan", icon: MessageSquareHeart },
      { name: "Wedding Wall", icon: MessageSquare },
      { name: "Ucapan Meja", icon: UtensilsCrossed },
      { name: "Video Undangan", icon: Video },
    ],
  },
  {
    title: "Pengaturan & Akun",
    items: [
      { name: "Pemberitahuan", icon: Bell },
      { name: "Pengaturan Akun", icon: ShieldCheck },
      { name: "Photo Profile", icon: Camera },
      { name: "Kata Sandi", icon: KeyRound },
      { name: "Histori Transaksi", icon: Receipt },
    ],
  },
];

export const menu = [
  "Dashboard",
  "Pengaturan Umum",
  "Pilih Tema",
  "Mempelai Pria",
  "Mempelai Wanita",
  "Cerita Cinta",
  "Informasi Acara",
  "Informasi Undangan",
  "RSVP Undangan",
  "Petugas Check-in",
  "Manajemen Kehadiran",
  "Petugas Acara",
  "Acara Tambahan",
  "Bahasa Custom",
  "Kirim Undangan",
  "Foto Galeri",
  "Background Music",
  "Slide Image",
  "Video Galeri",
  "Kado Nikah",
  "Doa dan Harapan",
  "Wedding Wall",
  "Ucapan Meja",
  "Video Undangan",
  "Pemberitahuan",
  "Pengaturan Akun",
  "Photo Profile",
  "Kata Sandi",
  "Histori Transaksi",
];

// Menentukan fitur mana yang membutuhkan paket tertentu
const packageRequirements: Record<string, "Mawaddah" | "Warahmah"> = {
  "RSVP Undangan": "Mawaddah",
  "Cerita Cinta": "Mawaddah",
  "Acara Tambahan": "Mawaddah",
  "Bahasa Custom": "Mawaddah",
  "Petugas Check-in": "Mawaddah",
  "Manajemen Kehadiran": "Mawaddah",
  "Petugas Acara": "Mawaddah",
  "Slide Image": "Mawaddah",
  "Video Galeri": "Mawaddah",
  "Wedding Wall": "Mawaddah",
  "Ucapan Meja": "Mawaddah",
  "Video Undangan": "Warahmah",
};

export function UserSidebar({ active = "Dashboard" }: { active?: string }) {
  const [activePkg, setActivePkg] = useState("Sakinah");
  const [isDemo, setIsDemo] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setActivePkg(getEffectivePackage());
    setIsDemo(isDemoModeActive());

    // Dengarkan perubahan paket global
    const handlePkgChange = () => {
      setActivePkg(getEffectivePackage());
      setIsDemo(isDemoModeActive());
    };
    window.addEventListener("sakinah_package_changed", handlePkgChange);
    return () => {
      window.removeEventListener("sakinah_package_changed", handlePkgChange);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("sakinah_user_email");
    localStorage.removeItem("sakinah_user_role");
    window.location.href = "/login";
  };

  const isFeatureLocked = (m: string) => {
    const req = packageRequirements[m];
    if (!req) return false;
    if (activePkg === "Warahmah") return false;
    if (activePkg === "Mawaddah" && req === "Mawaddah") return false;
    return true;
  };

  const renderNavList = (onNavigate?: () => void) => (
    <div className="space-y-4">
      {navSections.map((section) => (
        <div key={section.title} className="space-y-1">
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            {section.title}
          </div>
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const locked = isFeatureLocked(item.name);
              const isActive = item.name === active;
              const req = packageRequirements[item.name];
              const Icon = item.icon;

              return (
                <Link
                  to="/dashboard"
                  search={{ tab: item.name }}
                  key={item.name}
                  onClick={() => onNavigate?.()}
                  className={cn(
                    "group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors",
                    isActive
                      ? "bg-gold/15 text-gold font-semibold"
                      : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0 truncate">
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5 shrink-0 transition-colors",
                        isActive ? "text-gold" : "text-muted-foreground/70 group-hover:text-foreground",
                      )}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  {req && (
                    <span className="shrink-0 flex items-center ml-1.5">
                      {locked ? (
                        <Lock className="h-3 w-3 text-muted-foreground/50" />
                      ) : (
                        <span
                          className={cn(
                            "text-[9px] px-1 py-0.2 rounded font-bold uppercase",
                            req === "Warahmah"
                              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                              : "bg-gold/15 text-gold",
                          )}
                        >
                          {req === "Warahmah" ? "ULTRA" : "PRO"}
                        </span>
                      )}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const activeBadgeLabel = isDemo
    ? "Demo Mode Aktif"
    : activePkg === "Warahmah"
      ? "Eksklusif VIP"
      : activePkg === "Mawaddah"
        ? "Lifetime Premium"
        : "Free Member";

  return (
    <>
      {/* Mobile Drawer Trigger & Sheet */}
      <div className="md:hidden fixed bottom-5 right-5 z-50">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-sidebar/95 backdrop-blur-md border border-border shadow-lg text-foreground text-xs font-medium hover:bg-sidebar-accent transition cursor-pointer active:scale-95"
              aria-label="Buka Menu Navigasi"
            >
              <Menu className="h-4 w-4 text-gold" />
              <span className="font-display font-semibold">Menu</span>
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0 flex flex-col bg-sidebar border-r border-border">
            <SheetHeader className="p-4 border-b border-border text-left">
              <SheetTitle className="flex items-center gap-2 font-display text-base font-semibold">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-gold to-amber-600 text-white font-display text-xs">
                  S
                </span>
                SakinahWeb
              </SheetTitle>
              <SheetDescription className="text-[11px] text-muted-foreground">
                Navigasi Panel Kontrol Pernikahan
              </SheetDescription>
            </SheetHeader>

            {/* Read-only tier display in mobile drawer */}
            <div className="px-4 pt-3 pb-1">
              <div className="rounded-xl border border-border/70 bg-sidebar-accent/40 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1">
                    <Crown className="h-3 w-3 text-gold" />
                    Paket Undangan
                  </span>
                  <span
                    className={cn(
                      "text-[9px] px-1.5 py-0.5 rounded-full font-bold",
                      activePkg === "Warahmah"
                        ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                        : activePkg === "Mawaddah"
                          ? "bg-gold/20 text-gold"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {activePkg === "Warahmah" ? "VIP" : activePkg === "Mawaddah" ? "PRO" : "FREE"}
                  </span>
                </div>
                <div className="mt-1 font-display text-xs font-semibold text-foreground">
                  Paket {activePkg}
                  <span className="ml-1 text-[10px] font-normal text-muted-foreground">({activeBadgeLabel})</span>
                </div>
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto p-4">{renderNavList(() => setMobileOpen(false))}</nav>

            <div className="p-3 border-t border-border">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-destructive hover:bg-destructive/10 text-xs font-medium text-left cursor-pointer border-0 bg-transparent transition"
              >
                <LogOut className="h-4 w-4" /> Keluar dari Akun
              </button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Permanent Editorial Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 border-r border-border bg-sidebar flex-col h-screen sticky top-0">
        <Link to="/" className="flex items-center gap-2.5 p-4 border-b border-border group">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-gold to-amber-600 text-white font-display text-sm font-semibold shadow-xs">
            S
          </span>
          <div className="flex flex-col">
            <span className="font-display text-base font-bold text-foreground tracking-tight leading-tight group-hover:text-gold transition-colors">
              SakinahWeb
            </span>
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground/70 font-medium">
              Wedding Atelier
            </span>
          </div>
        </Link>

        {/* Read-only package display (no mutation / no switcher) */}
        <div className="px-3 pt-3 pb-1">
          <div className="rounded-xl border border-border/70 bg-sidebar-accent/40 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1">
                <Crown className="h-3 w-3 text-gold" />
                Paket Undangan
              </span>
              <span
                className={cn(
                  "text-[9px] px-1.5 py-0.5 rounded-full font-bold",
                  activePkg === "Warahmah"
                    ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                    : activePkg === "Mawaddah"
                      ? "bg-gold/20 text-gold"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {activePkg === "Warahmah" ? "VIP" : activePkg === "Mawaddah" ? "PRO" : "FREE"}
              </span>
            </div>
            <div className="mt-1 font-display text-xs font-semibold text-foreground">
              Paket {activePkg}
              <span className="ml-1 text-[10px] font-normal text-muted-foreground">({activeBadgeLabel})</span>
            </div>
          </div>
        </div>

        {/* Navigation list with vertical scroll access */}
        <nav className="flex-1 overflow-y-auto p-3 text-xs">{renderNavList()}</nav>

        {/* Editorial Footer */}
        <div className="p-3 border-t border-border">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-destructive hover:bg-destructive/10 text-xs font-medium text-left cursor-pointer border-0 bg-transparent transition"
          >
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </div>
      </aside>
    </>
  );
}
