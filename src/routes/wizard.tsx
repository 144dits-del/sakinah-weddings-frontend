import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { getNextOnboardingPath } from "@/features/onboarding/services/onboardingService";

export const Route = createFileRoute("/wizard")({ component: Wizard });

function Wizard() {
  useEffect(() => {
    const email = localStorage.getItem("sakinah_user_email");
    if (!email) {
      window.location.replace("/login");
      return;
    }
    const next = getNextOnboardingPath(email);
    window.location.replace(next === "/dashboard" ? "/dashboard?tab=Pengaturan%20Umum" : next);
  }, []);

  return <main className="min-h-screen grid place-items-center bg-cream text-foreground">Membuka data undangan…</main>;
}
