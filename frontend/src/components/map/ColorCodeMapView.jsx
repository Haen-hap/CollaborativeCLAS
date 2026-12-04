import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleMarker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  clearAdminAuthSession,
  getAdminAuthToken,
  getAdminMe,
  getStoredAdminUser,
  getVulnerabilityRanking,
  getZones as getZonesCatalogApi,
  logoutAdmin,
} from "../../api/api";
import {
  COLOR_CODE_LEVELS,
  COLOR_CODE_LEVEL_ORDER,
  PANAMA_METRO_CENTER,
  PANAMA_ZONES_CATALOG,
  VULNERABILITY_CATEGORIES,
  buildSimulatedMapRanking,
  countZonesByLevel,
  filterMapZones,
  getGlobalCriticalAverage,
  getLevelMeta,
  isValidLatLng,
  mergeZonesWithRanking,
  normalizeSearchText,
} from "../../utils/colorCodeMapModel.js";
import { LanguageSelector, useI18n } from "../../utils/i18n";
import PanamaVectorMapBase from "./PanamaVectorMapBase";
import "./ColorCodeMapView.css";

const FILTERS = [
  { level: "ALL", labelKey: "mapa.filter.all" },
  {
    level: "CRITICAL",
    labelKey: "mapa.filter.critical",
    color: COLOR_CODE_LEVELS.CRITICAL.color,
  },
  {
    level: "HIGH",
    labelKey: "mapa.filter.high",
    color: COLOR_CODE_LEVELS.HIGH.color,
  },
  {
    level: "MODERATE",
    labelKey: "mapa.filter.moderate",
    color: COLOR_CODE_LEVELS.MODERATE.color,
  },
  {
    level: "LOW",
    labelKey: "mapa.filter.low",
    color: COLOR_CODE_LEVELS.LOW.color,
  },
  {
    level: "NO_DATA",
    labelKey: "mapa.filter.noData",
    color: COLOR_CODE_LEVELS.NO_DATA.color,
  },
];

function formatNumber(value, digits = 1) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(digits) : "—";
}

function MapFocusController({ target }) {
  const map = useMap();

  useEffect(() => {
    if (!target || !isValidLatLng(target.position)) return;
    map.flyTo(target.position, target.zoom ?? Math.max(map.getZoom(), 12), {
      animate: true,
      duration: 0.6,
    });
  }, [map, target]);

  return null;
}

export default function ColorCodeMapView() {
  const { t } = useI18n();
  const [authState, setAuthState] = useState("checking");
  const authenticated = authState === "authenticated";
  const restrictedNetwork = authState === "forbidden";
  const [currentUser, setCurrentUser] = useState(getStoredAdminUser);
  const [catalog, setCatalog] = useState(PANAMA_ZONES_CATALOG);
  const [liveZones, setLiveZones] = useState(null);
  const [liveGlobalAverage, setLiveGlobalAverage] = useState(0);
  const [dataMode, setDataMode] = useState("live");
  const [level, setLevel] = useState("ALL");
  const [query, setQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState(null);
  const [focusTarget, setFocusTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [legendOpen, setLegendOpen] = useState(() => {
    if (typeof window === "undefined") return true;
    return !window.matchMedia("(max-width: 560px)").matches;
  });

  const simulation = useMemo(() => buildSimulatedMapRanking(), []);
  const simulatedZones = useMemo(
    () => mergeZonesWithRanking(catalog, simulation),
    [catalog, simulation],
  );
  const activeZones = dataMode === "demo" ? simulatedZones : liveZones || simulatedZones;
  const counts = useMemo(() => countZonesByLevel(activeZones), [activeZones]);
  const filteredZones = useMemo(
    () => filterMapZones(activeZones, { level, query }),
    [activeZones, level, query],
  );
  const globalAverage =
    dataMode === "demo"
      ? getGlobalCriticalAverage(simulatedZones, simulation)
      : liveGlobalAverage;

  const handleAuthError = useCallback((error) => {
    if (error?.status === 403) {
      setAuthState("forbidden");
      return;
    }
    clearAdminAuthSession();
    window.location.replace("/login?next=/mapa");
  }, []);

  useEffect(() => {
    let active = true;
    const token = getAdminAuthToken();
    if (!token) {
      clearAdminAuthSession();
      window.location.replace("/login?next=/mapa");
      return () => {
        active = false;
      };
    }
    getAdminMe()
      .then((user) => {
        if (!active) return;
        setCurrentUser(user);
        setAuthState("authenticated");
      })
      .catch((error) => {
        if (!active) return;
        if (error?.status === 403) {
          setAuthState("forbidden");
          return;
        }
        handleAuthError(error);
      });
    return () => {
      active = false;
    };
  }, [handleAuthError]);

  const loadLiveData = useCallback(async () => {
    if (!authenticated) return;
    setLoading(true);
    setApiError("");
    try {
      const [catalogResponse, rankingResponse] = await Promise.all([
        getZonesCatalogApi(),
        getVulnerabilityRanking(),
      ]);
      const nextCatalog =
        Array.isArray(catalogResponse) && catalogResponse.length > 0
          ? catalogResponse
          : PANAMA_ZONES_CATALOG;
      const merged = mergeZonesWithRanking(nextCatalog, rankingResponse);
      const hasSessions = merged.some((zone) => zone.total_sessions > 0);
      setCatalog(nextCatalog);
      setLiveZones(merged);
      setLiveGlobalAverage(
        getGlobalCriticalAverage(merged, rankingResponse),
      );
      setDataMode(hasSessions ? "live" : "demo");
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        handleAuthError(error);
        return;
      }
      setApiError(error.message || t("mapa.notice.offline"));
      setDataMode("demo");
    } finally {
      setLoading(false);
    }
  }, [authenticated, handleAuthError, t]);

  useEffect(() => {
    if (authenticated) {
      loadLiveData();
    }
  }, [authenticated, loadLiveData]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const media = window.matchMedia("(max-width: 560px)");
    const handleChange = (event) => {
      if (!event.matches) setLegendOpen(true);
    };
    if (!media.matches) setLegendOpen(true);
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", handleChange);
      return () => media.removeEventListener("change", handleChange);
    }
    return undefined;
  }, []);

  const focusZone = useCallback((zone) => {
    if (!zone || !isValidLatLng(zone.position)) return;
    setSelectedCode(zone.zone_code);
    setFocusTarget({
      code: zone.zone_code,
      position: zone.position,
      zoom: 13,
      nonce: Date.now(),
    });
  }, []);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const normalized = normalizeSearchText(query);
    if (!normalized) return;
    const exactCode = activeZones.find(
      (zone) => normalizeSearchText(zone.zone_code) === normalized,
    );
    const match =
      exactCode || filterMapZones(activeZones, { level: "ALL", query })[0];
    if (match) focusZone(match);
  };

  if (authState === "checking") {
    return (
      <main className="color-map-gate">
        <section className="color-map-gate-card">
          <div className="color-map-gate-top">
            <div className="color-map-mark">CCLAS</div>
            <LanguageSelector variant="light" />
          </div>
          <p className="color-map-eyebrow">{t("mapa.gate.checkingEyebrow")}</p>
          <h1>{t("mapa.gate.checkingTitle")}</h1>
          <p>{t("mapa.gate.checkingCopy")}</p>
        </section>
      </main>
    );
  }

  if (restrictedNetwork) {
    return (
      <main className="color-map-gate">
        <section className="color-map-gate-card">
          <div className="color-map-gate-top">
            <div className="color-map-mark">CCLAS</div>
            <LanguageSelector variant="light" />
          </div>
          <p className="color-map-eyebrow">{t("mapa.gate.deniedEyebrow")}</p>
          <h1>{t("mapa.gate.deniedTitle")}</h1>
          <div className="color-map-gate-error" role="alert">
            {t("mapa.gate.deniedCopy")}
          </div>
          <a className="color-map-gate-link" href="/">
            {t("mapa.gate.back")}
          </a>
        </section>
      </main>
    );
  }

  const isDemo = dataMode === "demo";

  return (
    <main className="color-map-page">
      <header className="color-map-header">
        <div className="color-map-brand">
          <span className="color-map-mark">CCLAS</span>
          <div className="color-map-brand-text">
            <p className="color-map-eyebrow">{t("mapa.header.eyebrow")}</p>
            <h1>{t("mapa.header.title")}</h1>
          </div>
        </div>

        <nav className="color-map-nav" aria-label={t("mapa.nav.aria")}>
          <a className="is-active" href="/mapa" aria-current="page">
            {t("mapa.nav.map")}
          </a>
          <a href="/datos">{t("mapa.nav.data")}</a>
          <a href="/admin">{t("mapa.nav.admin")}</a>
        </nav>

        <div className="color-map-header-actions">
          <span
            className={`color-map-source ${isDemo ? "is-demo" : "is-live"}`}
          >
            <span className="color-map-source-dot" aria-hidden="true" />
            {isDemo ? t("mapa.source.demo") : t("mapa.source.live")}
          </span>
          <button
            type="button"
            className="color-map-mode-toggle"
            onClick={() => {
              const nextMode = isDemo ? "live" : "demo";
              setDataMode(nextMode);
              if (nextMode === "live" && !liveZones) loadLiveData();
            }}
          >
            {isDemo ? t("mapa.actions.switchLive") : t("mapa.actions.switchDemo")}
          </button>
          {currentUser && (
            <span className="color-map-user">
              <span aria-hidden="true">👤</span> {currentUser.name}
            </span>
          )}
          <LanguageSelector />
          <button
            type="button"
            className="color-map-logout"
            onClick={async () => {
              await logoutAdmin();
              window.location.href = "/login?next=/mapa";
            }}
          >
            {t("mapa.actions.logout")}
          </button>
        </div>
      </header>

      <section className="color-map-controls" aria-label={t("mapa.controls.aria")}>
        <div
          className="color-map-filter-carousel"
          role="group"
          aria-label={t("mapa.filters.aria")}
        >
          {FILTERS.map((filter) => {
            const active = level === filter.level;
            return (
              <button
                key={filter.level}
                type="button"
                className={`color-map-filter-chip ${active ? "is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setLevel(filter.level)}
              >
                {filter.color && (
                  <span
                    className="color-map-chip-dot"
                    style={{ background: filter.color }}
                    aria-hidden="true"
                  />
                )}
                <span>{t(filter.labelKey)}</span>
                <b>{counts[filter.level] ?? 0}</b>
              </button>
            );
          })}
        </div>

        <form className="color-map-search" onSubmit={handleSearchSubmit}>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("mapa.search.placeholder")}
            aria-label={t("mapa.search.aria")}
          />
          <button type="submit" aria-label={t("mapa.search.submit")}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span>{t("mapa.search.submit")}</span>
          </button>
        </form>

        {(loading || apiError) && (
          <p className="color-map-notice" role="status">
            {loading ? t("mapa.notice.syncing") : t("mapa.notice.offline")}
            {apiError && (
              <button type="button" onClick={loadLiveData}>
                {t("mapa.notice.retry")}
              </button>
            )}
          </p>
        )}
      </section>

      <div className="color-map-canvas-wrap">
        <PanamaVectorMapBase
          center={PANAMA_METRO_CENTER}
          zoom={10}
          className="color-map-vector"
          showStatus
          offlineMessage={t("mapa.offline.badge")}
          retryLabel={t("mapa.offline.retry")}
        >
          <MapFocusController target={focusTarget} />
          {filteredZones.map((zone) => {
            const meta = getLevelMeta(zone.level);
            const selected = zone.zone_code === selectedCode;
            const weakest = VULNERABILITY_CATEGORIES.find(
              (category) => category.key === zone.weakest_category,
            );
            const weakestAverage = weakest
              ? zone[weakest.averageField]
              : null;
            return (
              <CircleMarker
                key={zone.zone_code}
                center={zone.position}
                radius={selected ? 16 : 11}
                pathOptions={{
                  color: meta.color,
                  fillColor: meta.color,
                  fillOpacity: selected ? 0.94 : 0.76,
                  weight: selected ? 3 : 1.5,
                }}
                eventHandlers={{
                  click: () => setSelectedCode(zone.zone_code),
                }}
              >
                <Popup>
                  <div className="color-map-popup">
                    <div className="color-map-popup-head">
                      <strong>{zone.zone_name}</strong>
                      <span>{zone.zone_code}</span>
                    </div>
                    <span
                      className={`color-map-level-badge is-${zone.level.toLowerCase()}`}
                    >
                      {t(meta.labelKey)}
                    </span>
                    <dl>
                      <div>
                        <dt>{t("mapa.popup.rank")}</dt>
                        <dd>
                          {zone.vulnerability_rank
                            ? `#${zone.vulnerability_rank}`
                            : "—"}
                        </dd>
                      </div>
                      <div>
                        <dt>{t("mapa.popup.avgScore")}</dt>
                        <dd>{formatNumber(zone.avg_total_score)} / 9</dd>
                      </div>
                      <div>
                        <dt>{t("mapa.popup.sessions")}</dt>
                        <dd>{zone.total_sessions}</dd>
                      </div>
                      <div>
                        <dt>{t("mapa.popup.breakdown")}</dt>
                        <dd>
                          {t("mapa.popup.breakdownValue", {
                            red: zone.red_sessions,
                            yellow: zone.yellow_sessions,
                            green: zone.green_sessions,
                          })}
                        </dd>
                      </div>
                      <div>
                        <dt>{t("mapa.popup.criticalIndex")}</dt>
                        <dd>{formatNumber(zone.critical_literacy_index)}%</dd>
                      </div>
                      <div>
                        <dt>{t("mapa.popup.weakest")}</dt>
                        <dd>
                          {weakest
                            ? `${weakest.label} · ${t(weakest.nameKey)} (${formatNumber(
                                weakestAverage,
                              )}/${weakest.max})`
                            : t("mapa.popup.noData")}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </PanamaVectorMapBase>

        {filteredZones.length === 0 && !loading && (
          <p className="color-map-empty" role="status">
            {t("mapa.search.noResults")}
          </p>
        )}

        <aside
          className={`color-map-legend ${legendOpen ? "is-open" : "is-collapsed"}`}
          aria-label={t("mapa.legend.aria")}
        >
          <button
            type="button"
            className="color-map-legend-toggle"
            aria-expanded={legendOpen}
            onClick={() => setLegendOpen((open) => !open)}
          >
            {t("mapa.legend.title")}
            <span aria-hidden="true">{legendOpen ? "−" : "+"}</span>
          </button>
          {legendOpen && (
            <div className="color-map-legend-body">
              <ul>
                {COLOR_CODE_LEVEL_ORDER.map((levelKey) => {
                  const meta = COLOR_CODE_LEVELS[levelKey];
                  return (
                    <li key={levelKey}>
                      <span
                        className="color-map-legend-dot"
                        style={{ background: meta.color }}
                        aria-hidden="true"
                      />
                      <span>{t(meta.labelKey)}</span>
                      <b>{counts[levelKey] ?? 0}</b>
                    </li>
                  );
                })}
              </ul>
              <div className="color-map-legend-global">
                <span>{t("mapa.legend.global")}</span>
                <strong>{formatNumber(globalAverage)}%</strong>
              </div>
              <p className="color-map-legend-note">
                {t("mapa.legend.coordinatesNote")}
              </p>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
