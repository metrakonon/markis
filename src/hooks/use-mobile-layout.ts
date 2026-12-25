import { useSyncExternalStore } from "react";
import { isMobileLayout, mobileLayoutQuery } from "../features/layout/mobile-layout";

const subscribeToLayout = (notify: () => void) => {
  const media = window.matchMedia(mobileLayoutQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

export function useMobileLayout() {
  return useSyncExternalStore(subscribeToLayout, isMobileLayout);
}
