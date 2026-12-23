/** Whether the computer is set to reduce motion. The CSS looks after itself: see global.css. */
export const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
