import { StampLink } from "@/components/ui/Press";
import { BackHeader } from "@/components/ui/BackHeader";

export default function NotFound() {
  return (
    <>
      <BackHeader href="/" label="Back to Home" />
      <section className="panel mt-6 p-6 text-center">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">404 · Not on the setlist</p>
        <h1 className="mt-2 font-display text-[32px] leading-9 text-ink">Page not found</h1>
        <p className="mt-2 text-[14px] leading-5 text-muted">
          That song or episode couldn’t be found. Try browsing the full catalog instead.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <StampLink
            href="/"
            className="inline-flex h-[46px] items-center justify-center rounded-[14px] border-2 border-ink bg-accent text-[14px] font-semibold text-white shadow-hard-sm transition-colors duration-150 hover:bg-accent-dark active:shadow-none"
          >
            Home
          </StampLink>
          <StampLink
            href="/songs"
            stamp="flat"
            className="inline-flex h-[46px] items-center justify-center rounded-[14px] border-2 border-ink bg-transparent text-[14px] font-semibold text-ink transition-colors duration-150 hover:bg-tint"
          >
            All songs
          </StampLink>
        </div>
      </section>
    </>
  );
}
