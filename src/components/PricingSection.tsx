import { ArrowUpRight } from 'lucide-react';
import { PRICING_TIERS } from '../data/deawContent';

interface PricingSectionProps {
  onSelectTier: (tierName: string) => void;
}

export function PricingSection({ onSelectTier }: PricingSectionProps) {
  return (
    <section
      id="pricing"
      className="scroll-mt-20 border-t border-line bg-band"
    >
      <div className="mx-auto max-w-[1160px] px-6 py-20 md:px-8 md:py-24">
        <div className="max-w-[580px]">
          <p className="text-[13px] font-medium text-cyan-text">Engagement Options</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.03em] text-ink text-balance">
            Let&apos;s find the right solution.
          </h2>
          <p className="mt-4 text-[15px] leading-[1.65] text-ink-muted md:text-[16px]">
            Indicative packages. Final project pricing is tailored around your requirements and
            scope.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PRICING_TIERS.map((tier) => (
            <article
              key={tier.id}
              className={`flex flex-col justify-between rounded-xl border p-7 transition-colors duration-150 sm:p-8 ${
                tier.highlighted
                  ? 'border-cyan-accent/55 bg-surface-elevated'
                  : 'border-line bg-surface hover:border-line-strong'
              }`}
            >
              <div>
                <p
                  className={`text-[12px] font-medium ${
                    tier.highlighted ? 'text-cyan-text' : 'text-ink-subtle'
                  }`}
                >
                  {tier.tier}
                </p>
                <h3 className="mt-2 font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">
                  {tier.name}
                </h3>
                <p className="mt-5 font-display text-[28px] font-bold tracking-[-0.025em] text-ink">
                  {tier.priceLabel}
                </p>
                <p className="mt-2 text-[14px] leading-[1.6] text-ink-muted">
                  {tier.description}
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-line pt-5">
                  {tier.features.map((feature) => (
                    <li key={feature} className="text-[14px] text-ink-muted">
                      <span className="mr-2 text-cyan-accent" aria-hidden="true">—</span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => onSelectTier(tier.name)}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-md px-5 py-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                    tier.highlighted
                      ? 'bg-crimson text-white hover:bg-crimson-hover'
                      : 'border border-line-strong bg-white text-ink hover:border-cyan-accent hover:text-cyan-text'
                  }`}
                >
                  <span>Inquire about {tier.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
