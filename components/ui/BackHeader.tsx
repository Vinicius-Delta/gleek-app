import Link from "next/link";
import { StampLink } from "@/components/ui/Press";
import { Wordmark } from "@/components/ui/Wordmark";

type Props = {
  href: string;
  label: string;
};

/** Compact sub-page header with back navigation and small gleek wordmark. */
export function BackHeader({ href, label }: Props) {
  return (
    <header className="flex h-[56px] items-center justify-between gap-3">
      <StampLink
        href={href}
        transitionTypes={["nav-back"]}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-ink bg-panel px-3.5 text-[13px] font-semibold text-ink shadow-hard-sm transition-colors duration-150 hover:bg-tint active:shadow-none"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
        {label}
      </StampLink>
      <Link href="/" aria-label="gleek home" className="leading-none">
        <Wordmark className="!text-[34px] !leading-[34px]" />
      </Link>
    </header>
  );
}
