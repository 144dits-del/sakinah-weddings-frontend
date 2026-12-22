import React, { useState, useEffect, useRef } from "react";
import {
  FolderPlus,
  Image as ImageIcon,
  Trash2,
  Edit2,
  ChevronLeft,
  ChevronRight,
  Upload,
  Check,
  Crown,
  Eye,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  WeddingAlbum,
  AlbumPhoto,
  getWeddingAlbums,
  saveWeddingAlbums,
  getTotalPhotoCount,
  validateAlbumUpload,
} from "../services/albumService";
import { compressImage } from "../services/mediaStorage";
import { getEffectivePackage } from "@/features/packages/packagePermissions";

interface AlbumManagerProps {
  weddingSubdomain: string;
  onOpenUpgrade?: () => void;
}

export const AlbumManager: React.FC<AlbumManagerProps> = ({
  weddingSubdomain,
  onOpenUpgrade,
}) => {
  const [albums, setAlbums] = useState<WeddingAlbum[]>([]);
  const [activeAlbumId, setActiveAlbumId] = useState<string>("alb_prewedding");
  const [isCreatingAlbum, setIsCreatingAlbum] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState("");
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null);
  const [editingAlbumName, setEditingAlbumName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [previewPhoto, setPreviewPhoto] = useState<AlbumPhoto | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [effectivePkg, setEffectivePkg] = useState(getEffectivePackage);
  useEffect(() => {
    const update = () => setEffectivePkg(getEffectivePackage());
    window.addEventListener("sakinah_package_changed", update);
    return () => window.removeEventListener("sakinah_package_changed", update);
  }, []);
  const maxPhotos = effectivePkg === "Sakinah" ? 10 : Infinity;

  useEffect(() => {
    const loaded = getWeddingAlbums(weddingSubdomain);
    setAlbums(loaded);
    if (loaded.length > 0 && !loaded.some((a) => a.id === activeAlbumId)) {
      setActiveAlbumId(loaded[0].id);
    }
  }, [weddingSubdomain]);

  const totalPhotos = getTotalPhotoCount(albums);
  const isLimitReached = totalPhotos >= maxPhotos;
  const activeAlbum = albums.find((a) => a.id === activeAlbumId) || albums[0];

  const handleCreateAlbum = () => {
    if (!newAlbumName.trim()) {
      toast.error("Nama album tidak boleh kosong.");
      return;
    }
    const newAlbum: WeddingAlbum = {
      id: `alb_${Date.now()}`,
      name: newAlbumName.trim(),
      photos: [],
    };
    const updated = [...albums, newAlbum];
    if (!saveWeddingAlbums(weddingSubdomain, updated)) {
      toast.error("Album tidak tersimpan. Penyimpanan browser mungkin penuh.");
      return;
    }
    setAlbums(updated);
    setActiveAlbumId(newAlbum.id);
    setNewAlbumName("");
    setIsCreatingAlbum(false);
    toast.success(`Album "${newAlbum.name}" berhasil dibuat.`);
  };

  const handleRenameAlbum = (albumId: string) => {
    if (!editingAlbumName.trim()) return;
    const updated = albums.map((a) =>
      a.id === albumId ? { ...a, name: editingAlbumName.trim() } : a
    );
    if (!saveWeddingAlbums(weddingSubdomain, updated)) {
      toast.error("Perubahan tidak tersimpan. Penyimpanan browser mungkin penuh.");
      return;
    }
    setAlbums(updated);
    setEditingAlbumId(null);
    setEditingAlbumName("");
    toast.success("Nama album berhasil diperbarui.");
  };

  const handleDeleteAlbum = (albumId: string) => {
    if (albums.length <= 1) {
      toast.error("Setidaknya harus ada satu album foto aktif.");
      return;
    }
    const albumToDelete = albums.find((a) => a.id === albumId);
    if (!confirm(`Hapus album "${albumToDelete?.name || ""}" beserta seluruh fotonya?`)) return;

    const updated = albums.filter((a) => a.id !== albumId);
    if (!saveWeddingAlbums(weddingSubdomain, updated)) {
      toast.error("Album tidak terhapus karena penyimpanan browser gagal.");
      return;
    }
    setAlbums(updated);
    setActiveAlbumId(updated[0].id);
    toast.success("Album berhasil dihapus.");
  };

  const handleFilesUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !activeAlbum) return;

    const files = Array.from(fileList);
    const validationError = validateAlbumUpload(files, totalPhotos, effectivePkg);
    if (validationError) {
      toast.error(validationError);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploading(true);
    setUploadProgress(10);

    try {
      const newPhotos: AlbumPhoto[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const compressed = await compressImage(file, 1200, 1200, 0.85);
        newPhotos.push({
          id: `photo_${Date.now()}_${i}`,
          url: compressed,
          caption: file.name.replace(/\.[^/.]+$/, ""),
          order: (activeAlbum.photos.length || 0) + i + 1,
          createdAt: new Date().toISOString(),
        });
        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }

      const updated = albums.map((alb) => {
        if (alb.id === activeAlbum.id) {
          const nextPhotos = [...alb.photos, ...newPhotos];
          return {
            ...alb,
            coverPhotoUrl: alb.coverPhotoUrl || nextPhotos[0]?.url,
            photos: nextPhotos,
          };
        }
        return alb;
      });

      if (!saveWeddingAlbums(weddingSubdomain, updated)) {
        toast.error("Foto tidak tersimpan. Penyimpanan browser mungkin penuh; coba lebih sedikit foto.");
        return;
      }
      setAlbums(updated);
      toast.success(`${newPhotos.length} foto tersimpan sebagai draf di browser ini.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengunggah foto.";
      toast.error(msg);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeletePhoto = (photoId: string) => {
    if (!activeAlbum) return;
    const updated = albums.map((alb) => {
      if (alb.id === activeAlbum.id) {
        const nextPhotos = alb.photos.filter((p) => p.id !== photoId);
        return {
          ...alb,
          coverPhotoUrl:
            alb.coverPhotoUrl === alb.photos.find((p) => p.id === photoId)?.url
              ? nextPhotos[0]?.url
              : alb.coverPhotoUrl,
          photos: nextPhotos,
        };
      }
      return alb;
    });
    if (saveWeddingAlbums(weddingSubdomain, updated)) {
      setAlbums(updated);
      toast.success("Foto dihapus.");
    } else toast.error("Perubahan tidak tersimpan. Penyimpanan browser mungkin penuh.");
  };

  const handleUpdateCaption = (photoId: string, newCaption: string) => {
    if (!activeAlbum) return;
    const updated = albums.map((alb) => {
      if (alb.id === activeAlbum.id) {
        return {
          ...alb,
          photos: alb.photos.map((p) => (p.id === photoId ? { ...p, caption: newCaption } : p)),
        };
      }
      return alb;
    });
    if (saveWeddingAlbums(weddingSubdomain, updated)) setAlbums(updated);
    else toast.error("Perubahan tidak tersimpan. Penyimpanan browser mungkin penuh.");
  };

  const handleSetCover = (photoUrl: string) => {
    if (!activeAlbum) return;
    const updated = albums.map((alb) =>
      alb.id === activeAlbum.id ? { ...alb, coverPhotoUrl: photoUrl } : alb
    );
    if (saveWeddingAlbums(weddingSubdomain, updated)) {
      setAlbums(updated);
      toast.success("Foto sampul album berhasil diperbarui.");
    } else toast.error("Perubahan tidak tersimpan. Penyimpanan browser mungkin penuh.");
  };

  const handleMovePhoto = (index: number, direction: "left" | "right") => {
    if (!activeAlbum) return;
    const photos = [...activeAlbum.photos];
    const targetIndex = direction === "left" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= photos.length) return;

    const temp = photos[index];
    photos[index] = photos[targetIndex];
    photos[targetIndex] = temp;

    const updated = albums.map((alb) =>
      alb.id === activeAlbum.id ? { ...alb, photos } : alb
    );
    if (saveWeddingAlbums(weddingSubdomain, updated)) setAlbums(updated);
    else toast.error("Perubahan tidak tersimpan. Penyimpanan browser mungkin penuh.");
  };

  return (
    <div className="space-y-6">
      <p className="text-xs text-muted-foreground">Foto dan album hanya draf di localStorage browser ini; belum diunggah ke server dan tidak otomatis tersedia di perangkat lain. Galeri unlimited berarti tanpa batas jumlah paket, bukan tanpa batas kapasitas browser.</p>
      {/* Package storage quota banner */}
      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-gold" />
            <h3 className="font-display text-sm font-semibold text-foreground">
              Kapasitas Galeri Foto
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-gold/15 text-gold uppercase">
              Paket {effectivePkg}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {effectivePkg === "Sakinah" ? (
              <>
                Total Foto: <b className="text-foreground">{totalPhotos}</b> dari maksimal{" "}
                <b className="text-foreground">10 foto</b> (Paket Sakinah Gratis).
              </>
            ) : (
              <>
                Total Foto: <b className="text-foreground">{totalPhotos} foto</b> (Tanpa Batas /
                Unlimited).
              </>
            )}
          </p>
        </div>

        {effectivePkg === "Sakinah" && (
          <Button
            size="sm"
            onClick={onOpenUpgrade}
            className="bg-gold hover:bg-gold/90 text-primary-foreground text-xs rounded-full gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <Crown className="h-3.5 w-3.5" />
            Upgrade ke Unlimited
          </Button>
        )}
      </div>

      {/* Album Tabs Navigation */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 border-b border-border">
        <div className="flex items-center gap-2">
          {albums.map((album) => {
            const isActive = album.id === activeAlbumId;
            return (
              <div key={album.id} className="relative group">
                {editingAlbumId === album.id ? (
                  <div className="flex items-center gap-1 bg-card border border-gold p-1 rounded-lg">
                    <Input
                      value={editingAlbumName}
                      onChange={(e) => setEditingAlbumName(e.target.value)}
                      className="h-7 text-xs w-32"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-emerald-600"
                      onClick={() => handleRenameAlbum(album.id)}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveAlbumId(album.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? "bg-gold/15 text-gold border border-gold/40 shadow-xs"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    }`}
                  >
                    <span>{album.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isActive ? "bg-gold text-primary-foreground" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {album.photos.length}
                    </span>
                  </button>
                )}
              </div>
            );
          })}

          {isCreatingAlbum ? (
            <div className="flex items-center gap-1 bg-card border border-gold p-1 rounded-lg">
              <Input
                placeholder="Nama album..."
                value={newAlbumName}
                onChange={(e) => setNewAlbumName(e.target.value)}
                className="h-7 text-xs w-32"
                autoFocus
              />
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 text-emerald-600"
                onClick={handleCreateAlbum}
              >
                <Check className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreatingAlbum(true)}
              className="text-xs h-8 rounded-xl gap-1 border-dashed"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Album Baru
            </Button>
          )}
        </div>

        {activeAlbum && (
          <div className="flex items-center gap-1 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditingAlbumId(activeAlbum.id);
                setEditingAlbumName(activeAlbum.name);
              }}
              className="text-xs h-8 text-muted-foreground hover:text-foreground gap-1"
            >
              <Edit2 className="h-3 w-3" />
              Ubah Nama
            </Button>
            {albums.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteAlbum(activeAlbum.id)}
                className="text-xs h-8 text-destructive hover:bg-destructive/10 gap-1"
              >
                <Trash2 className="h-3 w-3" />
                Hapus Album
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Active Album Photos Workspace */}
      {activeAlbum && (
        <div className="space-y-4">
          {/* Multi-Photo Upload Drop Area */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilesUpload(e.dataTransfer.files);
            }}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
              isLimitReached && effectivePkg === "Sakinah"
                ? "border-destructive/40 bg-destructive/5 cursor-not-allowed"
                : "border-border hover:border-gold/60 bg-muted/20"
            }`}
          >
            <div className="h-10 w-10 rounded-full bg-gold/15 flex items-center justify-center text-gold">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">
                Tarik Foto ke Sini atau Klik untuk Mengunggah ke "{activeAlbum.name}"
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Bisa pilih banyak foto sekaligus (JPG, PNG, WebP — Maks 5 MB/foto)
              </p>
            </div>

            {uploading && (
              <div className="w-full max-w-xs mt-2 space-y-1">
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>Mengompres & Menyimpan...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gold transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFilesUpload(e.target.files)}
          />

          {/* Photo Grid */}
          {activeAlbum.photos.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-2">
              <ImageIcon className="h-8 w-8 text-muted-foreground/40 mx-auto" />
              <p className="text-xs font-semibold text-foreground">Belum ada foto dalam album ini</p>
              <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                Unggah kenangan prewedding, momen lamaran, atau potret bahagia Anda untuk menghiasi
                undangan digital.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {activeAlbum.photos.map((photo, index) => {
                const isCover = activeAlbum.coverPhotoUrl === photo.url;
                return (
                  <div
                    key={photo.id}
                    className="group rounded-xl border border-border bg-card overflow-hidden shadow-xs hover:border-gold/50 transition flex flex-col"
                  >
                    <div className="relative aspect-square overflow-hidden bg-stone-900">
                      <img
                        src={photo.url}
                        alt={photo.caption || "Foto galeri"}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />

                      {isCover && (
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-gold text-primary-foreground text-[9px] font-bold shadow-xs flex items-center gap-1">
                          <Star className="h-2.5 w-2.5 fill-current" /> Cover
                        </div>
                      )}

                      {/* Action buttons overlay */}
                      <div className="absolute inset-0 bg-black/50 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition flex items-center justify-center gap-1.5 p-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-7 w-7 p-0 rounded-full"
                          title="Lihat Penuh"
                          onClick={() => setPreviewPhoto(photo)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {!isCover && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="h-7 w-7 p-0 rounded-full"
                            title="Jadikan Cover Album"
                            onClick={() => handleSetCover(photo.url)}
                          >
                            <Star className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-7 w-7 p-0 rounded-full"
                          title="Hapus Foto"
                          onClick={() => handleDeletePhoto(photo.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      {/* Reorder controls */}
                      <div className="absolute bottom-1 right-1 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition">
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(index, "left")}
                            className="p-1 rounded bg-black/60 text-white text-[10px] hover:bg-gold"
                            title="Geser Kiri"
                          >
                            <ChevronLeft className="h-3 w-3" />
                          </button>
                        )}
                        {index < activeAlbum.photos.length - 1 && (
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(index, "right")}
                            className="p-1 rounded bg-black/60 text-white text-[10px] hover:bg-gold"
                            title="Geser Kanan"
                          >
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="p-2 flex-1 flex flex-col justify-between">
                      <Input
                        value={photo.caption || ""}
                        placeholder="Tulis keterangan foto..."
                        onChange={(e) => handleUpdateCaption(photo.id, e.target.value)}
                        className="h-7 text-[11px] border-border/60 focus:border-gold"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Large Image Preview Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="max-w-2xl max-h-[90vh] bg-card rounded-2xl overflow-hidden border border-border flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 border-b border-border flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                {previewPhoto.caption || "Pratinjau Foto"}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="p-2 flex-1 overflow-auto flex items-center justify-center bg-stone-950">
              <img
                src={previewPhoto.url}
                alt={previewPhoto.caption}
                className="max-h-[75vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
