import type { ReactNode } from "react";

type Props = {
  title: string;
  /** Quiet count on the right: a bold number plus a muted label, baseline-aligned with the title. */
  count?: { value: number; label: string };
  /** Replaces the count, e.g. the "Back to today" chip. Switches to centred alignment. */
  action?: ReactNode;
  id?: string;
};

export function SectionHeader({ title, count, action, id }: Props) {
  return (
    <div
      className={`mb-4 flex justify-between gap-3 ${action !== undefined ? "min-h-7 items-center" : "items-baseline"}`}
    >
      <h2 id={id} className="font-display text-[24px] leading-7 tracking-[-0.01em]">
        {title}
      </h2>
      {count && (
        <span className="flex-none whitespace-nowrap text-[14px] font-medium leading-5 text-muted">
          <b className="font-semibold tabular-nums text-ink">{count.value}</b> {count.label}
        </span>
      )}
      {action}
    </div>
  );
}
