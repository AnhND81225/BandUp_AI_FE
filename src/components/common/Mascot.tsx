import { lazy, Suspense } from "react";
import type { ComponentProps } from "react";
const Model = lazy(() => import("./Mascot3D").then((m) => ({ default: m.Mascot3D })));
export function Mascot(props: ComponentProps<typeof Model>) {
  return (
    <Suspense
      fallback={
        <img
          alt=""
          className={props.className + " object-contain"}
          src="/study/bandup_mascot_cutout.png"
        />
      }
    >
      <Model {...props} />
    </Suspense>
  );
}
