import { useCallback, useEffect, useRef, useState } from "react";
import { GeoJSON, MapContainer, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  OFFLINE_EMPTY_TILE_URL,
  PANAMA_CANAL_CORRIDOR_GEOJSON,
  PANAMA_METRO_GRID_GEOJSON,
  PANAMA_METRO_LAND_GEOJSON,
} from "../../utils/panamaOfflineBasemap";
import { useI18n } from "../../utils/i18n";

const DEFAULT_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const DEFAULT_CENTER = [9.03, -79.5];

export default function PanamaVectorMapBase({
  children,
  center = DEFAULT_CENTER,
  zoom = 10,
  className = "",
  style,
  tileUrl = DEFAULT_TILE_URL,
  scrollWheelZoom = false,
  tilesOffline,
  tilesLoaded,
  onTilesOfflineChange,
  onTilesLoadedChange,
  onStatusChange,
  initialTilesOffline,
  showStatus = true,
  notification,
  offlineMessage,
  retryLabel,
  controls,
}) {
  const { t } = useI18n();
  const offlineControlled = typeof tilesOffline === "boolean";
  const loadedControlled = typeof tilesLoaded === "boolean";
  const [internalOffline, setInternalOffline] = useState(() =>
    typeof initialTilesOffline === "boolean"
      ? initialTilesOffline
      : typeof navigator !== "undefined" && navigator.onLine === false,
  );
  const [internalLoaded, setInternalLoaded] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const statusCallbackRef = useRef(onStatusChange);

  const offline = offlineControlled ? tilesOffline : internalOffline;
  const loaded = loadedControlled ? tilesLoaded : internalLoaded;
  const vectorOpacity = loaded ? 0 : 1;

  useEffect(() => {
    statusCallbackRef.current = onStatusChange;
  }, [onStatusChange]);

  const setOffline = useCallback(
    (next) => {
      if (!offlineControlled) setInternalOffline(next);
      onTilesOfflineChange?.(next);
    },
    [offlineControlled, onTilesOfflineChange],
  );

  const setLoaded = useCallback(
    (next) => {
      if (!loadedControlled) setInternalLoaded(next);
      onTilesLoadedChange?.(next);
    },
    [loadedControlled, onTilesLoadedChange],
  );

  useEffect(() => {
    statusCallbackRef.current?.({
      tilesOffline: offline,
      tilesLoaded: loaded,
      vectorOpacity,
    });
  }, [offline, loaded, vectorOpacity]);

  useEffect(() => {
    const handleOnline = () => {
      setOffline(false);
      setRetryKey((current) => current + 1);
    };
    const handleOffline = () => {
      setOffline(true);
      setLoaded(false);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [setOffline, setLoaded]);

  const handleRetry = () => {
    setOffline(false);
    setLoaded(false);
    setRetryKey((current) => current + 1);
  };

  return (
    <div className={`panama-vector-map ${className}`.trim()} style={style}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={scrollWheelZoom}
        className="panama-vector-map__canvas"
        style={{ width: "100%", height: "100%" }}
      >
        <GeoJSON
          data={PANAMA_METRO_LAND_GEOJSON}
          interactive={false}
          style={{
            color: "#91aebf",
            weight: 1,
            fillColor: "#eef2e6",
            fillOpacity: vectorOpacity,
            opacity: vectorOpacity,
          }}
        />
        <GeoJSON
          data={PANAMA_CANAL_CORRIDOR_GEOJSON}
          interactive={false}
          style={{
            color: "#6fa8c7",
            weight: 1,
            fillColor: "#b9dced",
            fillOpacity: vectorOpacity,
            opacity: vectorOpacity,
          }}
        />
        <GeoJSON
          data={PANAMA_METRO_GRID_GEOJSON}
          interactive={false}
          style={{
            color: "#7395ad",
            weight: 0.7,
            opacity: vectorOpacity * 0.35,
          }}
        />
        {!offline && (
          <TileLayer
            key={retryKey}
            attribution="&copy; OpenStreetMap contributors"
            url={tileUrl}
            errorTileUrl={OFFLINE_EMPTY_TILE_URL}
            eventHandlers={{
              tileerror: () => {
                setOffline(true);
                setLoaded(false);
              },
              tileload: () => {
                setOffline(false);
                setLoaded(true);
              },
            }}
          />
        )}
        {children}
      </MapContainer>

      {notification}

      {showStatus && offline && (
        <div className="panama-vector-map__status" role="status">
          <span>{offlineMessage || t("mapa.offline.badge")}</span>
          <button type="button" onClick={handleRetry}>
            {retryLabel || t("mapa.offline.retry")}
          </button>
        </div>
      )}

      {controls}
    </div>
  );
}
