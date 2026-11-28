import { ComponentProps, Suspense, lazy } from "solid-js";

import type { TextEditor2 as Editor } from "./TextEditor2";

// The editor (CodeMirror, ~500 KB) is only needed once a message box or a
// text field is on screen, so it isn't part of the app's first download.
const LoadedTextEditor2 = lazy(() =>
  import("./TextEditor2").then((module) => ({ default: module.TextEditor2 })),
);

/**
 * TextEditor2, downloaded the first time one is shown. Its own Suspense keeps
 * the wait to the editor itself instead of blanking the page around it.
 */
export function TextEditor2(props: ComponentProps<typeof Editor>) {
  return (
    <Suspense>
      <LoadedTextEditor2 {...props} />
    </Suspense>
  );
}
