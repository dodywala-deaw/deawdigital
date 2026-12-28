import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { HERO_IMAGE, HERO_STATS } from '../data/deawContent';

interface HeroProps {
  onStartProject: () => void;
}

export function Hero({ onStartProject }: HeroProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section className="mx-auto max-w-[1160px] px-6 pt-14 pb-6 md:px-8 md:pt-20 md:pb-8">
      <div className="max-w-[920px]">
        <p className="text-[13px] font-medium tracking-[0.03em] text-cyan-text">
          AI Web Development <span className="mx-1.5 text-line-strong" aria-hidden="true">·</span> Digital Solutions
        </p>

        <h1 className="mt-5 font-display text-[clamp(2.5rem,5.4vw,4.65rem)] font-bold leading-[1.04] tracking-[-0.035em] text-ink text-balance">
          Transforming business ideas into{' '}
          <span className="bg-gradient-to-r from-[#0F172A] via-[#0369A1] to-[#0EA5E9] bg-clip-text text-transparent font-semibold">
            smarter digital experiences.
          </span>
        </h1>

        <p className="mt-6 max-w-[590px] text-[16px] leading-[1.68] text-ink-muted md:text-[17px]">
          Helping small and medium businesses build modern websites and embrace AI-powered
          solutions. Combining business experience, automation thinking, and emerging technology.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStartProject}
            className="inline-flex items-center gap-2 rounded-md bg-crimson px-6 py-3 text-[14px] font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-crimson-hover cursor-pointer"
          >
            <span>Start a Project</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <a
            href="#work"
            className="inline-flex items-center rounded-md border border-line-strong bg-white px-6 py-3 text-[14px] font-medium text-ink whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-cyan-accent hover:bg-band"
          >
            View My Work
          </a>
        </div>
      </div>

      {/* Crisp single-pixel circuit-trace divider echoing the DEAW logo */}
      <div
        className="mt-14 h-px w-full bg-gradient-to-r from-line via-cyan-accent/60 to-line md:mt-16"
        aria-hidden="true"
      />

      <div className="relative mt-6 overflow-hidden rounded-xl border border-line bg-band">
        <div className="relative aspect-[16/9] max-h-[500px] w-full">
          {!imageFailed ? (
            <img
              src={HERO_IMAGE}
              alt="Vibrant sunlit creative studio with lush indoor plants, oak desk, cobalt mug, crimson notebook, and laptop displaying modern UI layouts"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div
              className="h-full w-full bg-gradient-to-br from-[#F1F5F9] via-[#F8FAFC] to-[#E2E8F0]"
              aria-hidden="true"
            />
          )}

          <div className="absolute inset-0 flex flex-col items-start justify-end bg-gradient-to-t from-[#0F172A]/82 via-[#0F172A]/30 to-transparent p-7 sm:p-10 md:p-12">
            <p className="text-[13px] font-medium text-[#7DD3FC]">
              Technology meets business
            </p>
            <p className="mt-1.5 font-display text-[clamp(1.75rem,3.6vw,3rem)] font-bold tracking-[-0.03em] text-white">
              Think smarter. Build better.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 border-y border-line py-7 sm:grid-cols-3 sm:gap-8">
        {HERO_STATS.map((stat, idx) => (
          <div key={stat.value} className="flex flex-col gap-1">
            <strong
              className={`font-display text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums md:text-[34px] ${
                idx === 1 ? 'text-cyan-text' : 'text-ink'
              }`}
            >
              {stat.value}
            </strong>
            <span className="text-[13px] text-ink-muted">{stat.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
