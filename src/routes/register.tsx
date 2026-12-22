import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client"; // Server-backed identity for billing.

export const Route = createFileRoute("/register")({
  component: Register,
});

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const startLocalOnboarding = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: name.trim() } } });
      if (signUpError || !data.user) throw Error(signUpError?.message || 'Pendaftaran gagal.');
      if (!data.session) { setError('Periksa email untuk verifikasi akun, lalu masuk.'); return; }
      localStorage.setItem("sakinah_user_email", data.user.email || email.trim().toLowerCase());
      localStorage.setItem("sakinah_user_name", name.trim());
      window.location.href = "/onboarding/package";
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Pendaftaran gagal.'); }
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-background">
      <div className="hidden md:flex flex-col justify-between p-12 bg-gradient-to-br from-gold-soft/40 to-cream">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gold text-primary-foreground font-display">S</span>
          <span className="font-display text-xl">SakinahWeb</span>
        </Link>
        <div>
          <h2 className="font-display text-4xl">Mulai gratis hari ini</h2>
          <p className="mt-3 text-muted-foreground">Bergabung dengan 12,000+ pasangan bahagia.</p>
        </div>
        <div className="text-sm text-muted-foreground">© 2026 SakinahWeb</div>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={startLocalOnboarding} className="w-full max-w-sm space-y-5">
          <div>
            <h1 className="font-display text-3xl">Daftar Akun</h1>
            <p className="text-sm text-muted-foreground mt-1">Mulai mengisi undanganmu</p>
                        <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">Akun tersimpan di Supabase Auth. Draf undangan masih tersimpan hanya di browser ini.</p>
                      </div>
                      <div className="space-y-2"><Label htmlFor="register-name">Nama Lengkap</Label><Input id="register-name" value={name} onChange={(event) => setName(event.target.value)} required /></div>
                      <div className="space-y-2"><Label htmlFor="register-email">Email</Label><Input id="register-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="register-password">Kata sandi (minimal 8 karakter)</Label><Input id="register-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="submit" className="w-full bg-gold hover:bg-gold/90 text-primary-foreground">Daftar dan mulai draf</Button>
          <p className="text-center text-sm text-muted-foreground">Sudah punya akun? <Link to="/login" className="text-gold hover:underline">Masuk</Link></p>
        </form>
      </div>
    </div>
  );
}
