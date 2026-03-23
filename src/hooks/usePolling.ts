import { useEffect, useRef } from "react";

export function usePolling(
  fn: () => void,
  intervalMs: number,
  active = true
) {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    if (!active) return;

    const tick = () => {
      if (document.visibilityState === "visible") {
        fnRef.current();
      }
    };

    const id = setInterval(tick, intervalMs);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        fnRef.current();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [intervalMs, active]);
}