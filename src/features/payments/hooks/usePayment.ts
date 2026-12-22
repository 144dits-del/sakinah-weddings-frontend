/**
 * usePayment — React hook untuk alur checkout & status order
 *
 * Menyembunyikan detail service layer dari komponen UI.
 * Ketika gateway nyata dipasang, komponen tidak perlu berubah — cukup
 * update `paymentService.ts` saja.
 */

import { useState, useCallback } from "react";
import {
  createCheckoutSession,
  uploadPaymentProof,
  cancelOrder,
  getPackageDetail,
} from "../paymentService";
import type { CheckoutSession, PaymentOrder, PaymentPackage } from "../types";

export type CheckoutStep =
  | "idle"
  | "confirming"    // Layar ringkasan sebelum klik bayar
  | "creating"      // Sedang memanggil createCheckoutSession
  | "awaiting_payment" // Menunggu pengguna membayar (Snap popup / transfer manual)
  | "uploading_proof"  // Sedang upload bukti transfer
  | "pending_verification" // Bukti dikirim, menunggu admin
  | "success"       // Pembayaran terverifikasi (admin / webhook)
  | "error";

export interface UsePaymentReturn {
  step: CheckoutStep;
  session: CheckoutSession | null;
  error: string | null;
  isLoading: boolean;

  /** Mulai alur checkout untuk paket tertentu. */
  startCheckout: (ownerEmail: string, pkg: PaymentPackage) => Promise<void>;

  /** Kirim bukti transfer (alur manual sebelum gateway aktif). */
  submitProof: (file: File) => Promise<void>;

  /** Batalkan order yang sedang berjalan. */
  cancel: () => void;

  /** Reset seluruh state ke idle. */
  reset: () => void;
}

export function usePayment(): UsePaymentReturn {
  const [step, setStep] = useState<CheckoutStep>("idle");
  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const startCheckout = useCallback(
    async (ownerEmail: string, pkg: PaymentPackage) => {
      setIsLoading(true);
      setError(null);
      setStep("creating");

      try {
        const sess = await createCheckoutSession(ownerEmail, pkg);
        setSession(sess);

        if (sess.useFallback) {
          // Gateway belum aktif — alur manual
          setStep("awaiting_payment");
        } else if (sess.snapToken) {
          // Midtrans Snap: akan di-implement setelah integrasi
          // window.snap.pay(sess.snapToken, { ... })
          setStep("awaiting_payment");
        } else if (sess.paymentUrl) {
          // Redirect ke halaman pembayaran provider
          window.location.href = sess.paymentUrl;
        } else {
          setStep("awaiting_payment");
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memulai proses pembayaran. Silakan coba lagi."
        );
        setStep("error");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const submitProof = useCallback(
    async (file: File) => {
      if (!session) {
        setError("Tidak ada sesi pembayaran aktif.");
        return;
      }
      setIsLoading(true);
      setError(null);
      setStep("uploading_proof");

      try {
        const result = await uploadPaymentProof(session.order.id, file);
        if (result.success) {
          setStep("pending_verification");
        } else {
          setError(result.error ?? "Gagal mengirim bukti transfer.");
          setStep("error");
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengunggah bukti transfer."
        );
        setStep("error");
      } finally {
        setIsLoading(false);
      }
    },
    [session]
  );

  const cancel = useCallback(() => {
    if (session?.order.id) cancelOrder(session.order.id);
    reset();
  }, [session]);

  const reset = useCallback(() => {
    setStep("idle");
    setSession(null);
    setError(null);
    setIsLoading(false);
  }, []);

  return { step, session, error, isLoading, startCheckout, submitProof, cancel, reset };
}

/** Re-export agar consumer tidak perlu import dari 2 tempat */
export { getPackageDetail };
export type { CheckoutSession, PaymentOrder, PaymentPackage };
