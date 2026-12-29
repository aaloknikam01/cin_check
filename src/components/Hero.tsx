import { Building2 } from 'lucide-react';

export function Hero() {
  return (
    <div>
      <h1 className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-5xl">
        Know what a company number means.
      </h1>
      <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-pretty sm:mt-5 sm:text-lg">
        Decode Indian CINs and LLPINs in seconds. Understand their registration state, incorporation
        year and company classification — all in one place.
      </p>
      <p className="mt-4 sm:mt-6 flex items-center gap-2 text-sm font-medium text-ink">
        <Building2 aria-hidden className="size-4 text-accent" />
        Built for Indian corporate research.
      </p>
    </div>
  );
}
