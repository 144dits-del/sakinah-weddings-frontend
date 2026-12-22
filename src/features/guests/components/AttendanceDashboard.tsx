import React, { useState, useEffect } from "react";
import {
  Users,
  CheckCircle2,
  Clock,
  Download,
  Search,
  Filter,
  Sparkles,
  UserCheck,
  CalendarCheck,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { WeddingGuest } from "../types/guest";
import { getGuests, calculateGuestStats } from "../services/guestService";

interface AttendanceDashboardProps {
  weddingSubdomain: string;
  coupleNames: string;
}

export const AttendanceDashboard: React.FC<AttendanceDashboardProps> = ({
  weddingSubdomain,
  coupleNames,
}) => {
  const [guests, setGuests] = useState<WeddingGuest[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("Semua");

  const refreshGuests = () => {
    setGuests(getGuests(weddingSubdomain));
  };

  useEffect(() => {
    refreshGuests();
    const handleUpdate = () => refreshGuests();
    window.addEventListener("sakinah_guests_updated", handleUpdate);
    return () => window.removeEventListener("sakinah_guests_updated", handleUpdate);
  }, [weddingSubdomain]);

  const stats = calculateGuestStats(weddingSubdomain);

  // Filter logic
  const filteredGuests = guests.filter((g) => {
    const matchesSearch =
      g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (g.checkInStaff && g.checkInStaff.toLowerCase().includes(searchQuery.toLowerCase()));

    let matchesFilter = true;
    if (statusFilter === "Sudah Hadir") {
      matchesFilter = g.checkInStatus === "Sudah Datang";
    } else if (statusFilter === "Belum Hadir") {
      matchesFilter = g.checkInStatus === "Belum Datang";
    } else if (statusFilter === "Tidak Hadir") {
      matchesFilter = g.rsvpStatus === "Tidak Hadir";
    } else if (statusFilter === "Belum RSVP") {
      matchesFilter = g.rsvpStatus === "Belum Konfirmasi";
    }

    return matchesSearch && matchesFilter;
  });

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Nama Tamu",
      "Kategori",
      "Nomor WhatsApp",
      "Alamat",
      "Kuota Kursi",
      "Status RSVP",
      "Status Check-in",
      "Jumlah Orang Hadir (Aktual)",
      "Jam Kedatangan",
      "Petugas Check-in",
      "Catatan Meja",
    ];

    const rows = guests.map((g) => [
      `"${g.name.replace(/"/g, '""')}"`,
      `"${g.category}"`,
      `"'+62${g.whatsapp}"`,
      `"${(g.address || "").replace(/"/g, '""')}"`,
      g.quota,
      `"${g.rsvpStatus}"`,
      `"${g.checkInStatus}"`,
      g.checkInStatus === "Sudah Datang" ? g.actualAttendees || g.quota || 1 : 0,
      g.checkInTime ? `"${new Date(g.checkInTime).toLocaleString("id-ID")}"` : '""',
      `"${(g.checkInStaff || "").replace(/"/g, '""')}"`,
      `"${(g.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Laporan-Kehadiran-${weddingSubdomain || "wedding"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Laporan kehadiran berhasil diekspor ke CSV.");
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-[10px] uppercase font-semibold">Total Undangan</span>
            <Users className="h-4 w-4 text-gold" />
          </div>
          <div className="text-2xl font-bold font-display text-foreground">{stats.totalGuests}</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Tamu terdaftar</div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 mb-1">
            <span className="text-[10px] uppercase font-semibold">RSVP Hadir</span>
            <CalendarCheck className="h-4 w-4" />
          </div>
          <div className="text-2xl font-bold font-display text-emerald-600 dark:text-emerald-400">
            {stats.confirmedAttending}
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Konfirmasi RSVP</div>
        </div>

        <div className="p-4 rounded-2xl border border-gold/40 bg-gold/5 shadow-xs">
          <div className="flex items-center justify-between text-gold mb-1">
            <span className="text-[10px] uppercase font-semibold">Sudah Datang</span>
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="text-2xl font-bold font-display text-gold">{stats.checkedIn}</div>
          <div className="text-[10px] text-gold/80 mt-0.5">Undangan check-in</div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-[10px] uppercase font-semibold">Belum Datang</span>
            <Clock className="h-4 w-4" />
          </div>
          <div className="text-2xl font-bold font-display text-muted-foreground">{stats.notCheckedIn}</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Belum memindai QR</div>
        </div>

        <div className="p-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/5 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 mb-1">
            <span className="text-[10px] uppercase font-semibold">Total Orang Hadir</span>
            <UserCheck className="h-4 w-4" />
          </div>
          <div className="text-2xl font-bold font-display text-emerald-600 dark:text-emerald-400">
            {stats.totalActualAttendees}
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Orang di dalam venue</div>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between text-primary mb-1">
            <span className="text-[10px] uppercase font-semibold">Persentase</span>
            <span className="font-mono text-xs font-bold">{stats.attendanceRate}%</span>
          </div>
          <div className="w-full bg-muted h-2 rounded-full overflow-hidden mt-2">
            <div
              className="bg-gold h-full rounded-full transition-all duration-300"
              style={{ width: `${stats.attendanceRate}%` }}
            />
          </div>
          <div className="text-[10px] text-muted-foreground mt-1.5">Tingkat kehadiran</div>
        </div>
      </div>

      {/* Toolbar & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-3 rounded-2xl border border-border">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama tamu, kategori, petugas..."
              className="text-xs h-9 pl-8"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs"
            >
              <option value="Semua">Semua Status</option>
              <option value="Sudah Hadir">Sudah Hadir</option>
              <option value="Belum Hadir">Belum Hadir</option>
              <option value="Tidak Hadir">Tidak Hadir</option>
              <option value="Belum RSVP">Belum RSVP</option>
            </select>
          </div>
        </div>

        <Button
          onClick={handleExportCSV}
          variant="outline"
          size="sm"
          className="text-xs rounded-full h-9 gap-1.5 shrink-0 border-gold/40 text-foreground hover:bg-gold/10"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-gold" />
          Ekspor Laporan (CSV)
        </Button>
      </div>

      {/* Table */}
      <div className="border border-border rounded-2xl overflow-hidden bg-card shadow-xs text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-muted/70 border-b border-border font-semibold text-muted-foreground">
                <th className="p-3">Nama Tamu</th>
                <th className="p-3">Kategori</th>
                <th className="p-3 text-center">Kuota Kursi</th>
                <th className="p-3">Status RSVP</th>
                <th className="p-3 text-center">Jumlah Datang</th>
                <th className="p-3">Waktu Check-in</th>
                <th className="p-3">Petugas Jaga</th>
                <th className="p-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    Tidak ada catatan kehadiran yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredGuests.map((guest) => {
                  const isArrived = guest.checkInStatus === "Sudah Datang";
                  return (
                    <tr
                      key={guest.id}
                      className={`border-b border-border/50 hover:bg-muted/30 transition ${
                        isArrived ? "bg-emerald-500/[0.02]" : ""
                      }`}
                    >
                      <td className="p-3">
                        <div className="font-semibold text-foreground">{guest.name}</div>
                        <div className="font-mono text-[10px] text-gold">{guest.invitationCode}</div>
                      </td>

                      <td className="p-3">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted text-muted-foreground border border-border">
                          {guest.category}
                        </span>
                      </td>

                      <td className="p-3 text-center font-bold text-foreground">
                        {guest.quota} Orang
                      </td>

                      <td className="p-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            guest.rsvpStatus === "Hadir"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : guest.rsvpStatus === "Tidak Hadir"
                              ? "bg-destructive/10 text-destructive"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {guest.rsvpStatus}
                        </span>
                      </td>

                      <td className="p-3 text-center">
                        {isArrived ? (
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                            {guest.actualAttendees || guest.quota || 1}
                          </span>
                        ) : (
                          <span className="text-muted-foreground font-mono">-</span>
                        )}
                      </td>

                      <td className="p-3 text-muted-foreground">
                        {guest.checkInTime ? (
                          <div>
                            <span className="font-mono text-foreground font-semibold">
                              {new Date(guest.checkInTime).toLocaleTimeString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <span className="text-[10px] block text-muted-foreground">
                              {new Date(guest.checkInTime).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                              })}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>

                      <td className="p-3 text-muted-foreground">
                        {guest.checkInStaff || "-"}
                      </td>

                      <td className="p-3 text-right">
                        {isArrived ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                            <CheckCircle2 className="h-3 w-3" /> Hadir di Lokasi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border">
                            <Clock className="h-3 w-3" /> Belum Datang
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
