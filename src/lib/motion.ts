export function applyMotionPreference(reduceMotion: boolean): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.reduceMotion = reduceMotion ? "true" : "false";
  document.documentElement.classList.toggle("reduce-motion", reduceMotion);
}
