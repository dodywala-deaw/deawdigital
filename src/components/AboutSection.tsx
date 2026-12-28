import { useState } from 'react';
import { EXPERTISE_LIST } from '../data/deawContent';

const ABOUT_PHOTO = '/assets/aistudio/image_b0b35285.jpeg';

export function AboutSection() {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section
      id="about"
      className="mx-auto max-w-[1160px] scroll-mt-20 px-6 pt-6 pb-20 md:px-8 md:pt-10 md:pb-24"
    >
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="flex flex-col lg:col-span-7">
          <p className="text-[13px] font-medium text-cyan-text">About Me</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.03em] text-ink text-balance">
            Hello, I&apos;m Dody.
          </h2>

          <div className="mt-6 space-y-4 max-w-[60ch] text-[15px] leading-[1.7] text-ink-muted md:text-[16px]">
            <p>
              A U.S.-based technology and business professional with over 10 years of experience in Automation
              Engineering, Sales, and Marketing.
            </p>
            <p>
              My career has given me a strong understanding of technical processes, operational
              efficiency, customer relationships, and business growth.
            </p>
            <p>
              Today, I&apos;m expanding into AI-powered web development, bringing together
              technology, creativity, and business thinking to build modern digital experiences.
            </p>
          </div>

          <div className="mt-8 border-t border-line pt-5">
            <p className="text-[12px] font-medium text-ink-subtle">Core focus areas</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] font-medium text-ink">
              {EXPERTISE_LIST.map((item, idx) => (
                <span key={item} className="inline-flex items-center gap-2.5">
                  <span>{item}</span>
                  {idx < EXPERTISE_LIST.length - 1 && (
                    <span className="text-line-strong" aria-hidden="true">·</span>
                  )}
                </span>
              ))}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 lg:mt-0.5 lg:flex lg:justify-end">
          {!imageFailed && (
            <div className="w-full max-w-[360px] overflow-hidden rounded-xl border border-line bg-surface">
              <div className="aspect-[3/4] w-full">
                <img
                  src={ABOUT_PHOTO}
                  alt="Portrait of Dody in a black zip-up hoodie"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 rounded-xl border border-line bg-band p-7 sm:p-8 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div className="lg:col-span-7">
          <p className="text-[13px] font-medium text-cyan-text">My Mission</p>
          <h3 className="mt-3 font-display text-[clamp(1.5rem,2.4vw,1.9rem)] font-bold leading-[1.18] tracking-[-0.025em] text-ink text-balance">
            Helping businesses work smarter through technology.
          </h3>
          <p className="mt-4 max-w-[60ch] text-[14px] leading-[1.65] text-ink-muted sm:text-[15px]">
            Practical digital solutions designed around real business needs — clear websites,
            useful AI assistants, and simpler day-to-day workflows without unnecessary complexity.
          </p>
        </div>

        <div className="border-t border-line pt-4 text-[13px] text-ink-muted lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <div className="flex items-center justify-between gap-4">
            <span>Approach</span>
            <span className="font-medium text-ink">Business-first, practical AI</span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-4 border-t border-line pt-3">
            <span>Working with</span>
            <span className="font-medium text-ink">Small &amp; medium businesses</span>
          </div>
        </div>
      </div>
    </section>
  );
}
