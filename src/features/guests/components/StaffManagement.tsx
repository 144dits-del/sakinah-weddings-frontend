import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Smartphone,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { CheckInStaff } from "../types/guest";
import {
  getCheckInStaffList,
  saveCheckInStaffList,
} from "../services/guestService";

interface StaffManagementProps {
  weddingSubdomain: string;
}

export const StaffManagement: React.FC<StaffManagementProps> = ({
  weddingSubdomain,
}) => {
  const [staffList, setStaffList] = useState<CheckInStaff[]>([]);
  const [newStaffName, setNewStaffName] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setStaffList(getCheckInStaffList(weddingSubdomain));
  }, [weddingSubdomain]);

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim()) {
      toast.error("Nama petugas tidak boleh kosong.");
      return;
    }

    const newStaff: CheckInStaff = {
      id: `stf_${Date.now()}`,
      name: newStaffName.trim(),
      role: "Check-in Staff",
      active: true,
    };

    const updated = [...staffList, newStaff];
    setStaffList(updated);
    saveCheckInStaffList(weddingSubdomain, updated);
    setNewStaffName("");
    toast.success(`Petugas "${newStaff.name}" berhasil ditambahkan.`);
  };

  const handleDeleteStaff = (staffId: string) => {
    const staff = staffList.find((s) => s.id === staffId);
    if (staff?.role === "Wedding Owner") {
      toast.error("Akun Pemilik Undangan tidak dapat dihapus.");
      return;
    }
    const updated = staffList.filter((s) => s.id !== staffId);
    setStaffList(updated);
    saveCheckInStaffList(weddingSubdomain, updated);
    toast.success("Petugas berhasil dihapus.");
  };

  const handleCopyStaffLink = (staff: CheckInStaff) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://sakinahweb.id";
    const link = `${origin}/dashboard/check-in?staff=${encodeURIComponent(staff.name)}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link);
      setCopiedId(staff.id);
      toast.success(`Tautan scanner khusus HP untuk ${staff.name} berhasil disalin!`);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-gold" />
          <h2 className="font-display text-base font-bold text-foreground">
            Pengaturan Petugas Penerima Tamu (Check-in Staff)
          </h2>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Tambahkan panitia atau petugas penerima tamu yang bertugas di lokasi pernikahan. Petugas dapat membuka scanner melalui browser HP mereka tanpa perlu mengakses seluruh panel admin atau data sensitif pernikahan Anda.
        </p>

        {/* Add Staff Form */}
        <form onSubmit={handleAddStaff} className="pt-2 flex items-center gap-2">
          <Input
            value={newStaffName}
            onChange={(e) => setNewStaffName(e.target.value)}
            placeholder="Contoh: Rian (Pintu Utama) atau Siti (Meja VIP)"
            className="text-xs h-9"
          />
          <Button
            type="submit"
            className="bg-gold hover:bg-gold/90 text-primary-foreground text-xs h-9 px-4 rounded-xl gap-1.5 shrink-0"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Tambah Petugas
          </Button>
        </form>
      </div>

      {/* Staff Table */}
      <div className="border border-border rounded-2xl overflow-hidden bg-card shadow-xs text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-muted/70 border-b border-border font-semibold text-muted-foreground">
              <th className="p-3">Nama Petugas</th>
              <th className="p-3">Peran Akses</th>
              <th className="p-3">Akses Scanner di HP</th>
              <th className="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {staffList.map((staff) => {
              const isOwner = staff.role === "Wedding Owner";
              return (
                <tr key={staff.id} className="border-b border-border/50 hover:bg-muted/30 transition">
                  <td className="p-3 font-semibold text-foreground flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    {staff.name}
                  </td>
                  <td className="p-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        isOwner
                          ? "bg-gold/15 text-gold border-gold/30"
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {staff.role}
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => handleCopyStaffLink(staff)}
                      className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline cursor-pointer"
                    >
                      <Smartphone className="h-3.5 w-3.5 text-gold" />
                      <span>{copiedId === staff.id ? "Tersalin!" : "Salin Tautan HP Petugas"}</span>
                    </button>
                  </td>
                  <td className="p-3 text-right">
                    {!isOwner && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteStaff(staff.id)}
                        className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
                        title="Hapus Petugas"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
