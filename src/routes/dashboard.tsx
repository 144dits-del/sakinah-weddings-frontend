import { createFileRoute, Link } from "@tanstack/react-router";
import { getBaseDomain } from "@/lib/utils";
import { normalizeDomain, checkDomainAvailability } from "@/features/onboarding/services/onboardingService";
import { UserSidebar, menu } from "@/components/dashboard/UserSidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast, Toaster } from "sonner";
import { useState, useEffect, useRef } from "react";
import { getNextOnboardingPath } from "@/features/onboarding/services/onboardingService";
import {
  getStoredWeddingData,
  setStoredWeddingData,
  getStoredPackage,
  setStoredPackage,
  formatRupiah,
  WeddingData,
  emptyWedding,
} from "@/lib/dummy-data";
import { PhotoUploadCard } from "@/features/media/components/PhotoUploadCard";
import { AlbumManager } from "@/features/media/components/AlbumManager";
import { GuestTable } from "@/features/guests/components/GuestTable";
import { QRCodeScanner } from "@/features/guests/components/QRCodeScanner";
import { GuestLinkImport } from "@/features/guests/components/GuestLinkImport";
import { AttendanceDashboard } from "@/features/guests/components/AttendanceDashboard";
import { StaffManagement } from "@/features/guests/components/StaffManagement";
import { DemoPackageSwitcher } from "@/features/packages/components/DemoPackageSwitcher";
import { PaymentModal } from "@/features/payments/components/PaymentModal";
import { supabase } from "@/integrations/supabase/client";
import { activePackage, getPaymentAccount } from "@/features/payments/liveCheckout";
import { InvitationExtrasEditor } from "@/features/invitation/components/InvitationExtrasEditor";
import { ServerSyncCard } from "@/features/invitation/components/ServerSyncCard";
import { PublishCard } from "@/features/invitation/components/PublishCard";
import { invitationService } from "@/features/invitation/api/invitationService";
import { publicWedding, type PublicWedding } from "../../supabase/functions/_shared/publication";
import { canonical, openServerDraft, restoreServerDraft, saveServerDraft, type ServerSync } from "@/features/invitation/services/draftSync";
import { MusicSelector } from "@/features/media/components/MusicSelector";
import { PackageUpgradeModal } from "@/features/packages/components/PackageUpgradeModal";
import { getEffectivePackage, canUseFeature, PackageTier, FeatureId } from "@/features/packages/packagePermissions";
import {
  Lock,
  Settings,
  Image as ImageIcon,
  Music,
  Heart,
  Gift,
  MessageCircle,
  Users,
  Calendar,
  Mail,
  Palette,
  Video,
  Plus,
  Trash2,
  MapPin,
  Globe,
  Share2,
  Copy,
  Volume2,
  Sparkles,
  Award,
  Bell,
  User,
  Key,
  CreditCard,
  Tv,
  Check,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";

// Register TanStack Route
export const Route = createFileRoute("/dashboard")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      tab: (search.tab as string) || "Dashboard",
    };
  },
  component: Dashboard,
});

// Menentukan fitur mana yang membutuhkan paket minimal
const packageRequirements: Record<string, "Mawaddah" | "Warahmah"> = {
  "RSVP Undangan": "Mawaddah",
  "Petugas Check-in": "Mawaddah",
  "Manajemen Kehadiran": "Mawaddah",
  "Petugas Acara": "Mawaddah",
  "Cerita Cinta": "Mawaddah",
  "Acara Tambahan": "Mawaddah",
  "Bahasa Custom": "Mawaddah",
  "Slide Image": "Mawaddah",
  "Video Galeri": "Warahmah",
  "Wedding Wall": "Mawaddah",
  "Ucapan Meja": "Mawaddah",
  "Video Undangan": "Warahmah",
};

// Other catalogue entries are retired from the live product; saved selections remain untouched.
const defaultDashboardTemplates = [{ id: "t15", name: "Warahmah • Burgundy", type: "Basic", bg: "from-rose-950 via-red-900 to-amber-50", icon: "✦", popular: true }];

function Dashboard() {
  const { tab } = Route.useSearch();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [activePkg, setActivePkg] = useState("Sakinah");
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [targetUpgradeTier, setTargetUpgradeTier] = useState<"Mawaddah" | "Warahmah">("Mawaddah");
  
  // Muat daftar template dari localStorage jika ada, dipetakan ke format dashboard
  const [templatesList, setTemplatesList] = useState<any[]>(defaultDashboardTemplates);

  const [weddingData, setWeddingData] = useState<WeddingData>(emptyWedding);
  const [selectedTemplate, setSelectedTemplate] = useState("t15");
  const [selectedMusic, setSelectedMusic] = useState("Beautiful - Instrumental");
  const [customLanguage, setCustomLanguage] = useState<Record<string, string>>({});
  
  // States untuk forms
  const [domainName, setDomainName] = useState("");
  const [siteTitle, setSiteTitle] = useState("");
  const [siteDesc, setSiteDesc] = useState("");
  const [siteKeywords, setSiteKeywords] = useState("");
  const [invitationNote, setInvitationNote] = useState("");
  const [turutMengundang, setTurutMengundang] = useState("");

  // Mempelai Pria Form
  const [groomFull, setGroomFull] = useState("");
  const [groomNick, setGroomNick] = useState("");
  const [groomFather, setGroomFather] = useState("");
  const [groomMother, setGroomMother] = useState("");
  const [groomHidePhoto, setGroomHidePhoto] = useState(false);

  // Mempelai Wanita Form
  const [brideFull, setBrideFull] = useState("");
  const [brideNick, setBrideNick] = useState("");
  const [brideFather, setBrideFather] = useState("");
  const [brideMother, setBrideMother] = useState("");
  const [brideFront, setBrideFront] = useState(false);
  const [brideBio, setBrideBio] = useState("");

  // Informasi Acara Form
  const [religion, setReligion] = useState("Islam");
  const [timezone, setTimezone] = useState("WIB");
  const [mapType, setMapType] = useState("Static Map");
  
  const [akadShow, setAkadShow] = useState(true);
  const [akadDate, setAkadDate] = useState("");
  const [akadTime, setAkadTime] = useState("");
  const [akadVenue, setAkadVenue] = useState("");
  const [akadMaps, setAkadMaps] = useState("");
  const [akadMain, setAkadMain] = useState(true);

  const [resepsiShow, setResepsiShow] = useState(true);
  const [resepsiDate, setResepsiDate] = useState("");
  const [resepsiTime, setResepsiTime] = useState("");
  const [resepsiVenue, setResepsiVenue] = useState("");
  const [resepsiMaps, setResepsiMaps] = useState("");
  const [resepsiMain, setResepsiMain] = useState(false);

  // RSVP Form
  const [rsvpActive, setRsvpActive] = useState(true);

  // Kado Nikah Form
  const [kadoActive, setKadoActive] = useState(false);
  const [kadoRekening, setKadoRekening] = useState<any[]>([]);
  const [kadoCara, setKadoCara] = useState("Silahkan transfer ke rekening tertera untuk memberikan kado digital.");

  // Kirim Undangan Form
  const [guestName, setGuestName] = useState("");
  const [guestAddress, setGuestAddress] = useState("");

  const [serverSync, setServerSync] = useState<ServerSync>({ status: "loading", slug: null });
  const [serverBusy, setServerBusy] = useState(false);
  const serverSyncRef = useRef<ServerSync>(serverSync);
  const serverQueue = useRef<Promise<void>>(Promise.resolve());

  // undefined: not known yet; null: not published.
  const [published, setPublished] = useState<PublicWedding | null>();
  const serverSlug = serverSync.slug;
  const isDraft = serverSync.status === "local-only" || published === null;
  const publicUrl = serverSlug && typeof window !== "undefined" ? `${window.location.origin}/${serverSlug}` : "";

  useEffect(() => {
    if (!serverSlug) return;
    let current = true;
    invitationService.get(serverSlug)
      .then((row) => { if (current) setPublished(row.published_data); })
      .catch(() => { if (current) setPublished(undefined); });
    return () => { current = false; };
  }, [serverSlug]);

  const updateServerSync = (next: ServerSync) => {
    serverSyncRef.current = next;
    setServerSync(next);
  };

  const hydrateForms = (data: WeddingData) => {
    setWeddingData(data);

    // Muat data domain & SEO
    setDomainName(data.subdomain);
    setSiteTitle(localStorage.getItem("sakinah_site_title") || `Website Pernikahan ${data.groom.nickname} dan ${data.bride.nickname}`);
    setSiteDesc(localStorage.getItem("sakinah_site_desc") || `Website ini merupakan website Pernikahan ${data.groom.fullName} dan ${data.bride.fullName} yang akan segera melakukan resepsi pernikahan. Silahkan berikan doa dan harapan untuk kami berdua.`);
    setSiteKeywords(localStorage.getItem("sakinah_site_keywords") || `Pernikahan ${data.groom.fullName} dan ${data.bride.fullName}, Nikah Online, Webnikah, Nikah adbi, Nikah rara`);

    // Muat nama mempelai
    setGroomFull(data.groom.fullName);
    setGroomNick(data.groom.nickname);
    setGroomFather(data.groom.father);
    setGroomMother(data.groom.mother);
    setGroomHidePhoto(localStorage.getItem("sakinah_groom_hide_photo") === "true");

    setBrideFull(data.bride.fullName);
    setBrideNick(data.bride.nickname);
    setBrideFather(data.bride.father);
    setBrideMother(data.bride.mother);
    setBrideFront(localStorage.getItem("sakinah_bride_front") === "true");
    setBrideBio(localStorage.getItem("sakinah_bride_bio") || "Mempelai wanita yang shalihah dan anggun.");

    // Muat Acara
    setReligion(data.religion || "Islam");
    setTimezone(data.timezone || "WIB");
    setMapType(localStorage.getItem("sakinah_map_type") || "Static Map");

    setAkadDate(data.akad.date);
    setAkadTime(`${data.akad.start} - ${data.akad.end}`);
    setAkadVenue(data.akad.venue);
    setAkadMaps(data.akad.maps || "");
    setAkadMain(data.mainEvent ? data.mainEvent === "akad" : localStorage.getItem("sakinah_akad_main") !== "false");

    setResepsiDate(data.resepsi.date);
    setResepsiTime(`${data.resepsi.start} - ${data.resepsi.end}`);
    setResepsiVenue(data.resepsi.venue);
    setResepsiMaps(data.resepsi.maps || "");
    setResepsiMain(data.mainEvent ? data.mainEvent === "resepsi" : localStorage.getItem("sakinah_resepsi_main") === "true");
  };

  // Antrean menjaga urutan simpan agar versi lama tidak menimpa versi baru.
  const runServerAction = (action: (email: string) => Promise<ServerSync>, reloadForms = false) => {
    serverQueue.current = serverQueue.current.then(async () => {
      setServerBusy(true);
      try {
        const next = await action(localStorage.getItem("sakinah_user_email") || "");
        if (reloadForms) hydrateForms(getStoredWeddingData());
        updateServerSync(next);
        if (next.status === "synced") toast.success("Undangan tersimpan di server.");
        if (next.status === "conflict") toast.error("Versi di server berbeda. Pilih versi yang dipakai di bagian atas halaman.");
      } catch (error) {
        const { slug, status } = serverSyncRef.current;
        if (slug !== null && status === "synced") updateServerSync({ status: "unsaved", slug });
        toast.error(error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : "Server tidak dapat dihubungi. Draf tetap ada di browser ini.");
      } finally {
        setServerBusy(false);
      }
    });
  };

  const saveToServer = (overwrite = false) =>
    runServerAction((email) => saveServerDraft(invitationService, email, serverSyncRef.current.slug, overwrite), overwrite);
  const changePublication = async (slug: string, publish: boolean) => {
    try {
      const row = await invitationService.setPublished(slug, publish);
      setPublished(row.published_data);
      toast.success(publish ? "Undangan sudah tayang untuk tamu." : "Undangan ditarik. Tamu tidak bisa membukanya lagi.");
    } catch (error) {
      toast.error(error instanceof Error && !(error instanceof TypeError)
        ? error.message
        : "Server tidak dapat dihubungi. Status publikasi tidak berubah.");
    }
  };
  // Simpan dulu: yang dipublikasikan server adalah draf di server, dan konflik harus dipilih pengguna.
  const publishInvitation = () => runServerAction(async (email) => {
    const next = await saveServerDraft(invitationService, email, serverSyncRef.current.slug);
    if (next.status === "synced") await changePublication(next.slug, true);
    return next;
  });
  const unpublishInvitation = () => {
    if (!serverSlug) return;
    serverQueue.current = serverQueue.current.then(async () => {
      setServerBusy(true);
      await changePublication(serverSlug, false);
      setServerBusy(false);
    });
  };
  const loadFromServer = () => {
    const { slug } = serverSyncRef.current;
    runServerAction((email) => slug
      ? restoreServerDraft(invitationService, email, slug)
      : openServerDraft(invitationService, email), true);
  };
  // Simpan pertama harus dipilih pengguna karena alamatnya langsung dipesan di server.
  const syncIfOnServer = () => {
    const { status } = serverSyncRef.current;
    if (status === "synced" || status === "unsaved") saveToServer();
  };

  // Muat data saat load
  useEffect(() => {
    // Local draft identity is not authentication. Only Supabase Auth may open the dashboard.
    let mounted = true;
    void supabase.auth.getUser().then(async ({ data: { user }, error }) => {
      if (!mounted) return;
      if (error || !user || user.is_anonymous) {
        setIsAuthorized(false);
        window.location.replace('/login');
        return;
      }
      const email = user.email || '';
      localStorage.setItem('sakinah_user_email', email);
      const sync = await openServerDraft(invitationService, email)
        .catch((): ServerSync => ({ status: 'unavailable', slug: null }));
      if (!mounted) return;
      const nextPath = getNextOnboardingPath(email);
      if (sync.slug === null && nextPath !== '/dashboard') {
        setIsAuthorized(false);
        window.location.replace(nextPath);
        return;
      }
      hydrateForms(getStoredWeddingData());
      updateServerSync(sync);
      try {
        const account = await getPaymentAccount();
        const localSlug = getStoredWeddingData().subdomain;
        const invitation = account.invitations.find((item) => item.slug === localSlug);
        if (mounted) setActivePkg(invitation ? activePackage(account.entitlements, invitation.id) : 'Sakinah');
      } catch {
        // Fail closed: unavailable server does not grant paid features.
        if (mounted) setActivePkg('Sakinah');
      }
      if (mounted) setIsAuthorized(true);
    });

    // The retired catalogue in localStorage is preserved for migration, not shown.
    setTemplatesList(defaultDashboardTemplates);

    const data = getStoredWeddingData();
    hydrateForms(data);
    // Paid tier is loaded only from the authenticated server entitlement above.
    setActivePkg('Sakinah');
    // Authenticated entitlement is applied after draft hydration.
    setSelectedTemplate("t15");
    setSelectedMusic(localStorage.getItem("sakinah_selected_music") || "Beautiful - Instrumental");

    // Muat RSVP
    setRsvpActive(localStorage.getItem("sakinah_rsvp_active") !== "false");

    // Muat Kado
    setKadoActive(localStorage.getItem("sakinah_kado_active") === "true");
    const storedRek = localStorage.getItem("sakinah_kado_rekening");
    let reks = [];
    if (storedRek) {
      try {
        const parsed = JSON.parse(storedRek);
        if (Array.isArray(parsed)) reks = parsed;
      } catch (e) {}
    }
    setKadoRekening(reks);
    setKadoCara(localStorage.getItem("sakinah_kado_cara") || "Silahkan transfer ke rekening tertera untuk memberikan kado digital.");

    // Muat Bahasa custom
    const storedLang = localStorage.getItem("sakinah_custom_language");
    let langs = {
      coverText: "Akan segera melangsungkan pernikahan",
      coverButton: "Buka Undangan",
      openingTitle: "Assalamu'alaikum",
      openingText: "Dengan Rahmat Allah yang Maha Kuasa...",
    };
    if (storedLang) {
      try {
        const parsed = JSON.parse(storedLang);
        if (parsed && typeof parsed === "object") langs = { ...langs, ...parsed };
      } catch (e) {}
    }
    setCustomLanguage(langs);

    // Muat Informasi Undangan
    setTurutMengundang(localStorage.getItem("sakinah_turut_mengundang") || "Seluruh Keluarga Besar");
    setInvitationNote(localStorage.getItem("sakinah_invitation_note") || "Tanpa mengurangi rasa hormat, mohon kehadirannya.");

    // Dengarkan perubahan paket global & templates list
    const handlePkgChange = () => {
      // Browser-local demo events cannot change an authenticated entitlement.
    };
    const handleTemplatesChange = () => setTemplatesList(defaultDashboardTemplates);
    window.addEventListener("sakinah_package_changed", handlePkgChange);
    window.addEventListener("sakinah_admin_tmpls_changed", handleTemplatesChange);
    return () => {
      window.removeEventListener("sakinah_package_changed", handlePkgChange);
      window.removeEventListener("sakinah_admin_tmpls_changed", handleTemplatesChange);
    };
  }, []);

  const handleSaveWeddingData = (updated: WeddingData) => {
    setStoredWeddingData(updated);
    setWeddingData(updated);
    toast.success("Informasi Pernikahan tersimpan di browser ini.", { duration: 2500 });
    syncIfOnServer();
  };

  const handleSaveGeneralSettings = () => {
    const slug = normalizeDomain(domainName);
    const email = localStorage.getItem("sakinah_user_email") || "";
    if (domainName.trim() && (slug !== domainName.trim().toLowerCase() || !checkDomainAvailability(slug, email).locallyAvailable)) {
      toast.error("Nama alamat tidak valid atau telah dipakai oleh draft lain di browser ini.");
      return;
    }
    const serverSlug = serverSyncRef.current.slug;
    if (serverSlug !== null && slug !== serverSlug) {
      setDomainName(serverSlug);
      toast.error("Alamat yang sudah tersimpan di server belum bisa diganti.");
      return;
    }
    const updated = { ...weddingData, subdomain: slug };
    setStoredWeddingData(updated);
    setWeddingData(updated);
    setDomainName(slug);
    localStorage.setItem("sakinah_site_title", siteTitle);
    localStorage.setItem("sakinah_site_desc", siteDesc);
    localStorage.setItem("sakinah_site_keywords", siteKeywords);
    toast.success("Nama alamat & SEO tersimpan di browser ini.");
    syncIfOnServer();
  };

  const handleSaveGroom = () => {
    const updated = {
      ...weddingData,
      groom: { ...weddingData.groom, fullName: groomFull, nickname: groomNick, father: groomFather, mother: groomMother },
    };
    handleSaveWeddingData(updated);
    localStorage.setItem("sakinah_groom_hide_photo", String(groomHidePhoto));
  };

  const handleSaveBride = () => {
    const updated = {
      ...weddingData,
      bride: { ...weddingData.bride, fullName: brideFull, nickname: brideNick, father: brideFather, mother: brideMother },
    };
    handleSaveWeddingData(updated);
    localStorage.setItem("sakinah_bride_front", String(brideFront));
    localStorage.setItem("sakinah_bride_bio", brideBio);
  };

  const handleSaveEvents = () => {
    // Parse time
    const akadParts = akadTime.split("-");
    const startAkad = akadParts[0]?.trim() || "14:30";
    const endAkad = akadParts[1]?.trim() || "14:30";

    const resepsiParts = resepsiTime.split("-");
    const startResepsi = resepsiParts[0]?.trim() || "14:30";
    const endResepsi = resepsiParts[1]?.trim() || "14:30";

    const updated = {
      ...weddingData,
      religion,
      timezone,
      mainEvent: akadMain ? "akad" as const : resepsiMain ? "resepsi" as const : undefined,
      akad: { date: akadDate, start: startAkad, end: endAkad, venue: akadVenue, maps: akadMaps },
      resepsi: { date: resepsiDate, start: startResepsi, end: endResepsi, venue: resepsiVenue, maps: resepsiMaps },
    };
    handleSaveWeddingData(updated);
    localStorage.setItem("sakinah_map_type", mapType);
    localStorage.setItem("sakinah_akad_main", String(akadMain));
    localStorage.setItem("sakinah_resepsi_main", String(resepsiMain));
  };

  const handleSaveInvitation = () => {
    localStorage.setItem("sakinah_turut_mengundang", turutMengundang);
    localStorage.setItem("sakinah_invitation_note", invitationNote);
    toast.success("Informasi Undangan berhasil diperbarui!");
  };

  const handleAddRekening = () => {
    if (kadoRekening.length >= 3) {
      toast.error("Maksimal hanya diperbolehkan 3 rekening bank.");
      return;
    }
    const newRek = { bank: "BCA", nomor: "1234567890", pemilik: weddingData.groom.fullName };
    const nextRek = [...kadoRekening, newRek];
    setKadoRekening(nextRek);
    localStorage.setItem("sakinah_kado_rekening", JSON.stringify(nextRek));
    toast.success("Rekening baru berhasil ditambahkan!");
  };

  const handleRemoveRekening = (index: number) => {
    const next = kadoRekening.filter((_, i) => i !== index);
    setKadoRekening(next);
    localStorage.setItem("sakinah_kado_rekening", JSON.stringify(next));
    toast.success("Rekening berhasil dihapus.");
  };

  const handleSaveKado = () => {
    localStorage.setItem("sakinah_kado_active", String(kadoActive));
    localStorage.setItem("sakinah_kado_cara", kadoCara);
    toast.success("Informasi Kado Pernikahan berhasil disimpan!");
  };

  const handleSelectTemplate = (id: string, _isPremium: boolean) => {
    if (id !== "t15") return;
    setSelectedTemplate(id);
    localStorage.setItem("sakinah_selected_template", id);
    if (weddingData.subdomain) {
      localStorage.setItem(`sakinah_selected_template_${weddingData.subdomain}`, id);
    }
    window.dispatchEvent(new Event("sakinah_template_changed"));
    toast.success(`Berhasil mengaktifkan tema: ${templatesList.find((t) => t.id === id)?.name}`);
  };

  const handleSelectMusic = (title: string) => {
    setSelectedMusic(title);
    localStorage.setItem("sakinah_selected_music", title);
    toast.success(`Berhasil memilih musik latar: ${title}`);
  };

  const handleSaveLanguage = () => {
    localStorage.setItem("sakinah_custom_language", JSON.stringify(customLanguage));
    toast.success("Bahasa kustom berhasil disimpan!");
  };

  const handleOpenUpgradePayment = (_pkg: "Mawaddah" | "Warahmah") => {
    toast.info("Pembayaran belum tersedia. Paket premium tidak dapat diaktifkan tanpa verifikasi server.");
  };

  const handleGroomPhotoChange = (photoUrl: string) => {
    const updated = {
      ...weddingData,
      groom: { ...weddingData.groom, photoUrl },
    };
    handleSaveWeddingData(updated);
    toast.success("Foto mempelai pria berhasil disimpan.");
  };

  const handleGroomPhotoRemove = () => {
    const updated = {
      ...weddingData,
      groom: { ...weddingData.groom, photoUrl: "" },
    };
    handleSaveWeddingData(updated);
    toast.success("Foto mempelai pria dihapus.");
  };

  const handleBridePhotoChange = (photoUrl: string) => {
    const updated = {
      ...weddingData,
      bride: { ...weddingData.bride, photoUrl },
    };
    handleSaveWeddingData(updated);
    toast.success("Foto mempelai wanita berhasil disimpan.");
  };

  const handleBridePhotoRemove = () => {
    const updated = {
      ...weddingData,
      bride: { ...weddingData.bride, photoUrl: "" },
    };
    handleSaveWeddingData(updated);
    toast.success("Foto mempelai wanita dihapus.");
  };

  const isFeatureLocked = (m: string) => {
    const featureMap: Record<string, string> = {
      "Cerita Cinta": "love_story",
      "Acara Tambahan": "extra_events",
      "Bahasa Custom": "custom_language",
      "Kirim Undangan": "send_invitation",
      "Slide Image": "photo_slideshow",
      "Wedding Wall": "wedding_wall",
      "Ucapan Meja": "table_speech",
      "Video Undangan": "video_invitation",
      "Video Galeri": "video_gallery",
      "RSVP Undangan": "qr_rsvp",
      "Petugas Check-in": "qr_rsvp",
      "Manajemen Kehadiran": "qr_rsvp",
      "Petugas Acara": "qr_rsvp",
    };
    const featId = featureMap[m];
    if (featId) {
      return !canUseFeature(activePkg as PackageTier, featId as FeatureId);
    }
    const req = packageRequirements[m];
    if (!req) return false;
    if (activePkg === "Warahmah") return false;
    if (activePkg === "Mawaddah" && req === "Mawaddah") return false;
    return true;
  };

  // Komponen Helper untuk Lock State
  const renderLockedState = (m: string) => {
    const req = packageRequirements[m] || "Mawaddah";
    return (
      <div className="rounded-2xl border border-gold/30 bg-gradient-to-br from-cream/40 via-background to-gold-soft/10 p-8 text-center max-w-lg mx-auto my-12 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-gold-soft opacity-10 rounded-full blur-xl" />
        <div className="grid h-16 w-16 place-items-center rounded-full bg-gold-soft mx-auto mb-4 text-gold">
          <Lock className="h-7 w-7" />
        </div>
        <h3 className="font-display text-xl text-foreground font-semibold">Fitur Terkunci (Minimal Paket {req})</h3>
        <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
          Fitur kelola <strong>{m}</strong> hanya tersedia untuk pelanggan yang menggunakan paket minimal{" "}
          <span className="text-gold font-bold">{req}</span>. Saat ini Anda menggunakan paket{" "}
          <span className="font-semibold">{activePkg}</span>.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            onClick={() => {
              setTargetUpgradeTier(req as any);
              setUpgradeModalOpen(true);
            }}
            className="bg-gold hover:bg-gold/90 text-primary-foreground font-medium rounded-full px-6 py-2 shadow-sm text-xs cursor-pointer"
          >
            Pilihan Upgrade ke {req}
          </Button>
        </div>
      </div>
    );
  };

  if (isAuthorized === null) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-6 select-none">
        <Toaster position="top-right" richColors />
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold mb-3" />
        <span className="text-xs text-muted-foreground font-semibold">Memuat Keamanan...</span>
      </div>
    );
  }

  if (isAuthorized === false) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-6 max-w-sm mx-auto">
        <Toaster position="top-right" richColors />
        <ShieldAlert className="h-16 w-16 text-rose-500 mb-4 animate-bounce" />
        <h1 className="font-display text-2xl font-bold text-foreground">Akses Ditolak!</h1>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          Silakan masuk ke akun Anda terlebih dahulu untuk dapat mengelola undangan pernikahan Anda di Dashboard.
        </p>
        <div className="mt-6 flex flex-col gap-2 w-full">
          <Button onClick={() => window.location.href = "/login"} className="bg-gold hover:bg-gold/90 text-primary-foreground font-semibold rounded-full w-full">
            Masuk ke Akun
          </Button>
          <Button onClick={() => window.location.href = "/"} variant="outline" className="rounded-full w-full">
            Kembali ke Landing Page
          </Button>
        </div>
      </div>
    );
  }

  const groomName = weddingData.groom?.nickname?.trim() || weddingData.groom?.fullName?.trim() || "";
  const brideName = weddingData.bride?.nickname?.trim() || weddingData.bride?.fullName?.trim() || "";
  const coupleGreeting = groomName && brideName
    ? `${groomName} & ${brideName}`
    : groomName || brideName || "Calon Pengantin";

  const eventDateRaw = weddingData.akad?.date || weddingData.resepsi?.date || "";
  const formattedEventDate = (() => {
    if (!eventDateRaw) return "";
    try {
      const d = new Date(eventDateRaw);
      return !Number.isNaN(d.getTime())
        ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(d)
        : eventDateRaw;
    } catch {
      return eventDateRaw;
    }
  })();

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <Toaster position="top-right" closeButton richColors />
      <UserSidebar active={tab} />

      <main className="flex-1 p-5 md:p-8 max-w-full overflow-x-hidden">
        {/* HEADER DASHBOARD */}
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-border/40 pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Badge variant="outline" className="border-gold/40 text-gold text-[10px] tracking-wide font-normal">
                {published ? "Tayang" : serverSync.status === "synced" ? "Draft" : "Draft Lokal"}
              </Badge>
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" /> {serverSync.status === "synced" ? "Tersimpan di Server" : "Tersimpan di Browser"}
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold text-foreground">
              Hai, {coupleGreeting} 👋
            </h1>
            <p className="text-muted-foreground text-xs mt-1">
              Kelola undangan pernikahan Anda dari panel kontrol SakinahWeb.
            </p>
          </div>
          <div className="flex gap-2 items-center flex-wrap">
            <Button
              onClick={() => {
                setTargetUpgradeTier(activePkg === "Mawaddah" ? "Warahmah" : "Mawaddah");
                setUpgradeModalOpen(true);
              }}
              size="sm"
              className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full text-xs gap-1.5 shadow-sm"
            >
              <Award className="h-3.5 w-3.5" /> Upgrade Paket
            </Button>
            <Link to="/preview" search={{ theme: selectedTemplate }} target="_blank">
              <Button
                variant={activePkg === "Warahmah" ? "default" : "outline"}
                size="sm"
                className={`rounded-full flex items-center gap-1.5 text-xs ${
                  activePkg === "Warahmah"
                    ? "bg-amber-600 hover:bg-amber-700 text-white shadow-sm font-semibold"
                    : ""
                }`}
              >
                <Share2 className="h-3.5 w-3.5" /> {activePkg === "Warahmah" ? "Lihat Website (Full Page)" : "Lihat Website"}
              </Button>
            </Link>
            <Link to="/wizard">
              <Button size="sm" variant="outline" className="rounded-full text-xs">
                Buat Ulang di Wizard
              </Button>
            </Link>
          </div>
        </div>

        {(tab === "Dashboard" || tab === "Pengaturan Umum" || ["unavailable", "unsaved", "conflict"].includes(serverSync.status)) && (
          <ServerSyncCard
            sync={serverSync}
            slug={weddingData.subdomain}
            busy={serverBusy}
            onRetry={loadFromServer}
            onSave={saveToServer}
            onUseServer={loadFromServer}
          />
        )}

        {serverSlug && (tab === "Dashboard" || tab === "Pengaturan Umum" || tab === "Kirim Undangan") && (
          <PublishCard
            url={publicUrl}
            published={published === undefined ? undefined : published !== null}
            hasChanges={canonical(publicWedding(weddingData, serverSlug)) !== canonical(published)}
            disabled={serverBusy || serverSync.status === "conflict"}
            onPublish={publishInvitation}
            onUnpublish={unpublishInvitation}
          />
        )}

        {/* DEMO PACKAGE SWITCHER */}
        <a href="/billing" className="mb-6 inline-block rounded-full border border-gold px-5 py-2 text-sm">Paket dan pembayaran terverifikasi →</a>

        {/* -------------------- 1. TAB DASHBOARD UTAMA -------------------- */}
        {tab === "Dashboard" && (
          <div className="space-y-6">
            {/* Status ringkasan editorial */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* 1. Paket Aktif */}
              <div className="rounded-2xl border border-border bg-card p-5 relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Paket Langganan</span>
                    <Award className="h-4 w-4 text-gold" />
                  </div>
                  <div className="font-display text-xl font-bold mt-2 text-foreground">
                    Paket {activePkg}
                  </div>
                  <Badge variant={activePkg === "Sakinah" ? "secondary" : "default"} className="mt-2 text-[10px]">
                    {activePkg === "Sakinah" ? "Paket Gratis (Free)" : "Lifetime Premium"}
                  </Badge>
                  <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                    {activePkg === "Sakinah"
                      ? "Fitur standar aktif."
                      : "Semua fitur eksklusif premium aktif untuk akun Anda."}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between text-[10px]">
                  <span className="text-muted-foreground">Status lisensi: <span className="font-medium text-foreground">Aktif</span></span>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetUpgradeTier(activePkg === "Mawaddah" ? "Warahmah" : "Mawaddah");
                      setUpgradeModalOpen(true);
                    }}
                    className="text-gold font-semibold hover:underline cursor-pointer"
                  >
                    Upgrade Paket &rarr;
                  </button>
                </div>
              </div>

              {/* 2. Domain & Alamat Undangan */}
              <div className="rounded-2xl border border-border bg-card p-5 relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Alamat Domain</span>
                    <Globe className="h-4 w-4 text-gold" />
                  </div>
                  {weddingData.subdomain ? (
                    <>
                      <div className="font-mono text-xs mt-2 text-gold font-semibold truncate">
                        https://{getBaseDomain()}/{weddingData.subdomain}
                      </div>
                      <Badge variant="outline" className="mt-2 text-[10px] border-amber-500/40 text-amber-600 dark:text-amber-400">
                        {published ? "Sudah tayang" : isDraft ? "Belum dipublikasikan" : "Status belum diperiksa"}
                      </Badge>
                      <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                        {published ? "Tamu dapat membuka undangan dari tautan ini." : "Tautan aktif setelah undangan dipublikasikan."}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="text-xs mt-2 font-semibold text-muted-foreground">
                        Domain Belum Dipilih
                      </div>
                      <Badge variant="outline" className="mt-2 text-[10px] border-border text-muted-foreground">
                        Belum Diatur (Pending)
                      </Badge>
                      <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                        Simpan nama alamat sebagai draft lokal. Tautan aktif setelah undangan dipublikasikan.
                      </p>
                    </>
                  )}
                </div>
                <div className="mt-4 pt-3 border-t border-border/50">
                  <Link
                    to="/dashboard"
                    search={{ tab: "Pengaturan Umum" }}
                    className="text-[10px] text-gold hover:underline font-medium inline-flex items-center gap-1"
                  >
                    Kelola Domain &rarr;
                  </Link>
                </div>
              </div>

              {/* 3. Tanggal & Jadwal Acara */}
              <div className="rounded-2xl border border-border bg-card p-5 relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Tanggal Acara</span>
                    <Calendar className="h-4 w-4 text-gold" />
                  </div>
                  {formattedEventDate ? (
                    <>
                      <div className="font-display text-lg font-bold mt-2 text-foreground truncate">
                        {formattedEventDate}
                      </div>
                      <Badge variant="secondary" className="mt-2 text-[10px]">
                        {weddingData.akad?.date ? "Akad Terjadwal" : "Resepsi Terjadwal"}
                      </Badge>
                      <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed truncate">
                        {weddingData.akad?.venue || weddingData.resepsi?.venue || "Lokasi acara belum diisi"}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="text-xs mt-2 font-semibold text-muted-foreground">
                        Tanggal Belum Diatur
                      </div>
                      <Badge variant="outline" className="mt-2 text-[10px] border-border text-muted-foreground">
                        Jadwal Kosong
                      </Badge>
                      <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                        Atur jadwal akad nikah dan resepsi pernikahan Anda.
                      </p>
                    </>
                  )}
                </div>
                <div className="mt-4 pt-3 border-t border-border/50">
                  <Link
                    to="/dashboard"
                    search={{ tab: "Informasi Acara" }}
                    className="text-[10px] text-gold hover:underline font-medium inline-flex items-center gap-1"
                  >
                    Atur Jadwal Acara &rarr;
                  </Link>
                </div>
              </div>

              {/* 4. Konfirmasi Tamu (RSVP) */}
              <div className="rounded-2xl border border-border bg-card p-5 relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Konfirmasi Tamu (RSVP)</span>
                    <Mail className="h-4 w-4 text-gold" />
                  </div>
                  <div className="font-display text-2xl font-bold mt-2 text-foreground">
                    0 <span className="text-xs text-muted-foreground font-normal">tamu</span>
                  </div>
                  <Badge variant="outline" className="mt-2 text-[10px] border-border text-muted-foreground">
                    Belum Ada Konfirmasi
                  </Badge>
                  <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                    Belum ada konfirmasi kehadiran tamu karena undangan masih berupa draf lokal.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-border/50">
                  <Link
                    to="/dashboard"
                    search={{ tab: "RSVP Undangan" }}
                    className="text-[10px] text-gold hover:underline font-medium inline-flex items-center gap-1"
                  >
                    Buka Buku Tamu &rarr;
                  </Link>
                </div>
              </div>
            </div>

            {/* Banner Informasi Draf Lokal */}
            {isDraft && (
            <div className="rounded-2xl border border-gold/20 bg-gradient-to-r from-gold-soft/40 via-cream/30 to-gold-soft/20 p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge className="bg-gold text-primary-foreground text-[9px] uppercase tracking-wider">
                    Draf
                  </Badge>
                  <span className="text-xs font-semibold text-foreground">Draft Undangan Belum Dipublikasikan</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Anda dapat melengkapi informasi kedua mempelai, tema, dan rangkaian acara sebelum tautan resmi diluncurkan.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link to="/preview" search={{ theme: selectedTemplate }} target="_blank">
                  <Button variant="outline" size="sm" className="rounded-full text-xs h-8">
                    Pratinjau Draf
                  </Button>
                </Link>
              </div>
            </div>
            )}

            {/* Pintasan Cepat Pengeditan */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-gold" /> Pintasan Cepat Persiapan Undangan
                </h2>
                <span className="text-[11px] text-muted-foreground">Langkah inti persiapan</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Link
                  to="/dashboard"
                  search={{ tab: "Mempelai Pria" }}
                  className="rounded-xl border border-border bg-card p-4 hover:border-gold/40 hover:shadow-sm transition group flex items-start gap-3"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground group-hover:text-gold transition">
                      Mempelai Pria & Wanita
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {weddingData.groom.fullName || weddingData.bride.fullName
                        ? `${weddingData.groom.nickname || "Pria"} & ${weddingData.bride.nickname || "Wanita"}`
                        : "Lengkapi data nama dan profil kedua mempelai"}
                    </p>
                  </div>
                </Link>

                <Link
                  to="/dashboard"
                  search={{ tab: "Informasi Acara" }}
                  className="rounded-xl border border-border bg-card p-4 hover:border-gold/40 hover:shadow-sm transition group flex items-start gap-3"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground group-hover:text-gold transition">
                      Informasi Acara
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {formattedEventDate || "Atur tanggal akad nikah, resepsi, dan peta lokasi"}
                    </p>
                  </div>
                </Link>

                <Link
                  to="/dashboard"
                  search={{ tab: "Pilih Tema" }}
                  className="rounded-xl border border-border bg-card p-4 hover:border-gold/40 hover:shadow-sm transition group flex items-start gap-3"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold">
                    <Palette className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground group-hover:text-gold transition">
                      Pilih Tema Desain
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Tema terpilih: <span className="font-medium text-foreground">{selectedTemplate}</span>
                    </p>
                  </div>
                </Link>

                <Link
                  to="/dashboard"
                  search={{ tab: "Pengaturan Umum" }}
                  className="rounded-xl border border-border bg-card p-4 hover:border-gold/40 hover:shadow-sm transition group flex items-start gap-3"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground group-hover:text-gold transition">
                      Pengaturan Umum & Domain
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {weddingData.subdomain ? `${getBaseDomain()}/${weddingData.subdomain}${isDraft ? " (draft)" : ""}` : "Atur nama alamat dan judul SEO"}
                    </p>
                  </div>
                </Link>

                <Link
                  to="/dashboard"
                  search={{ tab: "RSVP Undangan" }}
                  className="rounded-xl border border-border bg-card p-4 hover:border-gold/40 hover:shadow-sm transition group flex items-start gap-3"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground group-hover:text-gold transition">
                      RSVP & Kehadiran Tamu
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Konfigurasi formulir konfirmasi dan daftar hadir
                    </p>
                  </div>
                </Link>

                <Link
                  to="/dashboard"
                  search={{ tab: "Foto Galeri" }}
                  className="rounded-xl border border-border bg-card p-4 hover:border-gold/40 hover:shadow-sm transition group flex items-start gap-3"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold">
                    <ImageIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground group-hover:text-gold transition">
                      Galeri Foto & Dokumentasi
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Unggah foto prewedding dan momen bahagia
                    </p>
                  </div>
                </Link>
              </div>
            </div>

            {/* Menu Navigasi Seluruh Fitur */}
            <div>
              <h2 className="font-display text-base font-bold mb-3 text-foreground flex items-center gap-2">
                <Settings className="h-4 w-4 text-gold" /> Seluruh Menu Pengaturan
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {menu
                  .filter((item) => item !== "Dashboard" && item !== "Pemberitahuan")
                  .map((m) => {
                    const locked = isFeatureLocked(m);
                    return (
                      <Link
                        key={m}
                        to="/dashboard"
                        search={{ tab: m }}
                        className="text-left rounded-2xl border border-border bg-card p-4 hover:shadow-md transition relative group cursor-pointer"
                      >
                        <div className="grid h-9 w-9 place-items-center rounded-xl bg-gold-soft mb-2.5 text-gold">
                          {m.includes("Mempelai") ? (
                            <Users className="h-4.5 w-4.5" />
                          ) : m.includes("Tema") ? (
                            <Palette className="h-4.5 w-4.5" />
                          ) : m.includes("Acara") ? (
                            <Calendar className="h-4.5 w-4.5" />
                          ) : m.includes("RSVP") ? (
                            <Mail className="h-4.5 w-4.5" />
                          ) : m.includes("Foto") || m.includes("Slide") ? (
                            <ImageIcon className="h-4.5 w-4.5" />
                          ) : m.includes("Music") ? (
                            <Music className="h-4.5 w-4.5" />
                          ) : m.includes("Kado") ? (
                            <Gift className="h-4.5 w-4.5" />
                          ) : (
                            <Sparkles className="h-4.5 w-4.5" />
                          )}
                        </div>
                        <div className="font-semibold text-xs flex items-center gap-1.5">
                          {m}
                          {locked && <Lock className="h-3 w-3 text-muted-foreground/60" />}
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-1">Buka pengaturan {m.toLowerCase()}</p>
                      </Link>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {/* -------------------- 2. PENGATURAN UMUM / DOMAIN -------------------- */}
        {tab === "Pengaturan Umum" && (
          <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl">
            <h2 className="font-display text-lg font-bold mb-4 text-foreground flex items-center gap-2">
              <Globe className="h-5 w-5 text-gold" /> Pengaturan Domain & Informasi Website
            </h2>
            <div className="space-y-4">
              <div>
                <Label className="text-xs" htmlFor="invitation-slug">Nama alamat undangan</Label>
                                <div className="flex mt-1.5 items-center rounded-md border border-input overflow-hidden">
                                  <span className="px-3 text-xs font-mono text-gold whitespace-nowrap">{getBaseDomain()}/</span>
                                  <Input
                                    id="invitation-slug"
                                    value={domainName}
                                    onChange={(e) => setDomainName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                                    className="border-0 text-xs"
                                    placeholder="nama-kalian"
                                    maxLength={63}
                                  />
                                </div>
                                <p className="text-[10px] text-gold mt-1.5 font-medium">
                                  Pratinjau format: https://{getBaseDomain()}/{domainName || "nama-kalian"}
                                </p>
                                <p className="mt-2 text-[10px] text-muted-foreground bg-cream/40 px-3 py-2 rounded-lg border border-gold/10">
                                  Ketersediaan alamat diperiksa saat undangan pertama kali disimpan ke server.
                                </p>
              </div>

              <div className="border-t border-border/60 my-4 pt-4 space-y-4">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Pengaturan Optimasi SEO & Sosial Media
                </h3>
                <div className="space-y-1.5">
                  <Label className="text-xs">Judul Website (SEO Title)</Label>
                  <Input
                    value={siteTitle}
                    onChange={(e) => setSiteTitle(e.target.value)}
                    className="text-xs mt-1.5"
                    placeholder="Website Pernikahan ..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Deskripsi Website (SEO Description)</Label>
                  <Textarea
                    value={siteDesc}
                    onChange={(e) => setSiteDesc(e.target.value)}
                    className="text-xs mt-1.5"
                    rows={3}
                    placeholder="Website ini merupakan..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Kata Kunci (SEO Keywords)</Label>
                  <Input
                    value={siteKeywords}
                    onChange={(e) => setSiteKeywords(e.target.value)}
                    className="text-xs mt-1.5"
                    placeholder="Pernikahan adbi dan rara, Nikah online, Nikah bibi rarw"
                  />
                </div>
              </div>

              <Button
                onClick={handleSaveGeneralSettings}
                className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full w-full sm:w-auto text-xs mt-2"
              >
                Simpan Perubahan
              </Button>
            </div>
          </div>
        )}

        {/* -------------------- 3. MEMPELAI PRIA -------------------- */}
        {tab === "Mempelai Pria" && (
          <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl">
            <h2 className="font-display text-lg font-bold mb-4 text-foreground flex items-center gap-2">
              <Users className="h-5 w-5 text-gold" /> Pengaturan Informasi Mempelai Pria
            </h2>
            <div className="space-y-4">
              {/* Foto Mempelai Pria */}
              <PhotoUploadCard
                label="Foto Profil Mempelai Pria"
                photoUrl={weddingData.groom.photoUrl}
                onPhotoChange={handleGroomPhotoChange}
                onPhotoRemove={handleGroomPhotoRemove}
              />

              {/* Sembunyikan Foto Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/30">
                <div>
                  <Label className="text-xs font-semibold">Sembunyikan Foto Mempelai</Label>
                  <p className="text-[10px] text-muted-foreground">Foto pria tidak akan ditampilkan di halaman depan</p>
                </div>
                <Switch checked={groomHidePhoto} onCheckedChange={setGroomHidePhoto} />
              </div>

              {/* Form Input */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Nama Lengkap Mempelai Pria</Label>
                  <Input value={groomFull} onChange={(e) => setGroomFull(e.target.value)} className="text-xs mt-1" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Nama Panggilan</Label>
                  <Input value={groomNick} onChange={(e) => setGroomNick(e.target.value)} className="text-xs mt-1" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Nama Lengkap Ayah Pria</Label>
                  <Input value={groomFather} onChange={(e) => setGroomFather(e.target.value)} className="text-xs mt-1" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Nama Lengkap Ibu Pria</Label>
                  <Input value={groomMother} onChange={(e) => setGroomMother(e.target.value)} className="text-xs mt-1" />
                </div>
              </div>

              <Button
                onClick={handleSaveGroom}
                className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full w-full sm:w-auto text-xs mt-2"
              >
                Ubah Informasi Mempelai
              </Button>
            </div>
          </div>
        )}

        {/* -------------------- 4. MEMPELAI WANITA -------------------- */}
        {tab === "Mempelai Wanita" && (
          <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl">
            <h2 className="font-display text-lg font-bold mb-4 text-foreground flex items-center gap-2">
              <Users className="h-5 w-5 text-gold" /> Pengaturan Informasi Mempelai Wanita
            </h2>
            <div className="space-y-4">
              {/* Foto Mempelai Wanita */}
              <PhotoUploadCard
                label="Foto Profil Mempelai Wanita"
                photoUrl={weddingData.bride.photoUrl}
                onPhotoChange={handleBridePhotoChange}
                onPhotoRemove={handleBridePhotoRemove}
              />

              {/* Jadikan Didepan Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/30">
                <div>
                  <Label className="text-xs font-semibold">Jadikan Didepan (Wanita Dahulu)</Label>
                  <p className="text-[10px] text-muted-foreground">Profil wanita akan dirender sebelum profil pria</p>
                </div>
                <Switch checked={brideFront} onCheckedChange={setBrideFront} />
              </div>

              {/* Form Input */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Nama Lengkap Mempelai Wanita</Label>
                  <Input value={brideFull} onChange={(e) => setBrideFull(e.target.value)} className="text-xs mt-1" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Nama Panggilan</Label>
                  <Input value={brideNick} onChange={(e) => setBrideNick(e.target.value)} className="text-xs mt-1" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Nama Lengkap Ayah Wanita</Label>
                  <Input value={brideFather} onChange={(e) => setBrideFather(e.target.value)} className="text-xs mt-1" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Nama Lengkap Ibu Wanita</Label>
                  <Input value={brideMother} onChange={(e) => setBrideMother(e.target.value)} className="text-xs mt-1" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Tentang Mempelai Wanita</Label>
                <Textarea
                  value={brideBio}
                  onChange={(e) => setBrideBio(e.target.value)}
                  className="text-xs mt-1"
                  rows={2}
                  placeholder="Keterangan singkat..."
                />
              </div>

              <Button
                onClick={handleSaveBride}
                className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full w-full sm:w-auto text-xs mt-2"
              >
                Ubah Informasi Mempelai
              </Button>
            </div>
          </div>
        )}

        {/* -------------------- 5. PILIH TEMA -------------------- */}
        {tab === "Pilih Tema" && (
          <div className="space-y-6 max-w-5xl">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                <Palette className="h-5 w-5 text-gold" /> Pilihan Tema Undangan Pernikahan
              </h2>
              <p className="text-muted-foreground text-xs mt-1">
                Kalian bisa mengatur tema visual undangan kalian kapan saja tanpa batasan.
              </p>
            </div>

            <div className="border-b border-border mb-4 flex gap-4 text-xs font-semibold">
              <span className="border-b-2 border-gold pb-2 text-gold cursor-pointer">Semua Tema</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {templatesList.map((tmpl) => {
                const isActive = selectedTemplate === tmpl.id;
                const isPremium = tmpl.type === "Premium";
                const isLocked = isPremium && activePkg === "Sakinah";
                return (
                  <div
                    key={tmpl.id}
                    className={`rounded-2xl border bg-card p-4 relative overflow-hidden transition hover:shadow-md flex flex-col justify-between h-48
                      ${isActive ? "border-gold ring-1 ring-gold" : "border-border"}`}
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <div className="text-3xl">{tmpl.icon}</div>
                        <div className="flex gap-1.5">
                          {tmpl.popular && (
                            <Badge className="bg-rose-500 hover:bg-rose-500 text-white text-[9px]">Populer</Badge>
                          )}
                          <Badge variant={isPremium ? "default" : "outline"} className="text-[9px] uppercase tracking-wider">
                            {isPremium ? "Premium" : "Basic"}
                          </Badge>
                        </div>
                      </div>
                      <div className="mt-4">
                        <div className="font-display font-bold text-sm text-foreground">{tmpl.name}</div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">Template {tmpl.type} SakinahWeb</div>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-4 pt-2 border-t border-border/40">
                      <Button
                        size="sm"
                        disabled={isLocked}
                        variant={isActive ? "default" : "outline"}
                        onClick={() => handleSelectTemplate(tmpl.id, isPremium)}
                        className={`text-xs rounded-full flex-1 h-8 ${isActive ? "bg-gold hover:bg-gold/90 text-primary-foreground border-none" : ""}`}
                      >
                        {isActive ? "✓ Tema Aktif" : isLocked ? "🔒 Terkunci" : "Coba Tema"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* -------------------- 6. INFORMASI ACARA -------------------- */}
        {tab === "Informasi Acara" && (
          <div className="rounded-2xl border border-border bg-card p-6 max-w-3xl space-y-6">
            <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              <Calendar className="h-5 w-5 text-gold" /> Pengaturan Informasi Acara Pernikahan
            </h2>

            {/* Setingan Umum */}
            <div className="space-y-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Setingan Umum</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Agama</Label>
                  <Input value={religion} onChange={(e) => setReligion(e.target.value)} className="text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Zona Waktu</Label>
                  <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} className="text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Tipe Peta Lokasi</Label>
                  <select
                    value={mapType}
                    onChange={(e) => setMapType(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-md border border-input bg-background"
                  >
                    <option value="Static Map">Static Map</option>
                    <option value="Interactive Google Maps">Interactive Google Maps</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Akad Nikah */}
            <div className="border-t border-border/60 pt-4 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Acara 1: Akad Nikah</h3>
                <div className="flex items-center gap-2">
                  <Label className="text-[10px]">Tampilkan Acara</Label>
                  <Switch checked={akadShow} onCheckedChange={setAkadShow} />
                </div>
              </div>

              {akadShow && (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Tanggal Akad</Label>
                      <Input
                        value={akadDate}
                        onChange={(e) => setAkadDate(e.target.value)}
                        placeholder="Sabtu, 30 Mei 2026"
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Waktu Akad</Label>
                      <Input value={akadTime} onChange={(e) => setAkadTime(e.target.value)} className="text-xs" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Tanggal Utama (Countdown)</Label>
                      <select
                        value={String(akadMain)}
                        onChange={(e) => {
                          setAkadMain(e.target.value === "true");
                          if (e.target.value === "true") setResepsiMain(false);
                        }}
                        className="w-full text-xs px-3 py-2 rounded-md border border-input bg-background"
                      >
                        <option value="true">Ya</option>
                        <option value="false">Tidak</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Tempat Akad & Alamat</Label>
                    <Input value={akadVenue} onChange={(e) => setAkadVenue(e.target.value)} className="text-xs" />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Tautan Google Maps Akad (URL Link / Embed Iframe)</Label>
                    <Input 
                      value={akadMaps} 
                      onChange={(e) => setAkadMaps(e.target.value)} 
                      placeholder="Contoh: https://maps.app.goo.gl/... atau tag <iframe>" 
                      className="text-xs font-mono"
                    />
                  </div>
                  
                  <div className="text-[10px] text-muted-foreground bg-cream/40 px-3 py-2 rounded-lg border border-gold/10 flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gold" />
                    <span>Google Maps: {akadMaps ? <b className="text-emerald-600">Teratur ({akadMaps.substring(0, 30)}...)</b> : <b>Peta belum diatur</b>}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Resepsi Pernikahan */}
            <div className="border-t border-border/60 pt-4 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Acara 2: Resepsi Pernikahan</h3>
                <div className="flex items-center gap-2">
                  <Label className="text-[10px]">Tampilkan Acara</Label>
                  <Switch checked={resepsiShow} onCheckedChange={setResepsiShow} />
                </div>
              </div>

              {resepsiShow && (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Tanggal Resepsi</Label>
                      <Input
                        value={resepsiDate}
                        onChange={(e) => setResepsiDate(e.target.value)}
                        placeholder="Minggu, 31 Mei 2026"
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Waktu Resepsi</Label>
                      <Input value={resepsiTime} onChange={(e) => setResepsiTime(e.target.value)} className="text-xs" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Tanggal Utama (Countdown)</Label>
                      <select
                        value={String(resepsiMain)}
                        onChange={(e) => {
                          setResepsiMain(e.target.value === "true");
                          if (e.target.value === "true") setAkadMain(false);
                        }}
                        className="w-full text-xs px-3 py-2 rounded-md border border-input bg-background"
                      >
                        <option value="true">Ya</option>
                        <option value="false">Tidak</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Tempat Resepsi & Alamat</Label>
                    <Input value={resepsiVenue} onChange={(e) => setResepsiVenue(e.target.value)} className="text-xs" />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Tautan Google Maps Resepsi (URL Link / Embed Iframe)</Label>
                    <Input 
                      value={resepsiMaps} 
                      onChange={(e) => setResepsiMaps(e.target.value)} 
                      placeholder="Contoh: https://maps.app.goo.gl/... atau tag <iframe>" 
                      className="text-xs font-mono"
                    />
                  </div>

                  <div className="text-[10px] text-muted-foreground bg-cream/40 px-3 py-2 rounded-lg border border-gold/10 flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gold" />
                    <span>Google Maps: {resepsiMaps ? <b className="text-emerald-600">Teratur ({resepsiMaps.substring(0, 30)}...)</b> : <b>Peta belum diatur</b>}</span>
                  </div>
                </div>
              )}
            </div>

            <Button
              onClick={handleSaveEvents}
              className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full w-full sm:w-auto text-xs mt-2"
            >
              Ubah Informasi Acara
            </Button>
          </div>
        )}

        {/* -------------------- 7. INFORMASI UNDANGAN -------------------- */}
        {tab === "Informasi Undangan" && (
          <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl space-y-4">
            <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              <Mail className="h-5 w-5 text-gold" /> Pengaturan Informasi Tambahan Undangan
            </h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Turut Mengundang</Label>
                <Textarea
                  value={turutMengundang}
                  onChange={(e) => setTurutMengundang(e.target.value)}
                  className="text-xs"
                  rows={4}
                  placeholder="Keluarga Besar, Teman Sejawat, dll."
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Catatan Undangan (Invitation Note)</Label>
                <Textarea
                  value={invitationNote}
                  onChange={(e) => setInvitationNote(e.target.value)}
                  className="text-xs"
                  rows={2}
                  placeholder="Tanpa mengurangi rasa hormat..."
                />
              </div>

              <Button
                onClick={handleSaveInvitation}
                className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full w-full sm:w-auto text-xs"
              >
                Ubah Informasi Undangan
              </Button>
            </div>
          </div>
        )}

        {/* -------------------- 8. CERITA CINTA (LOCKED MIN MAWADDAH) -------------------- */}
        {tab === "Cerita Cinta" && (
          <div className="space-y-4">
            {isFeatureLocked("Cerita Cinta") ? (
              renderLockedState("Cerita Cinta")
            ) : (
              <InvitationExtrasEditor mode="story" email={localStorage.getItem("sakinah_user_email") || ""} couple={coupleGreeting} date={formattedEventDate} />
            )}
          </div>
        )}

        {/* -------------------- 9. RSVP UNDANGAN / BUKU TAMU -------------------- */}
        {tab === "RSVP Undangan" && (
          <div className="space-y-6">
            {!canUseFeature(activePkg as PackageTier, "qr_rsvp") ? (
              <div className="space-y-4">
                {renderLockedState("RSVP Undangan")}
                <div className="max-w-lg mx-auto rounded-xl border border-border/80 bg-card p-4 text-center space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Ingin mengirim undangan dan membuat tautan personal unik tanpa QR RSVP?
                  </p>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="text-xs font-medium cursor-pointer"
                  >
                    <Link to="/dashboard" search={{ tab: "Kirim Undangan" }}>
                      Buka Kirim Undangan Digital (Gratis)
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="max-w-2xl rounded-2xl border border-border bg-card p-5">
                  <h2 className="font-display text-base font-semibold">RSVP dengan QR · Pro / Warahmah</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    QR tamu dan check-in petugas tersedia sesuai paket. Data pratinjau saat ini tersimpan di browser ini saja.
                  </p>
                </div>
                <GuestTable
                  weddingSubdomain={weddingData.subdomain}
                  coupleNames={coupleGreeting || "Calon Pengantin"}
                />
              </>
            )}
          </div>
        )}

        {/* QR check-in is a PRO (Mawaddah+) feature. */}
        {tab === "Petugas Check-in" && (
          <div className="space-y-6">
            {!canUseFeature(activePkg as PackageTier, "qr_rsvp") ? renderLockedState("Petugas Check-in") : (
              <QRCodeScanner
                weddingSubdomain={weddingData.subdomain}
                coupleNames={coupleGreeting || "Calon Pengantin"}
              />
            )}
          </div>
        )}

        {/* -------------------- 9C. MANAJEMEN KEHADIRAN & STATISTIK -------------------- */}
        {tab === "Manajemen Kehadiran" && (
          <div className="space-y-6">
            {!canUseFeature(activePkg as PackageTier, "qr_rsvp") ? (
              renderLockedState("Manajemen Kehadiran")
            ) : (
              <AttendanceDashboard
                weddingSubdomain={weddingData.subdomain}
                coupleNames={coupleGreeting || "Calon Pengantin"}
              />
            )}
          </div>
        )}

        {/* -------------------- 9D. PETUGAS ACARA (STAFF) -------------------- */}
        {tab === "Petugas Acara" && (
          <div className="space-y-6">
            {!canUseFeature(activePkg as PackageTier, "qr_rsvp") ? (
              renderLockedState("Petugas Acara")
            ) : (
              <StaffManagement weddingSubdomain={weddingData.subdomain} />
            )}
          </div>
        )}

        {/* -------------------- 10. ACARA TAMBAHAN (LOCKED MIN MAWADDAH) -------------------- */}
        {tab === "Acara Tambahan" && (
          <div className="space-y-4">
            {isFeatureLocked("Acara Tambahan") ? (
              renderLockedState("Acara Tambahan")
            ) : (
              <div className="rounded-2xl border border-border bg-card p-8 max-w-xl text-center mx-auto my-6 space-y-4">
                <div className="text-3xl text-gold">🎉</div>
                <h3 className="font-display font-semibold text-lg">Acara Tambahan (Keluarga)</h3>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-sm mx-auto">
                  Belum ada acara tambahan seperti Unduh Mantu, Siraman, atau Pengajian yang dikonfigurasi.
                </p>
                <Button className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full text-xs font-semibold px-6">
                  Tambah Acara Baru
                </Button>
              </div>
            )}
          </div>
        )}

        {/* -------------------- 11. BAHASA CUSTOM (LOCKED MIN MAWADDAH) -------------------- */}
        {tab === "Bahasa Custom" && (
          <div className="space-y-4">
            {isFeatureLocked("Bahasa Custom") ? (
              renderLockedState("Bahasa Custom")
            ) : (
              <div className="rounded-2xl border border-border bg-card p-6 max-w-4xl space-y-6">
                <div>
                  <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-gold" /> Kustomisasi Bahasa & Istilah Undangan
                  </h2>
                  <p className="text-muted-foreground text-[10px] mt-1">
                    Ubah 35 istilah teks utama undangan Anda agar sesuai dengan selera kultural lokal Anda.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 h-[400px] overflow-y-auto pr-2 border border-border p-4 rounded-xl bg-muted/20">
                  {[
                    { key: "coverText", label: "Teks Pengumuman Cover", def: "Akan segera melangsungkan pernikahan" },
                    { key: "coverButton", label: "Tombol Buka Cover", def: "Buka Undangan" },
                    { key: "openingTitle", label: "Salam Pembuka", def: "Assalamu'alaikum" },
                    { key: "openingText", label: "Teks Pengantar Nikah", def: "Dengan Rahmat Allah yang Maha Kuasa..." },
                    { key: "akadLabel", label: "Label Akad Nikah", def: "Akad Nikah" },
                    { key: "resepsiLabel", label: "Label Resepsi Pernikahan", def: "Resepsi Pernikahan" },
                    { key: "turutLabel", label: "Label Turut Mengundang", def: "Turut Mengundang" },
                    { key: "noteLabel", label: "Label Catatan Undangan", def: "Catatan" },
                    { key: "mapLabel", label: "Label Peta Lokasi", def: "Peta Lokasi" },
                    { key: "storyLabel", label: "Label Cerita Cinta", def: "Cerita Cinta" },
                    { key: "galleryLabel", label: "Label Galeri Foto", def: "Galeri Foto" },
                  ].map((field) => (
                    <div key={field.key} className="space-y-1.5">
                      <Label className="text-xs font-semibold">{field.label}</Label>
                      <Input
                        value={customLanguage[field.key] || ""}
                        placeholder={field.def}
                        onChange={(e) => setCustomLanguage({ ...customLanguage, [field.key]: e.target.value })}
                        className="text-xs"
                      />
                    </div>
                  ))}
                </div>

                <Button
                  onClick={handleSaveLanguage}
                  className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full w-full sm:w-auto text-xs"
                >
                  Ubah Bahasa Undangan
                </Button>
              </div>
            )}
          </div>
        )}

        {/* WhatsApp Share Link and personal guest links are available on the free tier. */}
        {tab === "Kirim Undangan" && (
          <div className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl space-y-4">
                <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                  <Share2 className="h-5 w-5 text-gold" /> Kirim Undangan Digital (WhatsApp Share Link) — Gratis
                </h2>
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Tulis Nama Teman / Tamu</Label>
                      <Input
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className="text-xs"
                        placeholder="Contoh: Budi Santoso"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Tulis Alamat / Tempat</Label>
                      <Input
                        value={guestAddress}
                        onChange={(e) => setGuestAddress(e.target.value)}
                        className="text-xs"
                        placeholder="Contoh: Jakarta"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/30 p-4">
                    <Label className="text-[10px] text-muted-foreground uppercase tracking-wider block">
                      Tautan Khusus Tamu (Share URL Preview)
                    </Label>
                    <div className="font-mono text-xs text-gold font-bold mt-1 bg-background px-3 py-2 rounded border border-border select-all select-none truncate">
                      https://{getBaseDomain()}/{weddingData.subdomain || "nama-kalian"}/kepada/{encodeURIComponent(guestName.trim() || "NamaTamu")}-{encodeURIComponent(guestAddress.trim() || "Tempat")} (belum tersedia)
                    </div>
                  </div>

                  <p className="text-xs text-amber-700">Pratinjau format saja. Tautan khusus per tamu belum tersedia; bagikan tautan umum dari kartu publikasi di atas.</p>
                  <div className="flex gap-2">
                    <Button disabled title="Tautan khusus per tamu belum tersedia" className="bg-emerald-600 text-white rounded-full text-xs font-semibold">Kirim via WhatsApp</Button>
                    <Button disabled title="Tautan khusus per tamu belum tersedia" variant="outline" className="rounded-full text-xs font-semibold"><Copy className="h-4 w-4 mr-1.5" /> Salin Tautan</Button>
                  </div>
                </div>
              </div>
              <GuestLinkImport weddingSubdomain={weddingData.subdomain} />
          </div>
        )}

        {/* -------------------- 13. FOTO GALERI -------------------- */}
        {tab === "Foto Galeri" && (
          <div className="space-y-6">
            <AlbumManager
              weddingSubdomain={weddingData.subdomain}
              onOpenUpgrade={() => {
                setTargetUpgradeTier("Mawaddah");
                setUpgradeModalOpen(true);
              }}
            />
          </div>
        )}

        {/* -------------------- 14. BACKGROUND MUSIC -------------------- */}
        {tab === "Background Music" && (
          <MusicSelector weddingSubdomain={weddingData.subdomain} tier={activePkg as PackageTier} onOpenUpgrade={() => {
            setTargetUpgradeTier("Mawaddah");
            setUpgradeModalOpen(true);
          }} />
        )}

        {/* -------------------- 15. SLIDE IMAGE (LOCKED MIN MAWADDAH) -------------------- */}
        {tab === "Slide Image" && (
          <div className="space-y-4">
            {activePkg === "Sakinah" ? (
              renderLockedState("Slide Image")
            ) : (
              <InvitationExtrasEditor mode="slides" email={localStorage.getItem("sakinah_user_email") || ""} couple={coupleGreeting} date={formattedEventDate} />
            )}
          </div>
        )}

        {/* -------------------- 16. VIDEO GALERI (LOCKED MIN MAWADDAH/WARAHMAH) -------------------- */}
        {tab === "Video Galeri" && (
          <div className="space-y-4">
            {activePkg !== "Warahmah" ? (
              <div className="rounded-2xl border border-gold/30 bg-card p-8 max-w-lg mx-auto text-center text-sm">Galeri video memerlukan paket Warahmah. Paket saat ini: {activePkg}.</div>
            ) : (
              <InvitationExtrasEditor mode="videos" email={localStorage.getItem("sakinah_user_email") || ""} couple={coupleGreeting} date={formattedEventDate} />
            )}
          </div>
        )}

        {/* -------------------- 17. KADO NIKAH (GRATIS) -------------------- */}
        {tab === "Kado Nikah" && (
          <div className="space-y-4">
            <InvitationExtrasEditor mode="gift" email={localStorage.getItem("sakinah_user_email") || ""} couple={coupleGreeting} date={formattedEventDate} />
          </div>
        )}

        {/* -------------------- 18. DOA DAN HARAPAN (GRATIS) -------------------- */}
        {tab === "Doa dan Harapan" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-8 max-w-xl text-center mx-auto my-6 space-y-4">
              <div className="text-3xl text-gold">💬</div>
              <h3 className="font-display font-semibold text-lg">Doa Restu Tamu</h3>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-sm mx-auto">
                Belum ada doa dan harapan dari tamu undangan yang masuk saat ini.
              </p>
            </div>
          </div>
        )}

        {/* -------------------- 19. WEDDING WALL (LOCKED PREMIUM) -------------------- */}
        {tab === "Wedding Wall" && (
          <div className="space-y-4">
            {isFeatureLocked("Wedding Wall") ? (
              renderLockedState("Wedding Wall")
            ) : (
              <div className="rounded-2xl border border-border bg-card p-6 max-w-3xl space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                      <Tv className="h-5 w-5 text-gold" /> Panel Wedding Wall (LED & Proyektor)
                    </h2>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Tampilkan doa restu dan ucapan selamat secara live di layar resepsi pernikahan Anda.
                    </p>
                  </div>
                  <Button 
                    onClick={() => {
                      toast.success("Membuka Wedding Wall Mode Display Proyektor...");
                      window.open("/preview?tab=Ucapan", "_blank");
                    }}
                    className="bg-gold hover:bg-gold/90 text-primary-foreground text-xs rounded-full font-semibold px-4 h-8 shrink-0 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Buka Layar Penuh (Display Mode)
                  </Button>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  {/* Konfigurasi */}
                  <div className="md:col-span-1 space-y-4 text-xs">
                    <h3 className="font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">Desain Layar</h3>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-[10px]">Warna Tema Background</Label>
                        <select className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-input bg-background mt-1 text-foreground">
                          <option>Gold Luxury (Bawaan)</option>
                          <option>Romantic Blossom Pink</option>
                          <option>Elegant Emerald Green</option>
                          <option>Minimalist Dark Gold</option>
                        </select>
                      </div>
                      <div>
                        <Label className="text-[10px]">Gaya Huruf (Font Family)</Label>
                        <select className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-input bg-background mt-1 text-foreground">
                          <option>Playfair Display</option>
                          <option>Outfit (Sans-Serif)</option>
                          <option>Montserrat</option>
                          <option>Cinzel Decorative</option>
                        </select>
                      </div>
                      <div>
                        <Label className="text-[10px]">Kecepatan Gulir Doa</Label>
                        <select className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-input bg-background mt-1 text-foreground">
                          <option>Lambat (Membaca Santai)</option>
                          <option>Sedang (Bawaan)</option>
                          <option>Cepat (Banyak Ucapan)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Live Feed Simulator */}
                  <div className="md:col-span-2 space-y-4">
                    <h3 className="font-semibold text-muted-foreground uppercase tracking-wider text-[10px] text-xs">Simulasi Live Feed</h3>
                    <div className="rounded-xl border border-gold/20 bg-gradient-to-b from-stone-950 via-amber-950/20 to-stone-950 p-4 min-h-[160px] flex flex-col justify-between text-xs relative overflow-hidden shadow-inner text-white">
                      <div className="absolute top-2 right-2 flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                        <span className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider">LIVE FEED ACTIVE</span>
                      </div>
                      
                      <div className="space-y-2 mt-4 max-h-24 overflow-y-auto pr-1">
                        <div className="bg-stone-900/60 border border-gold/15 p-2 rounded-lg text-[10px]">
                          <div className="font-semibold text-gold">Ahmad & Fani - Meja 4</div>
                          <p className="text-stone-300">"Selamat menempuh hidup baru bibi & rarw! acaranya seru sekali."</p>
                        </div>
                        <div className="bg-stone-900/60 border border-gold/15 p-2 rounded-lg text-[10px]">
                          <div className="font-semibold text-gold">Dwi Lestari - VIP Utama</div>
                          <p className="text-stone-300">"Sakinah Mawaddah Warahmah selalu kawan lamaku!"</p>
                        </div>
                      </div>

                      <div className="text-[9px] text-muted-foreground text-center border-t border-white/5 pt-2 mt-2">
                        Doa tamu dari **Meja Ucapan** atau **RSVP Undangan** akan ter-render live di sini.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* -------------------- 20. UCAPAN MEJA (LOCKED PREMIUM) -------------------- */}
        {tab === "Ucapan Meja" && (
          <div className="space-y-4">
            {isFeatureLocked("Ucapan Meja") ? (
              renderLockedState("Ucapan Meja")
            ) : (
              <div className="rounded-2xl border border-border bg-card p-6 max-w-3xl space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
                      <MessageCircle className="h-5 w-5 text-gold" /> Fitur Meja Ucapan Tamu (Table Greetings)
                    </h2>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Buat QR Code unik untuk masing-masing meja agar tamu dapat mengirim ucapan berkategori meja.
                    </p>
                  </div>
                  <Button 
                    onClick={() => {
                      toast.success("Berhasil menambahkan meja baru! QR Code siap diunduh.");
                    }}
                    className="bg-gold hover:bg-gold/90 text-primary-foreground text-xs rounded-full font-semibold px-4 h-8 shrink-0 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Meja Baru
                  </Button>
                </div>

                <div className="grid md:grid-cols-5 gap-6">
                  {/* Table List */}
                  <div className="md:col-span-3 space-y-3">
                    <h3 className="font-semibold text-muted-foreground uppercase tracking-wider text-[10px] text-xs">Daftar QR Meja Tamu</h3>
                    <div className="border border-border rounded-xl overflow-hidden text-xs">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-muted border-b border-border font-semibold">
                            <th className="p-2.5">Nama Meja</th>
                            <th className="p-2.5">Doa Masuk</th>
                            <th className="p-2.5 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-border/40 hover:bg-muted/10">
                            <td className="p-2.5 font-semibold">Meja VIP Utama</td>
                            <td className="p-2.5">14 Doa</td>
                            <td className="p-2.5 text-right flex gap-1.5 justify-end">
                              <Button size="sm" variant="outline" className="h-7 text-[9px] rounded-full cursor-pointer" onClick={() => toast.success("QR Code Meja VIP Utama berhasil diunduh!")}>Download QR</Button>
                            </td>
                          </tr>
                          <tr className="border-b border-border/40 hover:bg-muted/10">
                            <td className="p-2.5 font-semibold">Meja Keluarga Pria</td>
                            <td className="p-2.5">8 Doa</td>
                            <td className="p-2.5 text-right flex gap-1.5 justify-end">
                              <Button size="sm" variant="outline" className="h-7 text-[9px] rounded-full cursor-pointer" onClick={() => toast.success("QR Code Meja Keluarga Pria berhasil diunduh!")}>Download QR</Button>
                            </td>
                          </tr>
                          <tr className="border-b border-border/40 hover:bg-muted/10">
                            <td className="p-2.5 font-semibold">Meja Sahabat Kuliah</td>
                            <td className="p-2.5">23 Doa</td>
                            <td className="p-2.5 text-right flex gap-1.5 justify-end">
                              <Button size="sm" variant="outline" className="h-7 text-[9px] rounded-full cursor-pointer" onClick={() => toast.success("QR Code Meja Sahabat Kuliah berhasil diunduh!")}>Download QR</Button>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* QR Card Preview */}
                  <div className="md:col-span-2 space-y-3">
                    <h3 className="font-semibold text-muted-foreground uppercase tracking-wider text-[10px] text-xs">Desain Kartu Meja (Preview)</h3>
                    <div className="rounded-xl border border-gold/30 bg-gradient-to-b from-cream/20 to-gold-soft/10 p-4 text-center text-xs space-y-3 shadow-sm relative overflow-hidden">
                      <div className="text-[9px] uppercase tracking-widest text-gold font-bold">MEJA TAMU ANDA</div>
                      <div className="font-display font-black text-sm text-foreground">MEJA SAHABAT KULIAH</div>
                      
                      {/* Simulated QR Code box */}
                      <div className="h-28 w-28 rounded-lg bg-white border border-border mx-auto flex flex-col items-center justify-center p-2 relative">
                        <div className="text-3xl text-stone-800">📱</div>
                        <div className="text-[7px] text-muted-foreground font-semibold mt-1">SCAN QR UNTUK DOA</div>
                      </div>

                      <p className="text-[9px] text-muted-foreground px-2">
                        Letakkan cetakan kartu ini di meja tamu. Tamu cukup scan dan ucapan langsung tampil di Wedding Wall proyektor!
                      </p>
                      <Button size="sm" className="w-full bg-gold hover:bg-gold/90 text-primary-foreground text-xs rounded-full h-8 font-semibold cursor-pointer" onClick={() => toast.success("Mencetak kartu meja Sahabat Kuliah...")}>
                        Cetak Kartu Meja (PDF)
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* -------------------- 21. VIDEO UNDANGAN (LOCKED WARAHMAH) -------------------- */}
        {tab === "Video Undangan" && (
          <div className="space-y-4">
            {isFeatureLocked("Video Undangan") ? (
              renderLockedState("Video Undangan")
            ) : (
              <InvitationExtrasEditor mode="invitationVideo" email={localStorage.getItem("sakinah_user_email") || ""} couple={coupleGreeting} date={formattedEventDate} />
            )}
          </div>
        )}

        {/* -------------------- 22. TABS PELENGKAP LAINNYA -------------------- */}
        {tab === "Pemberitahuan" && (
          <div className="rounded-2xl border border-border bg-card p-8 max-w-xl text-center mx-auto my-6 space-y-4 text-xs">
            <Bell className="h-10 w-10 text-gold mx-auto animate-bounce" />
            <h3 className="font-display font-semibold text-base">Kotak Pemberitahuan</h3>
            <p className="text-muted-foreground">Saat ini Anda tidak memiliki pemberitahuan baru.</p>
          </div>
        )}

        {tab === "Pengaturan Akun" && (
          <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl space-y-4">
            <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              <User className="h-5 w-5 text-gold" /> Informasi & Detail Akun Anda
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Nama Lengkap Anda</Label>
                <Input value={weddingData.groom.fullName} readOnly className="text-xs bg-muted/30" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Alamat Email Terdaftar</Label>
                <Input value={`${weddingData.groom.nickname}@mail.com`} readOnly className="text-xs bg-muted/30" />
              </div>
            </div>
            <Button className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full text-xs font-semibold px-6">
              Ubah Email Akun
            </Button>
          </div>
        )}

        {tab === "Photo Profile" && (
          <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl text-center space-y-4">
            <h2 className="font-display text-lg font-bold text-foreground">Foto Profil Akun</h2>
            <div className="h-24 w-24 rounded-full bg-gold-soft mx-auto flex items-center justify-center font-display text-xl font-bold text-gold">
              {weddingData.groom.nickname.charAt(0).toUpperCase()}
            </div>
            <Button variant="outline" size="sm" className="rounded-full text-xs">
              Ubah Foto Akun
            </Button>
          </div>
        )}

        {tab === "Kata Sandi" && (
          <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl space-y-4">
            <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              <Key className="h-5 w-5 text-gold" /> Perbarui Kata Sandi Anda
            </h2>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Kata Sandi Lama</Label>
                <Input type="password" placeholder="••••••••" className="text-xs" />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Kata Sandi Baru</Label>
                  <Input type="password" placeholder="••••••••" className="text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Konfirmasi Sandi Baru</Label>
                  <Input type="password" placeholder="••••••••" className="text-xs" />
                </div>
              </div>
            </div>
            <Button className="bg-gold hover:bg-gold/90 text-primary-foreground rounded-full text-xs font-semibold px-6 mt-2">
              Perbarui Kata Sandi
            </Button>
          </div>
        )}

        {tab === "Histori Transaksi" && (
          <div className="rounded-2xl border border-border bg-card p-6 max-w-4xl space-y-4">
            <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-gold" /> Riwayat Pembayaran & Transaksi
            </h2>
            <p className="text-sm text-muted-foreground">Belum ada transaksi terverifikasi. Pembayaran belum tersedia; pratinjau paket dan pesanan lokal bukan bukti pembayaran.</p>
          </div>
        )}
        {/* PACKAGE UPGRADE MODAL */}
        <PackageUpgradeModal
          isOpen={upgradeModalOpen}
          onClose={() => setUpgradeModalOpen(false)}
          targetTierDefault={targetUpgradeTier}
          onSuccess={() => {
            void getPaymentAccount().then((account) => {
              const invitation = account.invitations.find((item) => item.slug === getStoredWeddingData().subdomain);
              setActivePkg(invitation ? activePackage(account.entitlements, invitation.id) : 'Sakinah');
            }).catch(() => setActivePkg('Sakinah'));
          }}
        />
      </main>
    </div>
  );
}
