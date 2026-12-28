
"use client";

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    if (
      !("serviceWorker" in navigator) ||
      !window.isSecureContext
    ) {
      return;
    }

    navigator.serviceWorker
      .register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      })
      .then((registration) => {
        console.info(
          "Velora PWA registered:",
          registration.scope
        );
      })
      .catch((error) => {
        console.warn(
          "Velora PWA registration failed:",
          error
        );
      });
  }, []);

  return null;
}
