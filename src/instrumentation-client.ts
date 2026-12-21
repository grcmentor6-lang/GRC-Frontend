// Runs before React starts (Next's instrumentation-client convention): uncaught browser errors and unhandled promise
// rejections go to Sentry when NEXT_PUBLIC_SENTRY_DSN is set (lib/report-error.ts). A page that fails to render is
// caught by React before it reaches `window`, so app/global-error.tsx reports that one.
import { reportError } from "@/lib/report-error";

window.addEventListener("error", (e) => reportError(e.error ?? e.message, "window"));
window.addEventListener("unhandledrejection", (e) => reportError(e.reason, "promise"));

// Browser page translation (Chrome's "Translate this page") and some extensions swap text nodes React placed, and React
// then crashes removing or inserting beside a node that is no longer where it left it ("Failed to execute 'removeChild'
// on 'Node'"), taking the whole page down. React's own advice (facebook/react#11538): let those two calls ignore a node
// that has moved, so the page keeps working; the first one per page is still reported, tagged "dom-moved".
let moved = false;
const noteMoved = (what: string) => {
  if (moved) return;
  moved = true;
  reportError(new Error(`${what}: node moved by a translator or extension; ignored`), "dom-moved");
};
const removeChild = Node.prototype.removeChild;
Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
  if (child.parentNode !== this) {
    noteMoved("removeChild");
    return child;
  }
  return removeChild.call(this, child) as T;
};
const insertBefore = Node.prototype.insertBefore;
Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
  if (ref && ref.parentNode !== this) {
    noteMoved("insertBefore");
    return node;
  }
  return insertBefore.call(this, node, ref) as T;
};
