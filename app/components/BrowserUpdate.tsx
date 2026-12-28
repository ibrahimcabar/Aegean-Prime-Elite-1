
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
        (function () {
          var supported = ["en", "tr", "de", "ru", "ar"];
          var selectedLanguage = "${safeLanguage}";

          try {
            var pathLanguage = window.location.pathname
              .split("/")[1]
              .toLowerCase();

            var savedLanguage = localStorage.getItem(
              "aegean-language"
            );

            if (supported.indexOf(pathLanguage) !== -1) {
              selectedLanguage = pathLanguage;
            } else if (
              supported.indexOf(savedLanguage) !== -1
            ) {
              selectedLanguage = savedLanguage;
            }
          } catch (error) {
            // Use server language as fallback.
          }

          window.$buoop = {
            l: selectedLanguage,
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

          function loadBrowserUpdate() {
            if (
              document.getElementById("velora-bu-script")
            ) {
              return;
            }

            var script = document.createElement("script");
            script.id = "velora-bu-script";
            script.src =
              "https://browser-update.org/update.min.js";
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
