import { useEffect } from "react";
let pending = false;
export function release() {
  pending = false;
}
export function ask(message: string) {
  return new Promise<boolean>((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-label", "Confirm action");
    const text = document.createElement("p");
    text.textContent = message;
    const row = document.createElement("div");
    row.className = "row";
    const cancel = document.createElement("button"),
      yes = document.createElement("button");
    cancel.textContent = "Cancel";
    yes.textContent = "Confirm";
    yes.className = "primary";
    cancel.onclick = () => dialog.close("cancel");
    yes.onclick = () => dialog.close("yes");
    row.append(cancel, yes);
    dialog.append(text, row);
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === "yes");
    };
    document.body.append(dialog);
    dialog.showModal();
  });
}
export async function allowLeave() {
  if (!pending) return true;
  if (
    !(await ask(
      "Leave this page? Unsaved changes and temporary practice responses will be lost.",
    ))
  )
    return false;
  release();
  return true;
}
export function useGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    pending = true;
    function warn(e: BeforeUnloadEvent) {
      if (pending) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    async function follow(e: MouseEvent) {
      if (!pending || !(e.target instanceof Element) || e.metaKey || e.ctrlKey)
        return;
      const link = e.target.closest<HTMLAnchorElement>(
        "a[href]:not([download])",
      );
      if (!link) return;
      e.preventDefault();
      if (await allowLeave()) location.assign(link.href);
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", follow, true);
    return () => {
      release();
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", follow, true);
    };
  }, [dirty]);
}
