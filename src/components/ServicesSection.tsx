import { ArrowUpRight } from 'lucide-react';
import { SERVICES } from '../data/deawContent';

interface ServicesSectionProps {
  onSelectService: (packageMatch: string) => void;
}

export function ServicesSection({ onSelectService }: ServicesSectionProps) {
  return (
    <section id="services" className="scroll-mt-20 border-y border-line bg-band">
      <div className="mx-auto max-w-[1160px] px-6 py-20 md:px-8 md:py-24">
        <div className="max-w-[600px]">
          <p className="text-[13px] font-medium text-cyan-text">What I Do</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.03em] text-ink text-balance">
            Digital solutions for business growth.
          </h2>
          <p className="mt-4 text-[15px] leading-[1.65] text-ink-muted md:text-[16px]">
            Bringing together web development, AI integration, and practical automation thinking.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-12">
          {SERVICES.map((service) => (
            <article
              key={service.index}
              className={`group flex flex-col justify-between rounded-xl border border-line bg-surface p-7 transition-colors duration-150 hover:border-cyan-accent/45 sm:p-8 ${
                service.featured ? 'md:col-span-7' : 'md:col-span-5'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-4 text-[12px] text-cyan-text">
                  <span className="font-mono font-medium tabular-nums">
                    {service.index}. {service.category}
                  </span>
                </div>

                <h3 className="mt-5 font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">
                  {service.title}
                </h3>

                <p className="mt-3 max-w-[54ch] text-[15px] leading-[1.65] text-ink-muted">
                  {service.description}
                </p>
              </div>

              <div className="mt-8 flex items-center justify-between gap-4 border-t border-line pt-4">
                <span className="text-[13px] text-ink-subtle">{service.deliverable}</span>
                <button
                  type="button"
                  onClick={() => onSelectService(service.packageMatch)}
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-ink whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-cyan-text cursor-pointer"
                >
                  <span>Inquire</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
