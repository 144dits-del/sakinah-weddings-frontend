import React, { useState, useEffect } from "react";
import {
  Users,
  UserPlus,
  Search,
  Filter,
  QrCode,
  Share2,
  Copy,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { WeddingGuest, GuestCategory } from "../types/guest";
import {
  getGuests,
  addGuest,
  updateGuest,
  deleteGuest,
  calculateGuestStats,
} from "../services/guestService";
import { GuestFormModal } from "./GuestFormModal";
import { GuestQRCodeModal } from "./GuestQRCodeModal";
import { canUseFeature, getEffectivePackage } from "@/features/packages/packagePermissions";

interface GuestTableProps {
  weddingSubdomain: string;
  coupleNames: string;
}

export const GuestTable: React.FC<GuestTableProps> = ({
  weddingSubdomain,
  coupleNames,
}) => {
  const [guests, setGuests] = useState<WeddingGuest[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<WeddingGuest | null>(null);
  const [activeQRGuest, setActiveQRGuest] = useState<WeddingGuest | null>(null);
  const [qrEnabled, setQrEnabled] = useState(false);

  useEffect(() => {
    const refreshPackage = () => setQrEnabled(canUseFeature(getEffectivePackage(), "qr_rsvp"));
    refreshPackage();
    window.addEventListener("sakinah_package_changed", refreshPackage);
    return () => window.removeEventListener("sakinah_package_changed", refreshPackage);
  }, []); 

  const refreshGuests = () => {
    const list = getGuests(weddingSubdomain);
    setGuests(list);
  };

  useEffect(() => {
    refreshGuests();
    const handleUpdate = () => refreshGuests();
    window.addEventListener("sakinah_guests_updated", handleUpdate);
    return () => window.removeEventListener("sakinah_guests_updated", handleUpdate);
  }, [weddingSubdomain]);

  const stats = calculateGuestStats(weddingSubdomain);

  const handleSaveGuest = (data: {
    name: string;
    whatsapp: string;
    address: string;
    category: GuestCategory;
    quota: number;
    notes: string;
  }) => {
    if (editingGuest) {
      updateGuest(weddingSubdomain, editingGuest.id, data);
      toast.success(`Data tamu "${data.name}" berhasil diperbarui.`);
      setEditingGuest(null);
    } else {
      const created = addGuest(weddingSubdomain, data);
      toast.success(`Tamu "${created.name}" berhasil ditambahkan.`);
    }
    refreshGuests();
  };

  const handleDelete = (guest: WeddingGuest) => {
    if (!confirm(`Hapus tamu "${guest.name}" dari daftar undangan?`)) return;
    deleteGuest(weddingSubdomain, guest.id);
    toast.success(`Tamu "${guest.name}" dihapus.`);
    refreshGuests();
  };

  const handleCopyLink = async (guest: WeddingGuest) => {
    const url = `${window.location.origin}/invite/${guest.invitationToken}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.info(`Link pratinjau untuk ${guest.name} disalin. Belum tersedia secara publik.`);
    } catch {
      toast.error("Gagal menyalin tautan. Periksa izin clipboard browser.");
    }
  };

  const handleSendWhatsApp = (_guest: WeddingGuest) => {
    // Drafts and guest tokens live only in this browser; never report a local link as sent.
    toast.info("WhatsApp Share Link gratis tersedia setelah undangan dan daftar tamu dipublikasikan di server.");
  };

  // Filtering
  const filteredGuests = guests.filter((g) => {
    const matchesSearch =
      g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.whatsapp.includes(searchQuery) ||
      (g.address && g.address.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory =
      selectedCategory === "Semua" || g.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        <div className="p-3 rounded-xl border border-border bg-card shadow-xs">
          <div className="text-[10px] text-muted-foreground uppercase font-semibold">Total Tamu</div>
          <div className="text-xl font-bold font-display text-foreground mt-0.5">{stats.totalGuests}</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Orang diundang</div>
        </div>

        <div className="p-3 rounded-xl border border-border bg-card shadow-xs">
          <div className="text-[10px] text-muted-foreground uppercase font-semibold">Terkirim</div>
          <div className="text-xl font-bold font-display text-primary mt-0.5">{stats.invitationsSent}</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Via WhatsApp</div>
        </div>

        <div className="p-3 rounded-xl border border-border bg-card shadow-xs">
          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase font-semibold">RSVP Hadir</div>
          <div className="text-xl font-bold font-display text-emerald-600 dark:text-emerald-400 mt-0.5">
            {stats.confirmedAttending}
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Konfirmasi siap datang</div>
        </div>

        <div className="p-3 rounded-xl border border-border bg-card shadow-xs">
          <div className="text-[10px] text-destructive uppercase font-semibold">Tidak Hadir</div>
          <div className="text-xl font-bold font-display text-destructive mt-0.5">{stats.notAttending}</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Berhalangan</div>
        </div>

        <div className="p-3 rounded-xl border border-border bg-card shadow-xs">
          <div className="text-[10px] text-amber-500 uppercase font-semibold">Belum RSVP</div>
          <div className="text-xl font-bold font-display text-amber-500 mt-0.5">{stats.pendingRSVP}</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Menunggu respon</div>
        </div>

        <div className="p-3 rounded-xl border border-gold/40 bg-gold/5 shadow-xs">
          <div className="text-[10px] text-gold uppercase font-semibold">Sudah Datang</div>
          <div className="text-xl font-bold font-display text-gold mt-0.5">{stats.checkedIn}</div>
          <div className="text-[10px] text-gold/80 mt-0.5">Tamu check-in di venue</div>
        </div>

        <div className="p-3 rounded-xl border border-border bg-card shadow-xs">
          <div className="text-[10px] text-muted-foreground uppercase font-semibold">Belum Datang</div>
          <div className="text-xl font-bold font-display text-muted-foreground mt-0.5">{stats.notCheckedIn}</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Dalam perjalanan</div>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-3 rounded-2xl border border-border">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama tamu, WhatsApp, alamat..."
              className="text-xs h-9 pl-8"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs"
            >
              <option value="Semua">Semua Kategori</option>
              <option value="Keluarga">Keluarga</option>
              <option value="Sahabat">Sahabat</option>
              <option value="Teman">Teman</option>
              <option value="Rekan Kerja">Rekan Kerja</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
        </div>

        <Button
          onClick={() => {
            setEditingGuest(null);
            setIsAddModalOpen(true);
          }}
          className="bg-gold hover:bg-gold/90 text-primary-foreground text-xs rounded-full h-9 gap-1.5 shrink-0"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Tambah Tamu Undangan
        </Button>
      </div>

      {/* Guest Table */}
      <div className="border border-border rounded-2xl overflow-hidden bg-card shadow-xs text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-muted/70 border-b border-border font-semibold text-muted-foreground">
                <th className="p-3">Nama Tamu</th>
                <th className="p-3">WhatsApp</th>
                <th className="p-3">Kategori & Alamat</th>
                <th className="p-3 text-center">Kuota Kursi</th>
                <th className="p-3">Status RSVP</th>
                <th className="p-3">Status Check-in</th>
                <th className="p-3 text-right">Aksi Undangan</th>
              </tr>
            </thead>
            <tbody>
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    <Users className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                    <p className="font-semibold text-xs">Tidak ada data tamu yang cocok</p>
                    <p className="text-[11px] mt-0.5">
                      Klik "Tambah Tamu Undangan" untuk mendaftarkan tamu baru.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredGuests.map((guest) => {
                  return (
                    <tr key={guest.id} className="border-b border-border/50 hover:bg-muted/30 transition">
                      {/* Nama & Kode */}
                      <td className="p-3">
                        <div className="font-semibold text-foreground">{guest.name}</div>
                        <div className="font-mono text-[10px] text-gold">{guest.invitationCode}</div>
                      </td>

                      {/* WhatsApp */}
                      <td className="p-3 font-mono text-[11px] text-muted-foreground">
                        +62 {guest.whatsapp}
                      </td>

                      {/* Kategori & Alamat */}
                      <td className="p-3">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted text-muted-foreground border border-border">
                          {guest.category}
                        </span>
                        {guest.address && (
                          <div className="text-[10px] text-muted-foreground mt-0.5 truncate max-w-[130px]">
                            {guest.address}
                          </div>
                        )}
                      </td>

                      {/* Kuota */}
                      <td className="p-3 text-center font-bold text-foreground">
                        {guest.quota} Orang
                      </td>

                      {/* RSVP */}
                      <td className="p-3">
                        {guest.rsvpStatus === "Hadir" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                            <CheckCircle2 className="h-3 w-3" />
                            Hadir ({guest.rsvpAttendees || guest.quota} org)
                          </span>
                        )}
                        {guest.rsvpStatus === "Tidak Hadir" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-destructive bg-destructive/10 px-2 py-0.5 rounded-full border border-destructive/20">
                            <XCircle className="h-3 w-3" />
                            Tidak Hadir
                          </span>
                        )}
                        {guest.rsvpStatus === "Belum Konfirmasi" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border">
                            <Clock className="h-3 w-3" />
                            Belum Konfirmasi
                          </span>
                        )}
                        {guest.rsvpStatus === "Belum Pasti" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                            <Clock className="h-3 w-3" />
                            Ragu-ragu
                          </span>
                        )}
                      </td>

                      {/* Check-in */}
                      <td className="p-3">
                        {guest.checkInStatus === "Sudah Datang" ? (
                          <div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gold bg-gold/15 px-2 py-0.5 rounded-full border border-gold/40">
                              <Sparkles className="h-3 w-3" />
                              Sudah Datang ({guest.actualAttendees || guest.quota} org)
                            </span>
                            {guest.checkInTime && (
                              <div className="text-[10px] text-muted-foreground mt-0.5">
                                {new Date(guest.checkInTime).toLocaleTimeString("id-ID", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">Belum Datang</span>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {qrEnabled && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-gold hover:bg-gold/10"
                              title="Buka QR Pass Undangan"
                              onClick={() => setActiveQRGuest(guest)}
                            >
                              <QrCode className="h-4 w-4" />
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-500/10"
                            title="Kirim Undangan WhatsApp"
                            onClick={() => handleSendWhatsApp(guest)}
                          >
                            <Send className="h-4 w-4" />
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                            title="Salin Link Personal"
                            onClick={() => handleCopyLink(guest)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                            title="Ubah Data Tamu"
                            onClick={() => {
                              setEditingGuest(guest);
                              setIsAddModalOpen(true);
                            }}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                            title="Hapus Tamu"
                            onClick={() => handleDelete(guest)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Guest Modal */}
      <GuestFormModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingGuest(null);
        }}
        onSave={handleSaveGuest}
        editingGuest={editingGuest}
      />

      {/* QR Code Pass Modal */}
      <GuestQRCodeModal
        isOpen={activeQRGuest !== null}
        onClose={() => setActiveQRGuest(null)}
        guest={activeQRGuest}
        coupleNames={coupleNames}
      />
    </div>
  );
};
