export type CookieConsentChoice = "accepted" | "essential" | null;

const CONSENT_STORAGE_KEY = "canestep_cookie_consent_v1";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function getStoredCookieConsent(): CookieConsentChoice {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === "accepted" || val === "essential") return val;
  } catch {
    // Ignore storage restriction
  }
  return null;
}

export function setStoredCookieConsent(choice: "accepted" | "essential"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Ignore storage restriction
  }
  if (choice === "accepted") {
    initGa4IfConsented();
  }
}

export function syncHeadSeoMetadata(pathname: string, title: string, description: string): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;

  document.title = title;

  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const canonicalUrl = `${window.location.origin}${cleanPath}`;
  const ogImageUrl = `${window.location.origin}/og-canestep.jpg`;

  const setMeta = (selector: string, attrName: "name" | "property", attrVal: string, content: string) => {
    let el = document.head.querySelector(selector) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };

  let canonicalLink = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement("link");
    canonicalLink.setAttribute("rel", "canonical");
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute("href", canonicalUrl);

  setMeta('meta[name="description"]', "name", "description", description);
  setMeta('meta[property="og:title"]', "property", "og:title", title);
  setMeta('meta[property="og:description"]', "property", "og:description", description);
  setMeta('meta[property="og:url"]', "property", "og:url", canonicalUrl);
  setMeta('meta[property="og:image"]', "property", "og:image", ogImageUrl);
  setMeta('meta[name="twitter:title"]', "name", "twitter:title", title);
  setMeta('meta[name="twitter:description"]', "name", "twitter:description", description);
  setMeta('meta[name="twitter:image"]', "name", "twitter:image", ogImageUrl);

  const gscToken = (import.meta.env.VITE_GSC_VERIFICATION as string | undefined)?.trim();
  if (gscToken) {
    setMeta('meta[name="google-site-verification"]', "name", "google-site-verification", gscToken);
  }

  const bingToken = (import.meta.env.VITE_BING_VERIFICATION as string | undefined)?.trim();
  if (bingToken) {
    setMeta('meta[name="msvalidate.01"]', "name", "msvalidate.01", bingToken);
  }
}

export function initGa4IfConsented(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  const measurementId = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim();
  if (!measurementId || !/^G-[A-Z0-9]+$/i.test(measurementId)) return false;
  if (getStoredCookieConsent() !== "accepted") return false;

  if (!window.gtag) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      anonymize_ip: true,
      page_path: window.location.pathname,
    });

    const scriptId = "canestep-ga4-gtag";
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
      document.head.appendChild(script);
    }
  }
  return true;
}

export function trackConversion(
  eventName: "contact_form_submitted" | "speak_readings" | "locate_area_map" | "esp32_connected",
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;
  if (getStoredCookieConsent() !== "accepted") return;

  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, {
      event_category: "canestep_conversion",
      ...params,
    });
  }
}
