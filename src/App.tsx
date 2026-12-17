/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as React from "react";
import { MotionConfig } from "motion/react";
import CloudLedgeHero from "./components/ui/cloud-ledge-hero";
import { AccessibilityBar, type ContrastMode, type TextScaleOption } from "./components/AccessibilityBar";
import { DeviceLocationMap } from "./components/DeviceLocationMap";
import { Esp32SensorRows } from "./components/Esp32SensorRows";
import { CaneAnatomyExplorer } from "./components/CaneAnatomyExplorer";
import { CaregiverSupportSection } from "./components/CaregiverSupportSection";
import { ContactSupportSection } from "./components/ContactSupportSection";
import { CookieConsentBanner } from "./components/CookieConsentBanner";
import { PrivacyPolicyView } from "./components/PrivacyPolicyView";
import { NotFoundView } from "./components/NotFoundView";
import { speakText, stopSpeech } from "./utils/audioCue";
import {
  getStoredCookieConsent,
  initGa4IfConsented,
  setStoredCookieConsent,
  syncHeadSeoMetadata,
  type CookieConsentChoice,
} from "./utils/analytics";

const FULL_GUIDE_SUMMARY =
  "Welcome to Canestep Calmstep. Built for older adults living with low vision or blindness, Canestep pairs an ergonomic weight-bearing palm cradle with warm amber path lighting and live ESP32 obstacle, water, and tilt sensors. View your immediate walking area on the map, monitor live sensor telemetry, or contact our team.";

export default function App() {
  const [pathname, setPathname] = React.useState<string>(() =>
    typeof window !== "undefined" ? window.location.pathname || "/" : "/"
  );
  const [textScale, setTextScale] = React.useState<TextScaleOption>(1);
  const [contrastMode, setContrastMode] = React.useState<ContrastMode>("midnight");
  const [reducedMotion, setReducedMotion] = React.useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const [cookieConsent, setCookieConsent] = React.useState<CookieConsentChoice>(() => getStoredCookieConsent());

  React.useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || "/");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  React.useEffect(() => {
    document.documentElement.style.setProperty("--cs-scale", String(textScale));
  }, [textScale]);

  React.useEffect(() => {
    document.documentElement.setAttribute("data-contrast", contrastMode);
  }, [contrastMode]);

  React.useEffect(() => {
    return () => stopSpeech();
  }, []);

  const normalizedPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const isPrivacyRoute = normalizedPath === "/privacy";
  const isContactRoute = normalizedPath === "/contact";
  const isHomeOrContact = normalizedPath === "/" || isContactRoute;

  // Dynamic SEO title, meta description, canonical URL, and verification tags per route
  React.useEffect(() => {
    if (isPrivacyRoute) {
      syncHeadSeoMetadata(
        "/privacy",
        "Privacy & Cookies | Canestep — Calmstep Walking Canes",
        "Review how Canestep protects device location, live ESP32 sensor readings, accessibility preferences, and optional Google Analytics 4 consent."
      );
    } else if (isContactRoute) {
      syncHeadSeoMetadata(
        "/contact",
        "Contact Support | Canestep — Calmstep Walking Canes",
        "Reach Canestep support for walking cane sizing, caregiver assistance, or ESP32 Wi-Fi sensor troubleshooting."
      );
    } else if (isHomeOrContact) {
      syncHeadSeoMetadata(
        "/",
        "Canestep — Calmstep Smart Supportive Walking Canes",
        "Explore Canestep Calmstep supportive walking canes with live ESP32 obstacle, water, and tilt sensors, warm path light, and audio guidance for low-vision walking."
      );
    } else {
      syncHeadSeoMetadata(
        normalizedPath,
        "Page Not Found (404) | Canestep — Calmstep",
        "The requested Canestep page could not be found. Return home for your walking area map and live ESP32 cane telemetry."
      );
    }
    initGa4IfConsented();
  }, [isPrivacyRoute, isContactRoute, isHomeOrContact, normalizedPath]);

  React.useEffect(() => {
    if (isContactRoute) {
      const el = document.getElementById("contact");
      el?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    }
  }, [isContactRoute, reducedMotion]);

  const navigate = React.useCallback(
    (targetPath: string, hashId?: string) => {
      if (typeof window !== "undefined" && window.location.pathname !== targetPath) {
        window.history.pushState({}, "", targetPath);
        setPathname(targetPath);
      }
      if (hashId) {
        window.setTimeout(() => {
          const el = document.getElementById(hashId);
          el?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
        }, 40);
      } else {
        window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      }
    },
    [reducedMotion]
  );

  const handleSpeak = React.useCallback((text: string) => {
    speakText(text, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }, []);

  const handleToggleSpeakAll = React.useCallback(() => {
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
    } else {
      handleSpeak(FULL_GUIDE_SUMMARY);
    }
  }, [isSpeaking, handleSpeak]);

  const handleConsentChange = React.useCallback((choice: "accepted" | "essential") => {
    setStoredCookieConsent(choice);
    setCookieConsent(choice);
  }, []);

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <div
        className="min-h-screen transition-colors duration-200 flex flex-col"
        style={{
          backgroundColor: "var(--cs-bg)",
          color: "var(--cs-ink)",
        }}
      >
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        {/* Clean 3-Zone Top Bar */}
        <header
          className="px-4 sm:px-8 py-4 border-b"
          style={{
            backgroundColor: "var(--cs-bg)",
            borderColor: "var(--cs-border)",
          }}
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate("/");
              }}
              className="font-display italic text-2xl tracking-tight whitespace-nowrap shrink-0"
              style={{ color: "var(--cs-ink)" }}
            >
              Canestep
            </a>

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8 text-sm font-medium">
              <a
                href="/#top"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/", "top");
                }}
                className="hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-2"
                style={{ color: "var(--cs-soft)" }}
              >
                Overview
              </a>
              <a
                href="/#area-map"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/", "area-map");
                }}
                className="hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-2"
                style={{ color: "var(--cs-soft)" }}
              >
                Area Map
              </a>
              <a
                href="/#live-sensors"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/", "live-sensors");
                }}
                className="hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-2"
                style={{ color: "var(--cs-soft)" }}
              >
                Live Sensors
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/contact", "contact");
                }}
                className="hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-2"
                style={{ color: "var(--cs-soft)" }}
              >
                Contact
              </a>
            </nav>

            <div className="shrink-0">
              <a
                href="/#interactive-cane"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/", "interactive-cane");
                }}
                className="cs-btn-primary !min-h-[44px] !py-2 !px-6 text-sm"
              >
                Explore Cane
              </a>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1">
          {isPrivacyRoute ? (
            <PrivacyPolicyView
              consent={cookieConsent}
              onChangeConsent={handleConsentChange}
              onGoHome={() => navigate("/")}
              onSpeak={handleSpeak}
            />
          ) : !isHomeOrContact ? (
            <NotFoundView pathname={normalizedPath} onGoHome={() => navigate("/")} onSpeak={handleSpeak} />
          ) : (
            <>
              <div id="top">
                <CloudLedgeHero
                  eyebrow="Canestep, guiding every mile"
                  word="Calmstep"
                  blurb="Supportive walking canes with warm path lighting and quiet curb alerts for older adults living with low vision."
                  ctaLabel="Explore Canestep"
                  ctaHref="#interactive-cane"
                  name="Canestep"
                  height="min(86svh, 800px)"
                  reducedMotion={reducedMotion}
                />
              </div>

              <div id="accessibility-bar">
                <AccessibilityBar
                  isSpeaking={isSpeaking}
                  onToggleSpeakAll={handleToggleSpeakAll}
                  textScale={textScale}
                  onChangeTextScale={setTextScale}
                  contrastMode={contrastMode}
                  onToggleContrast={() => setContrastMode((m) => (m === "midnight" ? "high" : "midnight"))}
                  reducedMotion={reducedMotion}
                  onToggleReducedMotion={() => setReducedMotion((r) => !r)}
                />
              </div>

              <DeviceLocationMap onSpeak={handleSpeak} />

              <Esp32SensorRows onSpeak={handleSpeak} reducedMotion={reducedMotion} />

              <CaneAnatomyExplorer onSpeak={handleSpeak} reducedMotion={reducedMotion} />

              <CaregiverSupportSection onSpeak={handleSpeak} />

              <ContactSupportSection onSpeak={handleSpeak} />
            </>
          )}
        </main>

        <footer
          className="border-t px-4 sm:px-8 py-12"
          style={{
            backgroundColor: "var(--cs-bg)",
            borderColor: "var(--cs-border)",
          }}
        >
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <span className="font-display italic text-xl" style={{ color: "var(--cs-ink)" }}>
                Canestep
              </span>
              <p className="text-sm mt-2" style={{ color: "var(--cs-muted)" }}>
                Accessible mobility &amp; low-vision walking support.
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-sm" style={{ color: "var(--cs-soft)" }}>
              <a
                href="/#top"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/", "top");
                }}
                className="hover:underline underline-offset-4 py-1"
              >
                Overview
              </a>
              <a
                href="/#area-map"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/", "area-map");
                }}
                className="hover:underline underline-offset-4 py-1"
              >
                Area Map
              </a>
              <a
                href="/#live-sensors"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/", "live-sensors");
                }}
                className="hover:underline underline-offset-4 py-1"
              >
                Live Sensors
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/contact", "contact");
                }}
                className="hover:underline underline-offset-4 py-1"
              >
                Contact
              </a>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/privacy");
                }}
                className="hover:underline underline-offset-4 py-1"
              >
                Privacy &amp; Cookies
              </a>
              <button
                type="button"
                onClick={() => setCookieConsent(null)}
                className="hover:underline underline-offset-4 py-1 cursor-pointer"
                style={{ color: "var(--cs-accent)" }}
              >
                Cookie settings
              </button>
            </nav>
          </div>
        </footer>

        <CookieConsentBanner
          consent={cookieConsent}
          onAcceptAll={() => handleConsentChange("accepted")}
          onEssentialOnly={() => handleConsentChange("essential")}
          onOpenPrivacy={() => navigate("/privacy")}
          onSpeak={handleSpeak}
        />
      </div>
    </MotionConfig>
  );
}
