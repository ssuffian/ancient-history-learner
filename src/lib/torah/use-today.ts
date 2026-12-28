"use client";

import { useSyncExternalStore } from "react";
import { today } from "./calendar";

const never = () => () => {};

/** Today for the reader. The page is built ahead of time, so it starts from the day it was built. */
export const useToday = (built: string) => useSyncExternalStore(never, () => today(), () => built);
