
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LockKeyhole, PanelsTopLeft, Image, Package } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead(
      "Owner Panel — ANOMIE",
      "Sign in with your authorized Lovable account to edit the ANOMIE store."
    ),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        void navigate({ to: "/admin" });
      }
    });
  }, [navigate]);

  async function signIn() {
    setLoading(true);

    try {
      const result = await lovable.auth.signInWithOAuth("lovable", {
        redirect_uri: `${window.location.origin}/auth`,
      });

      if (result.error) throw result.error;

      if (!result.redirected) {
        await navigate({ to: "/admin" });
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not sign in with Lovable"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
      <div className="w-full max-w-4xl overflow-hidden border bg-background shadow-sm md:grid md:grid-cols-2">
        <section className="border-b bg-primary p-8 text-primary-foreground md:border-b-0 md:border-r md:p-12">
          <div className="font-[family-name:var(--font-display)] text-4xl">
            @anomie_ent
          </div>

          <p className="mt-12 text-xs uppercase tracking-[0.2em]">
            Your store. Your vision.
          </p>

          <h1 className="mt-3 text-3xl leading-tight">Owner panel</h1>

          <p className="mt-4 text-sm leading-6 opacity-75">
            A separate space to design your storefront and manage every drop.
          </p>

          <div className="mt-10 space-y-5 text-sm">
            <p className="flex items-center gap-3">
              <PanelsTopLeft className="size-5" />
              Preview your storefront while you edit
            </p>

            <p className="flex items-center gap-3">
              <Image className="size-5" />
              Change banners and upload mockups
            </p>

            <p className="flex items-center gap-3">
              <Package className="size-5" />
              Add products, descriptions and stock
            </p>
          </div>
        </section>

        <section className="flex flex-col justify-center p-8 md:p-12">
          <LockKeyhole className="mb-6 size-7" />

          <h2 className="text-xl">Sign in to edit your store</h2>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Sign in with the authorized Lovable account used to manage this
            store. Access is restricted to the verified owner account.
          </p>

          <Button
            type="button"
            variant="outline"
            className="mt-6 w-full"
            disabled={loading}
            onClick={() => void signIn()}
          >
            <LovableMark />
            Continue with Lovable
          </Button>

          {loading && (
            <p role="status" className="mt-3 text-xs">
              Connecting to Lovable…
            </p>
          )}

          <Link
            to="/"
            className="mt-8 text-center text-xs underline underline-offset-4"
          >
            Back to storefront
          </Link>
        </section>
      </div>
    </div>
  );
}
