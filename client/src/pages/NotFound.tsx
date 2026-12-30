import PortfolioKittySvg from "@/components/PortfolioKittySvg";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#faf9f5] px-6 text-stone-900">
      <div className="w-full max-w-md text-center">
        <PortfolioKittySvg
          stroke="#353b38"
          fill="transparent"
          fillOpacity={0}
          strokeWidth={2.4}
          expression="neutral"
          className="mx-auto h-40 w-40 overflow-visible"
        />
        <h1 className="mt-6 font-serif text-4xl font-medium leading-tight tracking-[-0.03em]">
          This field is empty.
        </h1>
        <p className="mx-auto mt-3 max-w-sm font-mono text-[13px] leading-6 text-stone-700">
          The page you were looking for is not here.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-stone-900 px-4 py-2 font-mono text-[13px] font-semibold text-white transition hover:bg-stone-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] active:scale-[.98]"
        >
          Back to the field
        </Link>
      </div>
    </main>
  );
}
