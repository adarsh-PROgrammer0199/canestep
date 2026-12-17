/// <reference types="google.maps" />
import * as React from "react";
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMapsLibrary,
  type MapCameraChangedEvent,
  type MapCameraProps,
} from "@vis.gl/react-google-maps";
import { Maximize2, Minimize2, Crosshair, Volume2, Search } from "lucide-react";
import { trackConversion } from "../utils/analytics";

interface DeviceLocationMapProps {
  onSpeak: (text: string) => void;
}

type GeoStatus = "locating" | "gps" | "default" | "network" | "manual" | "denied";

const FALLBACK_CAMERA: MapCameraProps = {
  center: { lat: 20, lng: 0 },
  zoom: 2,
};

function PlaceSearchInput({
  onSelectLocation,
}: {
  onSelectLocation: (loc: { lat: number; lng: number; label: string }) => void;
}) {
  const placesLib = useMapsLibrary("places");
  const [query, setQuery] = React.useState("");
  const [suggestions, setSuggestions] = React.useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);

  const sessionTokenRef = React.useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!placesLib) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      lastFetchedKeyRef.current = null;
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    if (lastFetchedKeyRef.current === trimmed) return;
    let cancelled = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = trimmed;
      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }
      setIsSearching(true);
      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
      })
        .then((res: { suggestions: google.maps.places.AutocompleteSuggestion[] }) => {
          if (cancelled) return;
          setSuggestions(res.suggestions ?? []);
          setIsSearching(false);
        })
        .catch(() => {
          if (cancelled) return;
          setSuggestions([]);
          setIsSearching(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [placesLib, query]);

  const handleChoose = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    if (!suggestion.placePrediction) return;
    const place = suggestion.placePrediction.toPlace();
    try {
      await place.fetchFields({ fields: ["displayName", "formattedAddress", "location"] });
      const loc = place.location;
      if (loc) {
        onSelectLocation({
          lat: loc.lat(),
          lng: loc.lng(),
          label: place.formattedAddress || place.displayName || suggestion.placePrediction.text.text,
        });
      }
      setQuery("");
      setSuggestions([]);
      sessionTokenRef.current = null;
      lastFetchedKeyRef.current = null;
    } catch {
      // Ignore single selection error cleanly
    }
  };

  return (
    <div className="relative">
      <label htmlFor="area-search-input" className="sr-only">
        Search your street, neighborhood, or city
      </label>
      <div className="relative flex items-center">
        <Search className="w-4 h-4 absolute left-3.5 pointer-events-none" style={{ color: "var(--cs-muted)" }} aria-hidden="true" />
        <input
          id="area-search-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Or type your street / city to center map..."
          className="w-full pl-10 pr-4 py-3 min-h-[48px] rounded-xl border text-sm"
          style={{
            backgroundColor: "var(--cs-bg)",
            borderColor: "var(--cs-border)",
            color: "var(--cs-ink)",
          }}
        />
      </div>

      {isSearching && (
        <div className="mt-2 text-xs" style={{ color: "var(--cs-muted)" }}>
          Searching places...
        </div>
      )}

      {suggestions.length > 0 && (
        <ul
          className="mt-2 rounded-xl border divide-y overflow-hidden"
          style={{
            backgroundColor: "var(--cs-surface)",
            borderColor: "var(--cs-border)",
          }}
        >
          {suggestions.slice(0, 4).map((s) => {
            const pred = s.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text} style={{ borderColor: "var(--cs-border)" }}>
                <button
                  type="button"
                  onClick={() => void handleChoose(s)}
                  className="w-full text-left px-4 py-3 text-sm hover:opacity-90 cursor-pointer transition-colors"
                  style={{ color: "var(--cs-ink)" }}
                >
                  {pred.text.text}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function MapCanvas({
  camera,
  onCameraChanged,
  devicePos,
  enlarged,
  onToggleEnlarge,
}: {
  camera: MapCameraProps;
  onCameraChanged: (ev: MapCameraChangedEvent) => void;
  devicePos: { lat: number; lng: number; label: string } | null;
  enlarged: boolean;
  onToggleEnlarge: () => void;
}) {
  const isLoaded = useApiIsLoaded();
  const status = useApiLoadingStatus();

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
        style={{ backgroundColor: "var(--cs-bg)", color: "var(--cs-soft)" }}
        role="alert"
      >
        <p className="text-base font-semibold" style={{ color: "var(--cs-ink)" }}>
          Unable to load Google Maps
        </p>
        <p className="text-sm mt-2 max-w-md">
          Please verify that Maps JavaScript API is enabled for your API key in Google Cloud Console.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      {!isLoaded && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center text-sm font-medium"
          style={{ backgroundColor: "var(--cs-bg)", color: "var(--cs-soft)" }}
        >
          Loading map...
        </div>
      )}

      <GoogleMap
        {...camera}
        mapId="DEMO_MAP_ID"
        onCameraChanged={onCameraChanged}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={enlarged}
        fullscreenControl={false}
        internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
        style={{ width: "100%", height: "100%" }}
      >
        {devicePos ? (
          <AdvancedMarker position={{ lat: devicePos.lat, lng: devicePos.lng }} title={devicePos.label}>
            <Pin background="#ffd9a6" borderColor="#0e1526" glyphColor="#0e1526" scale={enlarged ? 1.25 : 1.05} />
          </AdvancedMarker>
        ) : null}
      </GoogleMap>

      {/* Enlarge / Minimize option positioned directly on the map */}
      <button
        type="button"
        onClick={onToggleEnlarge}
        aria-label={enlarged ? "Minimize map" : "Enlarge map"}
        className="absolute top-3 right-3 z-20 inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl border text-xs sm:text-sm font-bold shadow-lg cursor-pointer transition-transform active:scale-95"
        style={{
          backgroundColor: "rgba(14, 21, 38, 0.92)",
          borderColor: "#ffd9a6",
          color: "#efe7d8",
        }}
      >
        {enlarged ? (
          <>
            <Minimize2 className="w-4 h-4 text-[#ffd9a6]" aria-hidden="true" />
            Minimize map
          </>
        ) : (
          <>
            <Maximize2 className="w-4 h-4 text-[#ffd9a6]" aria-hidden="true" />
            Enlarge map
          </>
        )}
      </button>
    </div>
  );
}

function DeviceLocationMapInner({
  onSpeak,
  apiKey,
}: {
  onSpeak: (text: string) => void;
  apiKey: string;
}) {
  const placesLib = useMapsLibrary("places");

  const [geoStatus, setGeoStatus] = React.useState<GeoStatus>("locating");
  const [geoMessage, setGeoMessage] = React.useState<string>("Checking current device area...");
  const [devicePos, setDevicePos] = React.useState<{ lat: number; lng: number; label: string } | null>(null);
  const [camera, setCamera] = React.useState<MapCameraProps>(FALLBACK_CAMERA);
  const [enlarged, setEnlarged] = React.useState(false);

  const [pendingDavDefault, setPendingDavDefault] = React.useState<{
    bias: { lat: number; lng: number; accuracyKm: string | null } | null;
    reasonMessage: string;
  } | null>(null);
  const initialLocateRef = React.useRef(false);

  const fallbackToDavGround = React.useCallback(
    async (reasonMessage: string) => {
      let bias: { lat: number; lng: number; accuracyKm: string | null } | null = null;

      try {
        const res = await fetch(`https://www.googleapis.com/geolocation/v1/geolocate?key=${encodeURIComponent(apiKey)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ considerIp: true }),
        });
        if (res.ok) {
          const data = (await res.json()) as { location?: { lat: number; lng: number }; accuracy?: number };
          if (data.location && typeof data.location.lat === "number" && typeof data.location.lng === "number") {
            bias = {
              lat: data.location.lat,
              lng: data.location.lng,
              accuracyKm: data.accuracy ? (data.accuracy / 1000).toFixed(1) : null,
            };
          }
        }
      } catch {
        // Proceed without IP bias if Geolocation API is unavailable
      }

      setGeoMessage("Device GPS unavailable. Centering on DAV ground nearby...");
      setPendingDavDefault({ bias, reasonMessage });
    },
    [apiKey]
  );

  // Resolve "DAV ground" via Places SearchByText once Places library is ready
  React.useEffect(() => {
    if (!pendingDavDefault || !placesLib) return;

    let cancelled = false;
    const { bias, reasonMessage } = pendingDavDefault;
    setPendingDavDefault(null);

    const resolveDefaultPlace = async () => {
      try {
        const res = await placesLib.Place.searchByText({
          textQuery: "DAV ground",
          fields: ["displayName", "formattedAddress", "location"],
          maxResultCount: 1,
          ...(bias
            ? {
                locationBias: {
                  center: { lat: bias.lat, lng: bias.lng },
                  radius: 50000,
                },
              }
            : {}),
        });

        if (cancelled) return;
        const firstPlace = res.places?.[0];
        const loc = firstPlace?.location;

        if (loc) {
          const lat = loc.lat();
          const lng = loc.lng();
          const name = firstPlace.displayName || "DAV ground";
          const addr = firstPlace.formattedAddress;
          setDevicePos({
            lat,
            lng,
            label: addr ? `${name} (${addr})` : name,
          });
          setCamera({ center: { lat, lng }, zoom: 16 });
          setGeoStatus("default");
          setGeoMessage(`Default location: ${name}${addr ? ` · ${addr}` : ""}`);
          return;
        }
      } catch {
        // Fall through to IP bias or manual search message
      }

      if (cancelled) return;
      if (bias) {
        setDevicePos({
          lat: bias.lat,
          lng: bias.lng,
          label: "Approximate device area",
        });
        setCamera({ center: { lat: bias.lat, lng: bias.lng }, zoom: 13 });
        setGeoStatus("network");
        setGeoMessage(
          `Estimated device area (${bias.lat.toFixed(4)}, ${bias.lng.toFixed(4)})${
            bias.accuracyKm ? ` · ±${bias.accuracyKm} km` : ""
          }`
        );
      } else {
        setGeoStatus("denied");
        setGeoMessage(reasonMessage);
      }
    };

    void resolveDefaultPlace();

    return () => {
      cancelled = true;
    };
  }, [pendingDavDefault, placesLib]);

  const requestDeviceLocation = React.useCallback(
    (isUserClick = false) => {
      if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
        void fallbackToDavGround("Device GPS unavailable. Search your street or city below.");
        return;
      }

      setGeoStatus("locating");
      setGeoMessage("Requesting current device location...");

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const acc = Math.round(pos.coords.accuracy);
          const nextPos = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: "Current device location",
          };
          setPendingDavDefault(null);
          setDevicePos(nextPos);
          setCamera({
            center: { lat: nextPos.lat, lng: nextPos.lng },
            zoom: 16,
          });
          setGeoStatus("gps");
          setGeoMessage(`Device GPS (${nextPos.lat.toFixed(4)}, ${nextPos.lng.toFixed(4)}) · ±${acc} m`);
        },
        (err) => {
          const blockedByPolicy =
            err.message?.toLowerCase().includes("permissions policy") ||
            err.message?.toLowerCase().includes("disabled in this document");

          if (blockedByPolicy) {
            void fallbackToDavGround(
              "Embedded preview blocked browser GPS. Search your street or city below."
            );
          } else if (err.code === err.PERMISSION_DENIED) {
            void fallbackToDavGround(
              isUserClick
                ? "Location access is blocked in browser settings. Defaulting to DAV ground."
                : "Defaulting to DAV ground. Click Locate me anytime for live GPS."
            );
          } else {
            void fallbackToDavGround("Could not lock GPS signal. Defaulting to DAV ground.");
          }
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
      );
    },
    [fallbackToDavGround]
  );

  React.useEffect(() => {
    if (initialLocateRef.current) return;
    initialLocateRef.current = true;
    requestDeviceLocation(false);
  }, [requestDeviceLocation]);

  React.useEffect(() => {
    if (!enlarged) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEnlarged(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enlarged]);

  const handleCameraChanged = React.useCallback((ev: MapCameraChangedEvent) => {
    setCamera(ev.detail);
  }, []);

  const handleSelectPlace = React.useCallback((loc: { lat: number; lng: number; label: string }) => {
    setPendingDavDefault(null);
    setDevicePos(loc);
    setCamera({ center: { lat: loc.lat, lng: loc.lng }, zoom: 16 });
    setGeoStatus("manual");
    setGeoMessage(`Centered on ${loc.label}`);
  }, []);

  const handleSpeakLocation = () => {
    trackConversion("locate_area_map", { geoStatus });
    if (devicePos) {
      onSpeak(
        `${devicePos.label}: latitude ${devicePos.lat.toFixed(3)}, longitude ${devicePos.lng.toFixed(3)}.`
      );
    } else {
      onSpeak(geoMessage);
    }
  };

  return (
    <>
      <section
        id="area-map"
        aria-labelledby="area-map-heading"
        className="py-16 px-4 sm:px-8 border-t"
        style={{ borderColor: "var(--cs-border)" }}
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Concise Area Details & Controls */}
          <div className="lg:col-span-5 space-y-4">
            <p className="text-sm font-semibold" style={{ color: "var(--cs-accent)" }}>
              Current Area Map
            </p>
            <h2
              id="area-map-heading"
              className="font-display italic font-normal leading-tight text-balance"
              style={{ fontSize: "clamp(1.75rem, 3vw, 2.5rem)", color: "var(--cs-ink)" }}
            >
              See your immediate walking surroundings.
            </h2>
            <p
              className="text-sm font-mono-tabular"
              style={{
                color:
                  geoStatus === "gps" || geoStatus === "default" || geoStatus === "network" || geoStatus === "manual"
                    ? "var(--cs-accent)"
                    : "var(--cs-soft)",
              }}
            >
              {geoMessage}
            </p>

            <PlaceSearchInput onSelectLocation={handleSelectPlace} />

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button type="button" onClick={() => requestDeviceLocation(true)} className="cs-btn-secondary">
                <Crosshair className="w-4 h-4" aria-hidden="true" />
                Locate me
              </button>
              <button type="button" onClick={handleSpeakLocation} className="cs-btn-primary">
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                Speak area
              </button>
            </div>
          </div>

          {/* Right: Small Compact Map Area with Enlarge Option */}
          <div className="lg:col-span-7">
            <div
              className="rounded-2xl border overflow-hidden h-[280px] sm:h-[300px] w-full"
              style={{ borderColor: "var(--cs-border)", backgroundColor: "var(--cs-surface)" }}
            >
              {!enlarged && (
                <MapCanvas
                  camera={camera}
                  onCameraChanged={handleCameraChanged}
                  devicePos={devicePos}
                  enlarged={false}
                  onToggleEnlarge={() => setEnlarged(true)}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Enlarged Interactive Map View */}
      {enlarged && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged device area map"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
          style={{ backgroundColor: "rgba(7, 10, 20, 0.85)" }}
        >
          <div
            className="w-full max-w-6xl rounded-2xl border overflow-hidden flex flex-col shadow-2xl"
            style={{ backgroundColor: "var(--cs-surface)", borderColor: "var(--cs-accent)" }}
          >
            <div
              className="px-6 py-4 border-b flex flex-wrap items-center justify-between gap-4"
              style={{ borderColor: "var(--cs-border)" }}
            >
              <div>
                <h3 className="font-display italic text-xl" style={{ color: "var(--cs-ink)" }}>
                  Current Device Area
                </h3>
                <p className="text-xs font-mono-tabular mt-1" style={{ color: "var(--cs-soft)" }}>
                  {geoMessage}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => requestDeviceLocation(true)}
                  className="cs-btn-secondary !min-h-[44px] !py-2 !px-4 text-sm"
                >
                  <Crosshair className="w-4 h-4" aria-hidden="true" />
                  Locate me
                </button>
                <button
                  type="button"
                  onClick={() => setEnlarged(false)}
                  className="cs-btn-primary !min-h-[44px] !py-2 !px-4 text-sm"
                >
                  <Minimize2 className="w-4 h-4" aria-hidden="true" />
                  Close
                </button>
              </div>
            </div>

            <div className="w-full h-[70vh] min-h-[420px]">
              <MapCanvas
                camera={camera}
                onCameraChanged={handleCameraChanged}
                devicePos={devicePos}
                enlarged={true}
                onToggleEnlarge={() => setEnlarged(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeviceLocationMap({ onSpeak }: DeviceLocationMapProps) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || "";

  if (!apiKey) {
    return null;
  }

  return (
    <APIProvider apiKey={apiKey} libraries={["marker", "places"]} language="en">
      <DeviceLocationMapInner onSpeak={onSpeak} apiKey={apiKey} />
    </APIProvider>
  );
}
