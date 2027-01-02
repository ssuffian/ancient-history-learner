import { cache } from "react";

/** Locks plain data all the way down. Every page shares it, so no page may change it. */
function lock<T>(x: T): T {
  if (x instanceof Map) x.forEach(lock);
  else if (Array.isArray(x) || (x && typeof x === "object" && Object.getPrototypeOf(x) === Object.prototype)) {
    if (!Object.isFrozen(x)) { Object.freeze(x); Object.values(x as object).forEach(lock); }
  }
  return x;
}

/**
 * Loads something once. A build makes thousands of pages from the same content, so each
 * build worker keeps what it has loaded. While you edit, it is loaded again for each request.
 */
export function once<A extends string[], T>(load: (...args: A) => Promise<T>): (...args: A) => Promise<T> {
  if (process.env.NODE_ENV !== "production") return cache(load);
  const kept = new Map<string, Promise<T>>();
  return (...args) => {
    const key = args.join("\n");
    let p = kept.get(key);
    if (!p) kept.set(key, (p = load(...args).then(lock)));
    return p;
  };
}
