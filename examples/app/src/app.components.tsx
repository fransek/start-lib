import { defineComponents } from "@fransek/start/app/components";
import { DefaultLoading } from "@fransek/start/module/default-loading";
import type { LoadingProps } from "@fransek/start/module/loading";

// Replaces the package's `Loading`, so the example exercises a replacement. It
// wraps the package's own rather than importing `Loading`, which would render
// itself.
function Loading(props: LoadingProps) {
  return (
    <div className="flex justify-center p-6" data-testid={props["data-testid"]}>
      <DefaultLoading className={props.className} />
    </div>
  );
}

export default defineComponents({ Loading });
