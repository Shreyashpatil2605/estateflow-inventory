"use client";

import { useEffect, useRef } from "react";

/**
 * Runs a silent background refresh callback on an interval (default 10s)
 * when the browser tab is visible, and immediately on window focus/visibility restore.
 */
export function useLivePolling(
  callback: () => Promise<void> | void,
  intervalMs = 10000
) {
  const callbackRef = useRef(callback);
  const inFlightRef = useRef(false);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    async function trigger() {
      if (inFlightRef.current) return;
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      inFlightRef.current = true;
      try {
        await callbackRef.current();
      } finally {
        inFlightRef.current = false;
      }
    }

    const timer = window.setInterval(() => {
      void trigger();
    }, intervalMs);

    function onFocusOrVisible() {
      if (document.visibilityState === "visible") {
        void trigger();
      }
    }

    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [intervalMs]);
}
