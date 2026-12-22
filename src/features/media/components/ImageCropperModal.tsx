import React, { useState, useRef, useEffect, useCallback } from "react";
import { Upload, X, ZoomIn, ZoomOut, RotateCw, Check, AlertCircle, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { compressImage } from "../services/mediaStorage";

interface ImageCropperModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  initialImageUrl?: string;
  onSave: (croppedDataUrl: string) => Promise<void> | void;
  onRemove?: () => void;
  circularCrop?: boolean;
}

export const ImageCropperModal: React.FC<ImageCropperModalProps> = ({
  isOpen,
  onClose,
  title,
  initialImageUrl,
  onSave,
  onRemove,
  circularCrop = true,
}) => {
  const [imageSrc, setImageSrc] = useState<string | null>(initialImageUrl || null);
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageObjRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setImageSrc(initialImageUrl || null);
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setError(null);
    }
  }, [isOpen, initialImageUrl]);

  const handleFileSelect = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      const compressed = await compressImage(file, 1200, 1200, 0.9);
      setImageSrc(compressed);
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memproses gambar";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageSrc) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Generate cropped result from canvas
  const handleConfirmCrop = async () => {
    if (!imageSrc) return;
    setLoading(true);
    setError(null);
    try {
      const canvas = document.createElement("canvas");
      const CROP_SIZE = 600;
      canvas.width = CROP_SIZE;
      canvas.height = CROP_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context tidak tersedia");

      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = imageSrc;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error("Gagal memuat gambar"));
      });

      ctx.save();
      ctx.translate(CROP_SIZE / 2, CROP_SIZE / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);

      // Center the image with user drag offset
      const drawWidth = CROP_SIZE;
      const drawHeight = (img.height / img.width) * CROP_SIZE;
      ctx.drawImage(
        img,
        -drawWidth / 2 + offset.x,
        -drawHeight / 2 + offset.y,
        drawWidth,
        drawHeight
      );
      ctx.restore();

      const croppedUrl = canvas.toDataURL("image/jpeg", 0.88);
      await onSave(croppedUrl);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan potongan foto";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md p-6 bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-base font-display font-semibold text-foreground flex items-center justify-between">
            <span>{title}</span>
          </DialogTitle>
        </DialogHeader>

        {error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!imageSrc ? (
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-border hover:border-gold/60 rounded-2xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 bg-muted/20"
          >
            <div className="h-12 w-12 rounded-full bg-gold/15 flex items-center justify-center text-gold">
              <Upload className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">Klik atau Tarik Foto ke Sini</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Mendukung format JPG, PNG, atau WebP (Maks. 5 MB)
              </p>
            </div>
            <Button size="sm" variant="outline" className="rounded-full text-xs mt-1">
              Pilih Berkas dari Komputer
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Crop Viewport */}
            <div
              className="relative w-full aspect-square max-w-[280px] mx-auto rounded-xl overflow-hidden bg-stone-900 border border-border cursor-grab active:cursor-grabbing select-none"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              <div
                className="w-full h-full flex items-center justify-center"
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                  transition: isDragging ? "none" : "transform 0.1s ease-out",
                }}
              >
                <img
                  src={imageSrc}
                  alt="Crop preview"
                  className="max-w-none pointer-events-none object-contain"
                  style={{ width: "100%", height: "auto" }}
                />
              </div>

              {/* Overlay crop mask */}
              <div
                className={`absolute inset-0 pointer-events-none border-2 border-gold/70 ${
                  circularCrop ? "rounded-full shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]" : "shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]"
                }`}
              />
            </div>

            {/* Controls */}
            <div className="space-y-2 bg-muted/30 p-3 rounded-xl border border-border/60">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5 font-medium">
                  <ZoomIn className="h-3.5 w-3.5 text-gold" /> Perbesar (Zoom)
                </span>
                <span className="font-mono text-[11px]">{Math.round(zoom * 100)}%</span>
              </div>
              <Slider
                value={[zoom]}
                min={0.5}
                max={3}
                step={0.05}
                onValueChange={(val) => setZoom(val[0])}
                className="w-full"
              />

              <div className="flex items-center justify-between pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-xs h-7 rounded-lg gap-1"
                  onClick={() => setRotation((prev) => (prev + 90) % 360)}
                >
                  <RotateCw className="h-3 w-3" /> Putar 90°
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-xs h-7 rounded-lg gap-1 text-muted-foreground hover:text-foreground"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-3 w-3" /> Ganti Foto
                </Button>
              </div>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileSelect(e.target.files[0]);
            }
          }}
        />

        <DialogFooter className="flex-row items-center justify-between sm:justify-between gap-2 pt-2 border-t border-border">
          {imageSrc && onRemove ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                onRemove();
                onClose();
              }}
              className="text-xs rounded-full gap-1"
            >
              <Trash2 className="h-3.5 w-3.5" /> Hapus
            </Button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={loading}
              className="text-xs rounded-full"
            >
              Batal
            </Button>
            {imageSrc && (
              <Button
                type="button"
                size="sm"
                onClick={handleConfirmCrop}
                disabled={loading}
                className="bg-gold hover:bg-gold/90 text-primary-foreground text-xs rounded-full gap-1.5"
              >
                <Check className="h-3.5 w-3.5" />
                {loading ? "Menyimpan..." : "Terapkan & Simpan"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
