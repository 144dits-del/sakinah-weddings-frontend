/**
 * PAYMENT GATEWAY — TYPE DEFINITIONS
 *
 * Ini adalah "mentahan" (interface contract) untuk integrasi payment gateway nyata.
 * Ketika Midtrans atau Xendit siap dipasang, implementasi di paymentService.ts
 * diganti tanpa mengubah komponen UI yang sudah memakai tipe ini.
 *
 * Status saat ini: PENDING_INTEGRATION — belum ada gateway nyata.
 */

// ─── Paket & Harga ───────────────────────────────────────────────────────────

export type PaymentPackage = "Mawaddah" | "Warahmah";

export const PACKAGE_PRICES: Record<PaymentPackage, number> = {
  Mawaddah: 89_000,
  Warahmah: 199_000,
};

export const PACKAGE_LABELS: Record<PaymentPackage, string> = {
  Mawaddah: "Paket Mawaddah — Lifetime",
  Warahmah: "Paket Warahmah — Lifetime",
};

// ─── Order ───────────────────────────────────────────────────────────────────

export type OrderStatus =
  | "pending"      // Dibuat, belum ada bukti pembayaran
  | "awaiting_verification" // Bukti dikirim, menunggu admin
  | "paid"         // Diverifikasi admin / webhook provider
  | "expired"      // Melewati batas waktu tanpa pembayaran
  | "cancelled";   // Dibatalkan pengguna atau admin

export interface PaymentOrder {
  /** UUID unik order. Diisi server saat order dibuat. */
  id: string;

  /** Email pemilik undangan. */
  ownerEmail: string;

  /** Paket yang ingin dibeli. */
  packageId: PaymentPackage;

  /** Harga snapshot saat order dibuat (tidak boleh berubah). */
  amount: number;
  currency: "IDR";

  status: OrderStatus;

  /** ISO string waktu order dibuat. */
  createdAt: string;

  /** ISO string batas waktu pembayaran (opsional, diisi provider). */
  expiresAt?: string;

  /** Token/snap_token dari Midtrans (diisi setelah integrasi). */
  snapToken?: string;

  /** URL redirect ke halaman pembayaran provider. */
  paymentUrl?: string;

  /** ID transaksi dari provider (diisi webhook). */
  providerTxId?: string;

  /** Catatan admin saat memverifikasi manual. */
  adminNote?: string;

  /** URL bukti transfer yang diunggah pengguna. */
  proofUrl?: string;

  /** Flag: order ini hanya lokal (browser-only), belum tercatat di server. */
  localOnly: boolean;
}

// ─── Checkout Session ─────────────────────────────────────────────────────────

/**
 * Respons yang diterima saat membuat checkout session baru.
 * Ketika gateway nyata dipasang, server akan mengisi snapToken / paymentUrl.
 */
export interface CheckoutSession {
  order: PaymentOrder;

  /**
   * Snap token Midtrans — undefined jika integrasi belum aktif.
   * Gunakan ini untuk memunculkan popup Midtrans Snap.
   */
  snapToken?: string;

  /**
   * URL redirect ke halaman pembayaran provider.
   * Gunakan ini sebagai fallback jika Snap popup tidak tersedia.
   */
  paymentUrl?: string;

  /** Jika true, gateway nyata belum aktif. Tampilkan alur manual. */
  useFallback: boolean;

  /** Pesan yang ditampilkan ke pengguna di fallback mode. */
  fallbackMessage: string;
}

// ─── Proof Upload ─────────────────────────────────────────────────────────────

export interface ProofUploadResult {
  success: boolean;
  proofUrl?: string;
  error?: string;
}

// ─── Webhook Payload (Server-side — referensi saja) ──────────────────────────

/**
 * Shape notifikasi Midtrans yang dikirim ke endpoint webhook server.
 * JANGAN gunakan ini di sisi client.
 * Referensi: https://docs.midtrans.com/reference/handling-notifications
 */
export interface MidtransWebhookPayload {
  order_id: string;
  transaction_id: string;
  transaction_status: "capture" | "settlement" | "pending" | "deny" | "cancel" | "expire" | "refund";
  fraud_status?: "accept" | "challenge" | "deny";
  payment_type: string;
  gross_amount: string;
  currency: string;
  signature_key: string; // SHA512(order_id + status_code + gross_amount + server_key)
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export interface AdminOrderAction {
  orderId: string;
  action: "approve" | "reject";
  note?: string;
}
