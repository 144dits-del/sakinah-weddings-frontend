import React, { useState } from "react";
import { Camera, Trash2, Edit3, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageCropperModal } from "./ImageCropperModal";

interface PhotoUploadCardProps {
  label: string;
  subLabel?: string;
  photoUrl?: string;
  fallbackIcon?: React.ReactNode;
  onPhotoChange: (newUrl: string) => Promise<void> | void;
  onPhotoRemove: () => void;
  circular?: boolean;
}

export const PhotoUploadCard: React.FC<PhotoUploadCardProps> = ({
  label,
  subLabel = "Format JPG, PNG, WebP (Maks. 5 MB)",
  photoUrl,
  fallbackIcon,
  onPhotoChange,
  onPhotoRemove,
  circular = true,
}) => {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-foreground">{label}</label>
        <span className="text-[10px] text-muted-foreground">{subLabel}</span>
      </div>

      <div className="flex items-center gap-4 p-3 rounded-2xl border border-border bg-card/60">
        <div
          onClick={() => setModalOpen(true)}
          className={`relative h-20 w-20 shrink-0 overflow-hidden border border-border bg-muted/40 flex items-center justify-center cursor-pointer group transition hover:border-gold/60 ${
            circular ? "rounded-full" : "rounded-xl"
          }`}
        >
          {photoUrl ? (
            <>
              <img src={photoUrl} alt={label} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                <Edit3 className="h-4 w-4" />
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-muted-foreground gap-1">
              {fallbackIcon || <User className="h-7 w-7 text-muted-foreground/60" />}
              <span className="text-[9px] font-medium">Kosong</span>
            </div>
          )}
        </div>

        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(true)}
              className="rounded-full text-xs h-8 gap-1.5 border-gold/40 text-foreground hover:bg-gold/10"
            >
              <Camera className="h-3.5 w-3.5 text-gold" />
              {photoUrl ? "Ganti Foto" : "Unggah Foto"}
            </Button>

            {photoUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onPhotoRemove}
                className="rounded-full text-xs h-8 text-destructive hover:bg-destructive/10 gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </Button>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground leading-tight">
            {photoUrl
              ? "Foto ini draf di browser ini; penyimpanan server dan tampilan di perangkat lain belum tersedia."
              : "Belum ada foto. Undangan akan menggunakan inisial elegan secara otomatis."}
          </p>
        </div>
      </div>

      <ImageCropperModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Atur ${label}`}
        initialImageUrl={photoUrl}
        circularCrop={circular}
        onSave={onPhotoChange}
        onRemove={photoUrl ? onPhotoRemove : undefined}
      />
    </div>
  );
};
