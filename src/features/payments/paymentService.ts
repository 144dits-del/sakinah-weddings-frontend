/**
 * Browser-only order preview. No payment, transfer proof, server verification,
 * or premium entitlement is available here. See docs/QRISGATE_STAGED_INTEGRATION.md.
 * Never turn a local order into a real paid order; live checkout requires a
 * separate authenticated, persistent server integration.
 */

import type {
  CheckoutSession,
  PaymentOrder,
  PaymentPackage,
  ProofUploadResult,
} from "./types.ts";
import { PACKAGE_PRICES, PACKAGE_LABELS } from "./types.ts";

// ─── Konstanta ────────────────────────────────────────────────────────────────

const ORDER_STORAGE_KEY = "sakinah_payment_orders";

// ─── Helpers internal ─────────────────────────────────────────────────────────

const generateId = (): string =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const store = (): Storage | null =>
  typeof localStorage !== "undefined" ? localStorage : null;

const loadOrders = (): PaymentOrder[] => {
  try {
    const raw = store()?.getItem(ORDER_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as PaymentOrder[];
  } catch {
    return [];
  }
};

const saveOrders = (orders: PaymentOrder[]): void => {
  try {
    store()?.setItem(ORDER_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    /* localStorage mungkin penuh — abaikan dengan aman */
  }
};

// ─── API Publik ───────────────────────────────────────────────────────────────

/**
 * Buat checkout session baru untuk pasangan yang ingin upgrade paket.
 *
 * SAAT INI: order disimpan lokal di browser, gateway nyata belum aktif.
 * NANTI: panggil POST /api/payments/create-checkout dengan data order,
 *         server return { snapToken, paymentUrl } dari Midtrans.
 */
export async function createCheckoutSession(
  ownerEmail: string,
  packageId: PaymentPackage
): Promise<CheckoutSession> {
  // ─── STUB: Simulasi delay network ─────────────────────────────────────────
  await new Promise((r) => setTimeout(r, 400));

  // Cek apakah sudah ada order pending untuk paket yang sama
  const existing = loadOrders().find(
    (o) =>
      o.ownerEmail === ownerEmail &&
      o.packageId === packageId &&
      o.status === "pending" &&
      o.localOnly
  );

  if (existing) {
    return {
      order: existing,
      useFallback: true,
      fallbackMessage:
        "Pesanan simulasi lokal masih pending. Pembayaran belum tersedia."
    };
  }

  const order: PaymentOrder = {
    id: generateId(),
    ownerEmail,
    packageId,
    amount: PACKAGE_PRICES[packageId],
    currency: "IDR",
    status: "pending",
    createdAt: new Date().toISOString(),
    localOnly: true,
    // snapToken dan paymentUrl akan diisi oleh server setelah integrasi
  };

  const orders = loadOrders();
  orders.push(order);
  saveOrders(orders);

  return {
    order,
    useFallback: true,
    fallbackMessage:
      "Pesanan simulasi lokal pending. Pembayaran belum tersedia; jangan transfer dana.",
  };
}

/**
 * Ambil status order berdasarkan ID.
 *
 * SAAT INI: baca dari localStorage.
 * NANTI: GET /api/payments/order/:id — polling setiap 5 detik.
 */
export function getOrderById(orderId: string): PaymentOrder | null {
  return loadOrders().find((o) => o.id === orderId) ?? null;
}

/**
 * Ambil semua order milik satu email.
 */
export function getOrdersByEmail(email: string): PaymentOrder[] {
  return loadOrders().filter(
    (o) => o.ownerEmail.toLowerCase() === email.toLowerCase()
  );
}

/**
 * Simpan URL bukti transfer yang diunggah pengguna.
 *
 * SAAT INI: hanya update localStorage, belum upload ke server.
 * NANTI: POST /api/payments/upload-proof dengan FormData file.
 *         Server menyimpan file, return URL permanen, update status order.
 */
export async function uploadPaymentProof(
  orderId: string,
  _file: File
): Promise<ProofUploadResult> {
  await new Promise((r) => setTimeout(r, 300));

  const orders = loadOrders();
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return { success: false, error: "Order tidak ditemukan." };

  // STUB: gunakan placeholder URL — server akan return URL nyata setelah integrasi
  const mockProofUrl = `local://proof_${orderId}`;
  orders[idx] = {
    ...orders[idx],
    status: "awaiting_verification",
    proofUrl: mockProofUrl,
  };
  saveOrders(orders);

  return { success: true, proofUrl: mockProofUrl };
}

/**
 * Batalkan order yang masih pending.
 */
export function cancelOrder(orderId: string): boolean {
  const orders = loadOrders();
  const idx = orders.findIndex(
    (o) => o.id === orderId && o.status === "pending"
  );
  if (idx === -1) return false;
  orders[idx] = { ...orders[idx], status: "cancelled" };
  saveOrders(orders);
  return true;
}

/** Disabled legacy API: no authenticated server verifier exists. */
export function adminApproveOrder(_orderId: string, _note?: string): boolean {
  // No browser-side action can verify a payment or activate a paid order.
  return false;
}

/**
 * Ambil ringkasan detail paket untuk ditampilkan di UI.
 */
export function getPackageDetail(packageId: PaymentPackage) {
  return {
    id: packageId,
    label: PACKAGE_LABELS[packageId],
    price: PACKAGE_PRICES[packageId],
    priceFormatted: `Rp${PACKAGE_PRICES[packageId].toLocaleString("id-ID")}`,
  };
}
