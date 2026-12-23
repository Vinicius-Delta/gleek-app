import { ViewTransition } from "react";
import { Sleeve } from "@/components/ui/Sleeve";

type Props = React.ComponentProps<typeof Sleeve> & {
  slug: string;
  /**
   * Whether this sleeve owns the `sleeve-<slug>` view-transition name. Two live elements with the same
   * name abort the whole transition, so callers that can render a song more than once must pass false
   * for every duplicate.
   */
  claim?: boolean;
};

/** Sleeve that morphs into the matching sleeve on the next route (React `<ViewTransition>` shared element). */
export function MorphSleeve({ slug, claim = true, ...sleeve }: Props) {
  if (!claim) return <Sleeve {...sleeve} />;
  return (
    <ViewTransition name={`sleeve-${slug}`} share="sleeve-morph" default="none">
      <Sleeve {...sleeve} />
    </ViewTransition>
  );
}
