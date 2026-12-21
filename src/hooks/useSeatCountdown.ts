// src/hooks/useSeatCountdown.ts
import { useEffect, useRef, useState } from "react";

/**
 * Seconds left until `deadlineMs` (epoch ms). Counting against a fixed deadline,
 * not decrementing a counter, keeps it correct when a background tab throttles
 * timers. `onExpire` fires once per deadline.
 */
export function useSeatCountdown(deadlineMs: number | null, onExpire?: () => void): number {
  const [now, setNow] = useState(() => Date.now());
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (deadlineMs === null) return;
    let fired = false;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (!fired && current >= deadlineMs) {
        fired = true;
        window.clearInterval(id);
        onExpireRef.current?.();
      }
    };
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [deadlineMs]);

  if (deadlineMs === null) return 0;
  return Math.max(0, Math.ceil((deadlineMs - now) / 1000));
}
