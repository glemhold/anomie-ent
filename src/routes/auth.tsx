import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/admin/field";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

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
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-sm border bg-background p-7">
        <div className="mb-8 text-center font-[family-name:var(--font-display)] text-4xl">@anomie_ent</div>
        <h1 className="text-xl">{mode === "signin" ? "Administrator sign in" : "Create administrator account"}</h1>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">{mode === "signup" ? "The first account created becomes the store administrator. Later accounts need an admin role." : "Use your administrator email and password."}</p>
        <div className="mt-6 space-y-4"><Field label="Email"><Input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field><Field label="Password"><Input required minLength={6} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></Field></div>
        <Button className="mt-6 w-full" disabled={loading}>{loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</Button>
        <Button type="button" variant="link" className="mt-3 w-full" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Create the first account" : "Back to sign in"}</Button>
      </form>
    </div>
  );
}
