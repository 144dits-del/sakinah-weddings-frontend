import React, { useState, useEffect } from "react";
import { UserPlus, Edit3, Phone, MapPin, Tag, Users, FileText } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { WeddingGuest, GuestCategory } from "../types/guest";

interface GuestFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (guestData: {
    name: string;
    whatsapp: string;
    address: string;
    category: GuestCategory;
    quota: number;
    notes: string;
  }) => void;
  editingGuest?: WeddingGuest | null;
}

const CATEGORIES: GuestCategory[] = ["Keluarga", "Sahabat", "Teman", "Rekan Kerja", "Lainnya"];

export const GuestFormModal: React.FC<GuestFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingGuest,
}) => {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [category, setCategory] = useState<GuestCategory>("Teman");
  const [quota, setQuota] = useState<number>(2);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (editingGuest) {
      setName(editingGuest.name || "");
      setWhatsapp(editingGuest.whatsapp || "");
      setAddress(editingGuest.address || "");
      setCategory(editingGuest.category || "Teman");
      setQuota(editingGuest.quota || 2);
      setNotes(editingGuest.notes || "");
    } else {
      setName("");
      setWhatsapp("");
      setAddress("");
      setCategory("Teman");
      setQuota(2);
      setNotes("");
    }
  }, [editingGuest, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Nama tamu wajib diisi.");
      return;
    }
    if (!whatsapp.trim()) {
      toast.error("Nomor WhatsApp wajib diisi.");
      return;
    }

    onSave({
      name: name.trim(),
      whatsapp: whatsapp.trim(),
      address: address.trim(),
      category,
      quota: Math.max(1, quota),
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md p-6 bg-card border-border">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="text-base font-display font-semibold flex items-center gap-2">
            {editingGuest ? (
              <>
                <Edit3 className="h-4 w-4 text-gold" /> Ubah Data Tamu Undangan
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4 text-gold" /> Tambah Tamu Undangan Baru
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Nama Tamu */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Nama Lengkap Tamu *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Fadlan Ramadhan"
              className="text-xs h-9"
              autoFocus
            />
          </div>

          {/* WhatsApp */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-gold" /> Nomor WhatsApp *
            </Label>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1.5 rounded-lg border border-border bg-muted/50 text-xs font-mono font-semibold text-muted-foreground">
                +62
              </span>
              <Input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, ""))}
                placeholder="8123456789"
                className="text-xs h-9 flex-1"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Digunakan untuk pengiriman undangan otomatis via WhatsApp.
            </p>
          </div>

          {/* Alamat & Kota */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-gold" /> Alamat / Kota
            </Label>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Contoh: Jakarta Selatan"
              className="text-xs h-9"
            />
          </div>

          {/* Kategori & Kuota */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-gold" /> Kategori
              </Label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GuestCategory)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-gold" /> Kuota Kursi
              </Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={quota}
                onChange={(e) => setQuota(parseInt(e.target.value) || 1)}
                className="text-xs h-9"
              />
            </div>
          </div>

          {/* Catatan Khusus */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-gold" /> Catatan Tambahan (Opsional)
            </Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Meja VIP, Saudara Dekat"
              className="text-xs h-9"
            />
          </div>

          <DialogFooter className="pt-2 border-t border-border flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} className="rounded-full text-xs">
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full text-xs"
            >
              {editingGuest ? "Simpan Perubahan" : "Simpan Tamu"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
