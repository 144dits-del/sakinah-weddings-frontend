import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MobileFrame } from "@/components/preview/MobileFrame";
import { getWeddingBySubdomain, type WeddingData } from "@/lib/dummy-data";
import { normalizeDomain } from "@/features/onboarding/services/onboardingService";
import { extrasForCurrentDraft } from "@/features/invitation/services/localInvitationPreview";
import { emptyInvitationExtras } from "@/features/invitation/services/invitationExtras";
import { getPublishedInvitation } from "@/features/invitation/api/publicInvitation";

const longDate = (value: string) => {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "Asia/Jakarta" }).format(date)
    : "";
};

function linkPreview(wedding: WeddingData) {
  const main = wedding.mainEvent ? wedding[wedding.mainEvent] : wedding.akad.date ? wedding.akad : wedding.resepsi;
  const title = `Undangan Pernikahan ${wedding.bride.nickname || wedding.bride.fullName} & ${wedding.groom.nickname || wedding.groom.fullName}`;
  const description = [longDate(main.date), main.venue].filter(Boolean).join(" · ")
    || "Kami mengundang Anda untuk hadir dan memberikan doa restu.";
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
  ];
}

export const Route = createFileRoute("/$slug")({
  loader: async ({ params: { slug } }) => {
    const wedding = slug === normalizeDomain(slug) ? await getPublishedInvitation(slug) : null;
    if (!wedding) throw notFound();
    return wedding;
  },
  head: ({ loaderData }) => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      ...(loaderData ? linkPreview(loaderData) : []),
    ],
  }),
  component: PublishedInvitation,
  notFoundComponent: LocalPreview,
  errorComponent: LoadError,
});

function PublishedInvitation() {
  const wedding = Route.useLoaderData();
  return <main className="h-[100dvh] bg-stone-950">
    <MobileFrame themeId="t15" weddingData={wedding} extras={emptyInvitationExtras()} tierOverride="Sakinah" embedded published />
  </main>;
}

function LoadError() {
  return <main className="grid min-h-screen place-items-center p-8 text-center"><div>
    <h1 className="font-serif text-2xl">Undangan belum dapat dimuat</h1>
    <p className="mt-3 text-sm">Periksa koneksi internet, lalu coba lagi.</p>
    <button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-full bg-primary px-5 py-2 text-sm text-primary-foreground">Coba lagi</button>
  </div></main>;
}

/** The owner can still open an unpublished draft in the browser that holds it. */
function LocalPreview() {
  const { slug } = Route.useParams();
  const [wedding, setWedding] = useState<WeddingData | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setWedding(slug === normalizeDomain(slug) ? getWeddingBySubdomain(slug) : null);
    setReady(true);
  }, [slug]);

  if (!ready) return <main className="p-8 text-center">Memuat undangan…</main>;
  if (!wedding) return <main className="grid min-h-screen place-items-center p-8 text-center"><div>
    <h1 className="font-serif text-2xl">Undangan tidak ditemukan</h1>
    <p className="mt-3 text-sm">Periksa kembali tautannya. Undangan ini mungkin belum dipublikasikan atau sudah ditarik oleh pemiliknya.</p>
  </div></main>;
  return <main className="flex h-[100dvh] min-h-0 flex-col bg-stone-950">
    <div className="shrink-0 bg-amber-50 px-3 py-2 text-center text-xs text-amber-900">Pratinjau di browser ini. Tamu belum bisa membuka undangan ini.</div>
    <div className="min-h-0 flex-1"><MobileFrame themeId="t15" weddingData={wedding} extras={extrasForCurrentDraft(wedding)} embedded /></div>
  </main>;
}
