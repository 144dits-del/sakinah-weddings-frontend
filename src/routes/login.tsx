import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { getNextOnboardingPath } from "@/features/onboarding/services/onboardingService";
import { supabase } from "@/integrations/supabase/client";
import { invitationService } from "@/features/invitation/api/invitationService";
import { openServerDraft } from "@/features/invitation/services/draftSync";

export const Route = createFileRoute("/login")({
  component: Login,
});

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError || !data.user || !data.session) throw Error('Email atau kata sandi tidak valid.');
      // The email key only finds pre-existing local drafts; payment ownership is auth.uid().
      const userEmail = data.user.email || email.trim().toLowerCase();
      localStorage.setItem("sakinah_user_email", userEmail);
      // An invitation saved from another browser skips onboarding here.
      const onServer = await openServerDraft(invitationService, userEmail).then((sync) => sync.slug !== null, () => false);
      window.location.href = onServer ? "/dashboard" : getNextOnboardingPath(userEmail);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Tidak dapat masuk.'); }
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-background">
      <div className="hidden md:flex flex-col justify-between p-12 bg-gradient-to-br from-cream to-gold-soft/40">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gold text-primary-foreground font-display">S</span>
          <span className="font-display text-xl">SakinahWeb</span>
        </Link>
        <div>
          <h2 className="font-display text-4xl">Selamat datang kembali</h2>
          <p className="mt-3 text-muted-foreground">Lanjutkan perjalanan undangan pernikahan kalian.</p>
        </div>
        <div className="text-sm text-muted-foreground">© 2026 SakinahWeb</div>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-5">
          <div>
            <h1 className="font-display text-3xl font-bold">Masuk</h1>
            <p className="text-sm text-muted-foreground mt-1">Masuk dengan akun terverifikasi. Draf undangan tetap tersimpan di browser ini.</p>
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              placeholder="kamu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="text-xs"
            />
          </div>

          <div className="space-y-2"><Label htmlFor="login-password">Kata sandi</Label><Input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="submit" className="w-full bg-gold hover:bg-gold/90 text-primary-foreground font-semibold rounded-full h-10">
            Masuk
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Belum punya akun? <Link to="/register" className="text-gold hover:underline font-semibold">Daftar</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
