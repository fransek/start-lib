import { DefaultLoading } from "@fransek/start/module/default-loading";
import type { LoadingProps } from "@fransek/start/module/loading";

// Swapped in through `start({ components })` in vite.config.ts, so the example
// exercises a replacement. It wraps the package's own rather than importing
// `Loading`, which would render itself.
export default function Loading(props: LoadingProps) {
  return (
    <div className="flex justify-center p-6" data-testid={props["data-testid"]}>
      <DefaultLoading className={props.className} />
    </div>
  );
}
