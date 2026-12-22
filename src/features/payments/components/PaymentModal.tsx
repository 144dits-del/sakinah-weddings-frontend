import type { FC } from "react";
import { Button } from "@/components/ui/button";
import type { PaymentPackage } from "../types";
import { PACKAGE_PRICES } from "../types";

/** Browser-local preview only. Not a checkout, receipt, or payment instruction. */
export const PaymentModal: FC<{
  open: boolean;
  onClose: () => void;
  ownerEmail: string;
  packageId: PaymentPackage;
  onSuccess?: (orderId: string) => void;
}> = ({ open, onClose, packageId }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Pratinjau paket">
      <div className="w-full max-w-sm rounded-2xl bg-background p-6 text-foreground shadow-xl">
        <h2 className="font-semibold">Paket {packageId}</h2>
        <p className="mt-2">Harga katalog ilustratif: Rp{PACKAGE_PRICES[packageId].toLocaleString("id-ID")}</p>
        <p className="mt-4 text-sm">Ini simulasi lokal. Tidak ada rekening, QRIS, unggahan bukti, transaksi, atau aktivasi premium. Pembayaran belum tersedia.</p>
        <Button className="mt-5 w-full" onClick={onClose}>Tutup</Button>
      </div>
    </div>
  );
};
