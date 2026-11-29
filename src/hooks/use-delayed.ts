"use client";
import { useEffect, useState } from "react";

/** True only after `flag` has been continuously true for `ms`. Prevents skeletons from flashing on fast responses. */
export function useDelayed(flag: boolean, ms = 160) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!flag) { const id = setTimeout(() => setOn(false), 0); return () => clearTimeout(id); }
    const id = setTimeout(() => setOn(true), ms);
    return () => clearTimeout(id);
  }, [flag, ms]);
  return flag && on;
}
