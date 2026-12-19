import { useEffect, useRef } from "react";

export function usePolling(fn, interval = 30000) {
  const fnRef = useRef(fn);
  const runningRef = useRef(false);
  useEffect(() => { fnRef.current = fn; }, [fn]);

  useEffect(() => {
    const tick = async () => {
      if (document.hidden || runningRef.current) return;
      runningRef.current = true;
      try { await fnRef.current(); } finally { runningRef.current = false; }
    };
    const id = setInterval(tick, interval);
    return () => clearInterval(id);
  }, [interval]);
}
