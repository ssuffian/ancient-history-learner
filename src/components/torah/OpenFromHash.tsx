"use client";

import { useEffect } from "react";

/** Opens the <details> that the address points to, as in /followers#peter. */
export function OpenFromHash() {
  useEffect(() => {
    const open = () => {
      const at = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      if (!(at instanceof HTMLDetailsElement)) return;
      at.open = true;
      at.scrollIntoView?.({ block: "start" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
