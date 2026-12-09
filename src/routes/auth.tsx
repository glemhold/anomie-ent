import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/admin/field";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

export const Route = createFileRoute("/auth")({ head: () => pageHead("Administrator Sign In — ANOMIE", "Secure sign in for the ANOMIE store administrator."), component: AuthPage });

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { void supabase.auth.getSession().then(({ data }) => { if (data.session) void navigate({ to: "/admin" }); }); }, [navigate]);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    const result = mode === "signin" ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (result.error) { toast.error(result.error.message); return; }
    if (result.data.session) { toast.success("Signed in"); await navigate({ to: "/admin" }); }
    else toast.success("Check your email to confirm your account, then sign in.");
  }
  async function social(provider: "google" | "lovable") {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    setLoading(false);
    if (result.error) { toast.error(result.error.message); return; }
    if (!result.redirected) await navigate({ to: "/admin" });
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-sm border bg-background p-7">
        <div className="mb-8 text-center font-[family-name:var(--font-display)] text-4xl">@anomie_ent</div>
        <h1 className="text-xl">{mode === "signin" ? "Administrator sign in" : "Create administrator account"}</h1>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">{mode === "signup" ? "Create your account with the store owner email. Confirm your email before signing in." : "Use your administrator email and password."}</p>
        <div className="mt-5 space-y-2">
          <Button type="button" variant="outline" className="w-full" disabled={loading} onClick={() => void social("google")}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continue with Google
          </Button>
          <Button type="button" variant="outline" className="w-full" disabled={loading} onClick={() => void social("lovable")}><LovableMark />Continue with Lovable</Button>
        </div>
        <div className="mt-6 space-y-4"><Field label="Email"><Input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field><Field label="Password"><Input required minLength={6} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></Field></div>
        <Button className="mt-6 w-full" disabled={loading}>{loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</Button>
        <Button type="button" variant="link" className="mt-3 w-full" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Create an account" : "Back to sign in"}</Button>
      </form>
    </div>
  );
}
