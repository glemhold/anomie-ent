export function AboutContent({ settings }: { settings: Record<string, string> }) {
  const story =
    settings["brand_story"] || settings["about"] || "ANOMIE is an independent streetwear brand.";
  const description = settings["brand_description"];
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl">About ANOMIE</h1>
      <section className="mt-6">
        <h2 className="text-sm font-semibold">Our story</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7">{story}</p>
      </section>
      {description && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold">The brand</h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7">{description}</p>
        </section>
      )}
    </article>
  );
}

const policySections = [
  ["shipping_policy", "Shipping"],
  ["returns_policy", "Returns & refunds"],
  ["privacy_policy", "Privacy"],
  ["terms_policy", "Terms & conditions"],
] as const;

export function PoliciesContent({ settings }: { settings: Record<string, string> }) {
  const hasSeparatePolicies = policySections.some(([key]) => Boolean(settings[key]?.trim()));
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl">Store policies</h1>
      {hasSeparatePolicies ? (
        policySections.map(([key, title]) => {
          const content =
            settings[key]?.trim() || (key === "shipping_policy" ? settings["policies"] : "");
          return (
            content && (
              <section key={key} className="mt-8">
                <h2 className="text-sm font-semibold">{title}</h2>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7">{content}</p>
              </section>
            )
          );
        })
      ) : (
        <p className="mt-6 whitespace-pre-wrap text-sm leading-7">
          {settings["policies"] ||
            "All sales are final. Payment and shipping are arranged through Instagram after you place your order."}
        </p>
      )}
    </article>
  );
}
