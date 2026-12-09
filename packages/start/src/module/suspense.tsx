import type { SuspenseProps } from "react";
import { Suspense as ReactSuspense } from "react";
import Loading from "./loading";

export function Suspense(props: SuspenseProps) {
  return <ReactSuspense fallback={<Loading />} {...props} />;
}
