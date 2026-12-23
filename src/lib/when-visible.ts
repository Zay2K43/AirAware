/** Runs now and then on a timer, and again as soon as the parent comes back to the tab. */
export function keepCurrent(run: () => void, everyMs: number): () => void {
  const onVisibility = () => {
    if (document.visibilityState === "visible") run();
  };
  run();
  const timer = setInterval(run, everyMs);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
