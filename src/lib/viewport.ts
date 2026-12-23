import type { Viewport } from "next";

export const siteViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
  // Matches the navy header, so the phone's status bar does too.
  themeColor: "#0e2a3b",
};
