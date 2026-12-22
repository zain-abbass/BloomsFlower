import type { ReactNode } from 'react';

interface PageIntroProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function PageIntro({ eyebrow, title, description, action }: PageIntroProps) {
  return (
    <section className="border-b border-[#DEDAD0] bg-[#F7F4EC]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 bf-hero-enter">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium mb-3">
              {eyebrow}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[#292B26] leading-[1.08]">
              {title}
            </h1>
            <p className="mt-5 text-[15px] sm:text-base text-[#5C5E56] leading-relaxed max-w-xl">
              {description}
            </p>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      </div>
    </section>
  );
}
