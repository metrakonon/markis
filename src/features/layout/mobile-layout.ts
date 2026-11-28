export const mobileLayoutQuery = "(max-width: 767px), (pointer: coarse) and (max-width: 950px)";

export function isMobileLayout() {
  return window.matchMedia(mobileLayoutQuery).matches;
}
