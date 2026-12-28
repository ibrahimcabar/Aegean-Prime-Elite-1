
import Script from "next/script";

type BrowserUpdateProps = {
  language: string;
};

export default function BrowserUpdate({
  language,
}: BrowserUpdateProps) {
  const supportedLanguages = [
    "en",
    "tr",
    "de",
    "ru",
    "ar",
  ];

  const safeLanguage = supportedLanguages.includes(
    language
  )
    ? language
    : "en";

  return (
    <Script
      id="velora-browser-update"
      strategy="beforeInteractive"
    >
      {`
        window.$buoop = {
          api: 2026.12,
          l: "${safeLanguage}",
          reminder: 24,
          reminderClosed: 168,
          insecure: true,
          unsupported: true,
          mobile: true,
          style: "top",
          noclose: false,
          newwindow: true,
          test: false
        };

        (function () {
          function loadBrowserUpdate() {
            if (document.getElementById("velora-bu-script")) {
              return;
            }

            var script = document.createElement("script");
            script.id = "velora-bu-script";
            script.src = "https://browser-update.org/update.min.js";
            script.async = true;
            document.body.appendChild(script);
          }

          if (document.readyState === "loading") {
            document.addEventListener(
              "DOMContentLoaded",
              loadBrowserUpdate,
              false
            );
          } else {
            loadBrowserUpdate();
          }
        })();
      `}
    </Script>
  );
}
