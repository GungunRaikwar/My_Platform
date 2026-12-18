import Link from "next/link";
import type { ApiProvider } from "@/components/recharge-api";

type ProviderCardProps = {
  provider: ApiProvider;
};

const providerStyles: Record<string, { monogram: string; className: string }> = {
  jio: { monogram: "J", className: "provider-jio" },
  airtel: { monogram: "A", className: "provider-airtel" },
  vi: { monogram: "Vi", className: "provider-vi" },
  bsnl: { monogram: "B", className: "provider-bsnl" },
};

export default function ProviderCard({ provider }: ProviderCardProps) {
  const style = providerStyles[provider.slug] ?? {
    monogram: provider.name.slice(0, 2).toUpperCase(),
    className: "",
  };

  return (
    <article className="provider-card">
      <div className={`provider-logo ${style.className}`} aria-hidden="true">
        {style.monogram}
      </div>
      <div className="provider-card-copy">
        <h3>{provider.name}</h3>
        <p>{provider.description ?? "Explore prepaid offers"}</p>
      </div>
      <Link
        aria-label={`Browse ${provider.name} mobile plans`}
        className="card-arrow"
        href="/plans"
      >
        <span aria-hidden="true">↗</span>
      </Link>
    </article>
  );
}
