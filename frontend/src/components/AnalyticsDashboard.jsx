import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleMarker, Popup, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  clearAdminAuthSession,
  getAdminAuthToken,
  getAdminMe,
  getAnalyticsSummary,
  getStoredAdminUser,
  getVulnerabilityRanking,
  logoutAdmin,
  restoreAnalyticsData,
  simulateAnalyticsSample,
} from "../api/api";
import {
  buildSimulatedMapRanking,
  mergeZonesWithRanking,
  PANAMA_ZONES_CATALOG,
} from "../utils/colorCodeMapModel.js";
import { createExcelWorkbook } from "../utils/excelExport.js";
import { LanguageSelector, useI18n } from "../utils/i18n";
import IntelligenceDashboard from "./admin/IntelligenceDashboard";
import PanamaVectorMapBase from "./map/PanamaVectorMapBase";
import ScoringGuide from "./ScoringGuide";
import "./AnalyticsDashboard.css";

const LIVE_SOURCE = "LIVE_API";
const SIMULATED_SOURCE = "SIMULATED_50_SESSIONS";
const API_ERROR_SOURCE = "API_ERROR";
const LOADING_SOURCE = "LOADING";

const gateErrorStyle = {
  background: "#ef44441a",
  border: "1px solid #ef4444",
  color: "#ef4444",
  padding: "12px",
  borderRadius: "12px",
  marginBottom: "16px",
  fontWeight: 600,
  fontSize: "14px",
};

const CATEGORY_META = [
  { key: "c1_visual_signs", label: "C1", nameKey: "analytics.competency.c1", max: 2 },
  {
    key: "c2_sentence_comprehension",
    label: "C2",
    nameKey: "analytics.competency.c2",
    max: 2,
  },
  { key: "c3_mobile_icons", label: "C3", nameKey: "analytics.competency.c3", max: 2 },
  { key: "c4_cybersecurity", label: "C4", nameKey: "analytics.competency.c4", max: 3 },
];
const MAX_TOTAL_SCORE = CATEGORY_META.reduce(
  (sum, category) => sum + category.max,
  0,
);

const STATUS_META = {
  RED: {
    label: "RED",
    levelKey: "analytics.status.red.level",
    hintKey: "analytics.status.red.hint",
    tagKey: "analytics.status.red.tag",
    tone: "danger",
    color: "#EF4444",
    priorityKey: "analytics.status.red.priority",
  },
  YELLOW: {
    label: "YELLOW",
    levelKey: "analytics.status.yellow.level",
    hintKey: "analytics.status.yellow.hint",
    tagKey: "analytics.status.yellow.tag",
    tone: "warning",
    color: "#F59E0B",
    priorityKey: "analytics.status.yellow.priority",
  },
  GREEN: {
    label: "GREEN",
    levelKey: "analytics.status.green.level",
    hintKey: "analytics.status.green.hint",
    tagKey: "analytics.status.green.tag",
    tone: "success",
    color: "#10B981",
    priorityKey: "analytics.status.green.priority",
  },
  NO_DATA: {
    label: "NO_DATA",
    tagKey: "mapa.level.noData",
    tone: "neutral",
    color: "#64748B",
  },
};

function competencyStatus(ratio, t) {
  const percent = ratio * 100;
  if (percent < 45) return { label: t("analytics.competency.status.priority"), tone: "danger" };
  if (percent <= 70) return { label: t("analytics.competency.status.reinforcement"), tone: "warning" };
  return { label: t("analytics.competency.status.stable"), tone: "success" };
}

function competencyChartColor(percent) {
  if (percent < 45) return "#EF4444";
  if (percent <= 70) return "#F59E0B";
  if (percent <= 85) return "#00A3E0";
  return "#0072CE";
}

function buildDemoEvolution(totalSessions, averageScorePercentage, nowLabel) {
  const scoreOffsets = [-17, -12, -14, -8, -10, -4, -6, 2, -1, 4, 6, 0];
  return scoreOffsets.map((offset, index) => ({
    label:
      index === scoreOffsets.length - 1
        ? nowLabel
        : `-${scoreOffsets.length - index - 1}d`,
    sessions: Math.max(
      1,
      Math.round((totalSessions * (index + 1)) / scoreOffsets.length),
    ),
    averagePercentage: Math.max(
      0,
      Math.min(100, round(averageScorePercentage + offset)),
    ),
  }));
}

function emptySummary() {
  return {
    funnel: {
      total_sessions: 0,
      completed_sessions: 0,
      abandoned_sessions: 0,
    },
    classifications: { red: 0, yellow: 0, green: 0 },
    average_score_percentage: null,
    category_averages: {
      c1_visual_signs: 0,
      c2_sentence_comprehension: 0,
      c3_mobile_icons: 0,
      c4_cybersecurity: 0,
    },
  };
}

function round(value, digits = 1) {
  return Number(Number(value || 0).toFixed(digits));
}

function statusFromDistribution(red, yellow, green) {
  const distribution = { RED: red, YELLOW: yellow, GREEN: green };
  return Object.entries(distribution).sort((a, b) => b[1] - a[1])[0][0];
}

function buildZoneRowsFromRanking(ranking) {
  return mergeZonesWithRanking(PANAMA_ZONES_CATALOG, ranking).map((zone) => ({
    ...zone,
    total: zone.total_sessions,
    score: zone.avg_total_score,
    status: zone.total_sessions
      ? statusFromDistribution(
          zone.red_sessions,
          zone.yellow_sessions,
          zone.green_sessions,
        )
      : "NO_DATA",
  }));
}

function generateSimulation() {
  const summary = {
    funnel: {
      total_sessions: 50,
      completed_sessions: 42,
      abandoned_sessions: 8,
    },
    classifications: { red: 11, yellow: 19, green: 12 },
    category_averages: {
      c1_visual_signs: 1.9,
      c2_sentence_comprehension: 2.1,
      c3_mobile_icons: 1.3,
      c4_cybersecurity: 1.1,
    },
  };
  summary.average_score_percentage = round(
    (Object.values(summary.category_averages).reduce(
      (sum, value) => sum + value,
      0,
    ) /
      MAX_TOTAL_SCORE) *
      100,
  );

  return {
    summary,
    zones: buildZoneRowsFromRanking(buildSimulatedMapRanking()),
  };
}

function normalizeLiveSummary(summary) {
  if (summary && typeof summary.total_assessments === "number") {
    const dist = Array.isArray(summary.classification_distribution)
      ? summary.classification_distribution
      : [];
    const getCount = (name) =>
      dist.find((item) => item.classification.toLowerCase() === name)?.count || 0;
    const avgPct = Number(summary.average_score_percentage || 0) / 100;

    return {
      funnel: {
        total_sessions: summary.total_assessments,
        completed_sessions: summary.completed_assessments,
        abandoned_sessions: summary.abandoned_assessments,
      },
      classifications: {
        red: getCount("red"),
        yellow: getCount("yellow"),
        green: getCount("green"),
      },
      average_score_percentage:
        typeof summary.average_score_percentage === "number"
          ? summary.average_score_percentage
          : null,
      category_averages: summary.category_averages
        ? {
            c1_visual_signs: round(summary.category_averages.c1_visual_signs),
            c2_sentence_comprehension: round(
              summary.category_averages.c2_sentence_comprehension,
            ),
            c3_mobile_icons: round(summary.category_averages.c3_mobile_icons),
            c4_cybersecurity: round(summary.category_averages.c4_cybersecurity),
          }
        : {
            c1_visual_signs: round(avgPct * 2),
            c2_sentence_comprehension: round(avgPct * 2),
            c3_mobile_icons: round(avgPct * 2),
            c4_cybersecurity: round(avgPct * 3),
          },
    };
  }

  return {
    ...emptySummary(),
    ...summary,
    funnel: { ...emptySummary().funnel, ...(summary?.funnel || {}) },
    classifications: {
      ...emptySummary().classifications,
      ...(summary?.classifications || {}),
    },
    category_averages: {
      ...emptySummary().category_averages,
      ...(summary?.category_averages || {}),
    },
  };
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function csvEscape(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

export default function AnalyticsDashboard() {
  const { t } = useI18n();
  const [authState, setAuthState] = useState("checking");
  const authenticated = authState === "authenticated";
  const restrictedNetwork = authState === "forbidden";
  const [currentUser, setCurrentUser] = useState(getStoredAdminUser);
  const [activeTab, setActiveTab] = useState("general");
  const [summary, setSummary] = useState(emptySummary);
  const [zones, setZones] = useState([]);
  const [onlyZonesWithData, setOnlyZonesWithData] = useState(false);
  const [source, setSource] = useState(LOADING_SOURCE);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [tilesOffline, setTilesOffline] = useState(
    typeof navigator !== "undefined" && !navigator.onLine,
  );
  const [tilesLoaded, setTilesLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const token = getAdminAuthToken();
    if (!token) {
      clearAdminAuthSession();
      window.location.replace("/login?next=/datos");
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
        if (error?.status === 401) {
          if (error?.sessionCleared || !getAdminAuthToken()) {
            clearAdminAuthSession();
            window.location.replace("/login?next=/datos");
          }
          return;
        }
        window.location.replace("/login?next=/datos");
      });
    return () => {
      active = false;
    };
  }, []);

  const loadLiveData = useCallback(async () => {
    if (!authenticated) return;
    setLoading(true);
    setSource(LOADING_SOURCE);
    setApiError("");
    try {
      const [rawSummary, ranking] = await Promise.all([
        getAnalyticsSummary(),
        getVulnerabilityRanking(),
      ]);
      const liveSummary = normalizeLiveSummary(rawSummary);
      setSummary(liveSummary);
      setZones(buildZoneRowsFromRanking(ranking));
      setSource(LIVE_SOURCE);
      setRefreshTrigger((prev) => prev + 1);
    } catch (error) {
      if (error?.status === 401) {
        if (error?.sessionCleared || !getAdminAuthToken()) {
          clearAdminAuthSession();
          setAuthState("checking");
          window.location.replace("/login?next=/datos");
        }
        return;
      }
      if (error?.status === 403) {
        setAuthState("forbidden");
        return;
      }
      setApiError(error.message);
      const simulation = generateSimulation();
      setSummary(simulation.summary);
      setZones(simulation.zones);
      setSource(API_ERROR_SOURCE);
    } finally {
      setLoading(false);
    }
  }, [authenticated]);

  useEffect(() => {
    if (authenticated) {
      loadLiveData();
    }
  }, [authenticated, loadLiveData]);

  const metrics = useMemo(() => {
    const total = summary.funnel.total_sessions;
    const completed = summary.funnel.completed_sessions;
    const abandoned = summary.funnel.abandoned_sessions;
    const totalScore = CATEGORY_META.reduce(
      (sum, category) =>
        sum + Number(summary.category_averages[category.key] || 0),
      0,
    );
    return {
      completionRate: total ? (completed / total) * 100 : 0,
      abandonmentRate: total ? (abandoned / total) * 100 : 0,
      globalAverage: totalScore,
      averageScorePercentage:
        typeof summary.average_score_percentage === "number" &&
        Number.isFinite(summary.average_score_percentage)
          ? summary.average_score_percentage
          : (totalScore / MAX_TOTAL_SCORE) * 100,
    };
  }, [summary]);

  const weakestCategory = useMemo(
    () =>
      CATEGORY_META.map((category) => ({
        ...category,
        ratio: Number(summary.category_averages[category.key] || 0) / category.max,
      })).sort((a, b) => a.ratio - b.ratio)[0],
    [summary],
  );

  const redZones = zones.filter((zone) => zone.status === "RED");
  const visibleZones = onlyZonesWithData
    ? zones.filter((zone) => zone.total_sessions > 0)
    : zones;
  const competencyBars = CATEGORY_META.map((category) => {
    const value = Number(summary.category_averages[category.key] || 0);
    const percent = category.max ? (value / category.max) * 100 : 0;
    return {
      ...category,
      percent,
      color: competencyChartColor(percent),
    };
  });
  const completedSessions = summary.funnel.completed_sessions;
  const evolutionSeries =
    source === SIMULATED_SOURCE
      ? buildDemoEvolution(
          completedSessions,
          metrics.averageScorePercentage,
          t("analytics.charts.now"),
        )
      : source === LIVE_SOURCE && completedSessions > 0
        ? [
            {
              label: t("analytics.charts.now"),
              sessions: completedSessions,
              averagePercentage: metrics.averageScorePercentage,
            },
          ]
        : [];
  const maxEvolutionSessions = Math.max(
    1,
    ...evolutionSeries.map((point) => point.sessions),
  );
  const chartsAvailable =
    source === LIVE_SOURCE || source === SIMULATED_SOURCE;
  const evolutionPoints = evolutionSeries.map((point, index) => {
    const left = 46;
    const right = 514;
    const top = 26;
    const bottom = 190;
    const x =
      evolutionSeries.length === 1
        ? (left + right) / 2
        : left + (index / (evolutionSeries.length - 1)) * (right - left);
    return {
      ...point,
      x,
      yScore: bottom - (point.averagePercentage / 100) * (bottom - top),
      ySessions:
        bottom - (point.sessions / maxEvolutionSessions) * (bottom - top),
    };
  });
  const scoreLinePath = evolutionPoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.yScore}`)
    .join(" ");
  const scoreAreaPath =
    evolutionPoints.length > 1
      ? `${scoreLinePath} L ${evolutionPoints[evolutionPoints.length - 1].x} 190 L ${evolutionPoints[0].x} 190 Z`
      : "";
  const sessionsLinePath = evolutionPoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.ySessions}`)
    .join(" ");

  const handleSimulation = async () => {
    setLoading(true);
    setSource(LOADING_SOURCE);
    setApiError("");
    try {
      const result = await simulateAnalyticsSample(50);
      const rawSummary = result?.summary || (await getAnalyticsSummary());
      const ranking = await getVulnerabilityRanking();
      const liveSummary = normalizeLiveSummary(rawSummary);
      setSummary(liveSummary);
      setZones(buildZoneRowsFromRanking(ranking));
      setSource(SIMULATED_SOURCE);
      setRefreshTrigger((prev) => prev + 1);
    } catch (error) {
      if (error?.status === 403) {
        setAuthState("forbidden");
        return;
      }
      if (error?.status === 401) {
        if (error?.sessionCleared || !getAdminAuthToken()) {
          clearAdminAuthSession();
          setAuthState("checking");
          window.location.replace("/login?next=/datos");
        }
        return;
      }
      setApiError(error.message);
      const simulation = generateSimulation();
      setSummary(simulation.summary);
      setZones(simulation.zones);
      setSource(API_ERROR_SOURCE);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    setLoading(true);
    setSource(LOADING_SOURCE);
    setApiError("");
    try {
      const [restored, ranking] = await Promise.all([
        restoreAnalyticsData(),
        getVulnerabilityRanking(),
      ]);
      const liveSummary = normalizeLiveSummary(restored);
      setSummary(liveSummary);
      setZones(buildZoneRowsFromRanking(ranking));
      setSource(LIVE_SOURCE);
      setRefreshTrigger((prev) => prev + 1);
    } catch {
      await loadLiveData();
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = () => {
    const summaryRows = [
      [t("analytics.header.title"), ""],
      ["data_source", source],
      [t("analytics.metrics.totalSessions"), summary.funnel.total_sessions],
      [t("analytics.funnel.completed"), summary.funnel.completed_sessions],
      [t("analytics.metrics.abandonedCount", {
        abandoned: summary.funnel.abandoned_sessions,
      }), summary.funnel.abandoned_sessions],
      [t("analytics.metrics.globalAverage"), metrics.globalAverage],
      [t("analytics.metrics.averageScorePercentage"), metrics.averageScorePercentage],
      [t("analytics.metrics.completionRate"), metrics.completionRate],
      [t("analytics.metrics.abandonmentRate"), metrics.abandonmentRate],
      ["RED", summary.classifications.red],
      ["YELLOW", summary.classifications.yellow],
      ["GREEN", summary.classifications.green],
    ];
    const competencyRows = [
      [
        t("analytics.competencies.colArea"),
        t("analytics.competencies.colCompetency"),
        t("analytics.competencies.colScore"),
        t("analytics.competencies.colProgress"),
      ],
      ...competencyBars.map((category) => [
        category.label,
        t(category.nameKey),
        summary.category_averages[category.key],
        category.percent,
      ]),
    ];
    const zoneRows = [
      [
        t("analytics.zones.colZone"),
        t("analytics.zones.colSessions"),
        t("analytics.zones.colCriticalIndex"),
        t("analytics.zones.colScore"),
        t("analytics.zones.colStatus"),
        t("analytics.zones.colPriority"),
      ],
      ...zones.map((zone) => [
        `${zone.code} · ${zone.name}`,
        zone.total,
        zone.total_sessions ? round(zone.critical_literacy_index) : "",
        zone.total_sessions ? zone.score : "",
        t(STATUS_META[zone.status].tagKey),
        STATUS_META[zone.status].priorityKey
          ? t(STATUS_META[zone.status].priorityKey)
          : "",
      ]),
    ];
    downloadFile(
      "clas-analytics.xlsx",
      createExcelWorkbook({ summaryRows, competencyRows, zoneRows }),
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
  };

  const handleExportCsv = () => {
    const rows = [
      ["CLAS Analytics Export", ""],
      ["data_source", source],
      ["total_sessions", summary.funnel.total_sessions],
      ["completed_sessions", summary.funnel.completed_sessions],
      ["abandoned_sessions", summary.funnel.abandoned_sessions],
      [],
      ["category_code", "category_name", "average", "maximum"],
      ...CATEGORY_META.map((category) => [
        category.label,
        t(category.nameKey),
        summary.category_averages[category.key],
        category.max,
      ]),
      [],
      ["zone_code", "zone_name", "total_sessions", "red_sessions", "yellow_sessions", "green_sessions", "critical_literacy_index", "average_score", "status", "priority"],
      ...zones.map((zone) => [
        zone.code,
        zone.name,
        zone.total,
        zone.red_sessions,
        zone.yellow_sessions,
        zone.green_sessions,
        zone.total_sessions ? `${round(zone.critical_literacy_index)}%` : "",
        zone.total_sessions ? zone.score : "",
        zone.status,
        STATUS_META[zone.status].priorityKey
          ? t(STATUS_META[zone.status].priorityKey)
          : "",
      ]),
    ];
    downloadFile(
      "clas-analytics.csv",
      rows.map((row) => row.map(csvEscape).join(",")).join("\n"),
      "text/csv;charset=utf-8",
    );
  };

  if (authState === "checking") {
    return (
      <main className="analytics-gate">
        <section className="analytics-gate-card">
          <div className="analytics-gate-top">
            <div className="analytics-mark">CCLAS</div>
            <LanguageSelector variant="light" />
          </div>
          <p className="analytics-eyebrow">Autenticación Requerida</p>
          <h1>Verificando sesión</h1>
          <p className="analytics-gate-copy">
            Validando tus credenciales en la red autorizada...
          </p>
        </section>
      </main>
    );
  }

  if (restrictedNetwork) {
    return (
      <main className="analytics-gate">
        <section className="analytics-gate-card">
          <div className="analytics-gate-top">
            <div className="analytics-mark">CCLAS</div>
            <LanguageSelector variant="light" />
          </div>
          <p className="analytics-eyebrow">Acceso Denegado</p>
          <h1>Red no autorizada</h1>
          <div className="analytics-form-error" role="alert" style={gateErrorStyle}>
            Acceso denegado (403): Tu dispositivo o conexión no se encuentra en la red autorizada para consultar analíticas administrativas.
          </div>
          <a className="analytics-text-link" href="/" style={{ marginTop: "16px" }}>
            ← Volver al inicio
          </a>
        </section>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="analytics-gate">
        <section className="analytics-gate-card">
          <div className="analytics-gate-top">
            <div className="analytics-mark">CCLAS</div>
            <LanguageSelector variant="light" />
          </div>
          <p className="analytics-eyebrow">Autenticación Requerida</p>
          <h1>Acceso Restringido</h1>
          <p className="analytics-gate-copy">
            Se requiere autenticación de administrador en la red autorizada para consultar este panel.
          </p>
          <a
            className="analytics-primary-button"
            href="/login?next=/datos"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textDecoration: "none",
              marginTop: "16px",
            }}
          >
            Iniciar Sesión
          </a>
          <a className="analytics-text-link" href="/" style={{ marginTop: "16px" }}>
            ← Volver al inicio
          </a>
        </section>
      </main>
    );
  }

  const total = summary.funnel.total_sessions;
  const classifications = [
    ["RED", summary.classifications.red],
    ["YELLOW", summary.classifications.yellow],
    ["GREEN", summary.classifications.green],
  ];
  const classifiedTotal = classifications.reduce(
    (sum, [, count]) => sum + count,
    0,
  );
  const classificationShare = (count) =>
    classifiedTotal ? (count / classifiedTotal) * 100 : 0;
  const isLiveSource = source === LIVE_SOURCE;
  const sourceClass = {
    [API_ERROR_SOURCE]: "is-error",
    [SIMULATED_SOURCE]: "is-simulated",
    [LOADING_SOURCE]: "is-loading",
    [LIVE_SOURCE]: "is-live",
  }[source];
  const action2Title =
    redZones.length === 1
      ? t("analytics.actionsPanel.item2TitleOne")
      : redZones.length > 1
        ? t("analytics.actionsPanel.item2TitleMany", { count: redZones.length })
        : t("analytics.actionsPanel.item2TitleNone");

  return (
    <main className="analytics-shell">
      <header className="analytics-command">
        <div className="analytics-command-inner">
          <div className="analytics-command-main">
            <div className="analytics-command-title">
              <p className="analytics-eyebrow">{t("analytics.header.eyebrow")}</p>
              <h1>{t("analytics.header.title")}</h1>
            </div>
            <nav className="analytics-view-tabs" aria-label={t("analytics.tabs.aria")}>
              <button
                type="button"
                className={`analytics-tab-btn ${activeTab === "general" ? "is-active" : ""}`}
                aria-current={activeTab === "general" ? "page" : undefined}
                onClick={() => setActiveTab("general")}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></svg>
                {t("analytics.tabs.general")}
              </button>
              <button
                type="button"
                className={`analytics-tab-btn ${activeTab === "ai" ? "is-active" : ""}`}
                aria-current={activeTab === "ai" ? "page" : undefined}
                onClick={() => setActiveTab("ai")}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-6-5.2-6-10a6 6 0 0 1 12 0c0 4.8-6 10-6 10z" /><circle cx="12" cy="11" r="2" /></svg>
                {t("analytics.tabs.territorial")}
              </button>
              <a
                className="analytics-tab-btn"
                href="/mapa"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z" /><path d="M9 3v15" /><path d="M15 6v15" /></svg>
                {t("analytics.tabs.map")}
              </a>
            </nav>
          </div>

          <div className="analytics-command-side">
            <span className={`analytics-source-badge ${sourceClass}`}>
              <span className="status-dot" aria-hidden="true" />
              {t(
                isLiveSource
                  ? "analytics.source.live"
                  : source === API_ERROR_SOURCE
                    ? "analytics.source.error"
                    : source === LOADING_SOURCE
                      ? "analytics.source.loading"
                      : "analytics.source.demo",
              )}
            </span>
            <div className="analytics-command-actions">
              {currentUser && (
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "var(--text-dim, #9ca3af)",
                    padding: "0 6px",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  👤 {currentUser.name}
                </span>
              )}
              <a className="analytics-header-link" href="/admin">
                {t("analytics.header.adminLink")}
              </a>
              <button type="button" onClick={handleSimulation} title={t("analytics.actions.simulateTitle")} aria-label={t("analytics.actions.simulateAria")}>{t("analytics.actions.simulate")}</button>
              <button type="button" onClick={handleRestore} title={t("analytics.actions.restoreTitle")} aria-label={t("analytics.actions.restoreAria")}>{t("analytics.actions.restore")}</button>
              <button type="button" className="is-export" onClick={handleExportCsv} title={t("analytics.actions.csvTitle")} aria-label={t("analytics.actions.csvAria")}>CSV</button>
              <button type="button" className="is-export" onClick={handleExportExcel} title={t("analytics.actions.excelTitle")} aria-label={t("analytics.actions.excelAria")}>{t("analytics.actions.excel")}</button>
              <button
                type="button"
                className="is-lock"
                onClick={async () => {
                  await logoutAdmin();
                  window.location.href = "/login?next=/datos";
                }}
                title={t("analytics.actions.lockTitle")}
                aria-label={t("analytics.actions.lockAria")}
              >
                {t("analytics.actions.lock")}
              </button>
            </div>
            <ScoringGuide variant="dark" />
            <LanguageSelector />
          </div>
        </div>
      </header>

      <div className="analytics-body">
        {(loading || apiError) && (
          <p className="analytics-notice" role="status">
            {loading && <span>{t("analytics.notice.syncing")}</span>}
            {apiError && (
              <span className="analytics-toolbar-warning">
                {t("analytics.notice.offline")}
              </span>
            )}
          </p>
        )}

        {activeTab === "ai" ? (
          <IntelligenceDashboard
            forceSimulation={source === SIMULATED_SOURCE}
            refreshTrigger={refreshTrigger}
          />
        ) : (
          <>
            <section className="analytics-metric-strip" aria-label={t("analytics.metrics.aria")}>
              <article className="analytics-metric is-primary">
                <span className="analytics-metric-label">{t("analytics.metrics.totalSessions")}</span>
                <strong className="analytics-metric-value">{total}</strong>
                <small>{t("analytics.metrics.cumulativeParticipation")}</small>
              </article>
              <article className="analytics-metric">
                <span className="analytics-metric-label">{t("analytics.metrics.completionRate")}</span>
                <strong className="analytics-metric-value">
                  {round(metrics.completionRate)}
                  <span className="analytics-metric-unit">%</span>
                </strong>
                <div className="analytics-mini-track" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, metrics.completionRate)}%` }} />
                </div>
                <small>
                  {t("analytics.metrics.completedOfTotal", {
                    completed: summary.funnel.completed_sessions,
                    total,
                  })}
                </small>
              </article>
              <article className="analytics-metric">
                <span className="analytics-metric-label">{t("analytics.metrics.abandonmentRate")}</span>
                <strong className="analytics-metric-value">
                  {round(metrics.abandonmentRate)}
                  <span className="analytics-metric-unit">%</span>
                </strong>
                <div className="analytics-mini-track is-danger" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, metrics.abandonmentRate)}%` }} />
                </div>
                <small>
                  {t("analytics.metrics.abandonedCount", {
                    abandoned: summary.funnel.abandoned_sessions,
                  })}
                </small>
              </article>
              <article className="analytics-metric">
                <span className="analytics-metric-label">{t("analytics.metrics.globalAverage")}</span>
                <strong className="analytics-metric-value">
                  {round(metrics.globalAverage)}
                  <span className="analytics-metric-scale">/ 9</span>
                </strong>
                <small>{t("analytics.metrics.competencyAverage")}</small>
              </article>
            </section>

            <section
              className="analytics-executive-charts"
              aria-label={t("analytics.charts.aria")}
            >
              <article className="analytics-panel analytics-chart-panel">
                <div className="analytics-panel-heading">
                  <div>
                    <p className="analytics-eyebrow">{t("analytics.charts.competencyEyebrow")}</p>
                    <h2>{t("analytics.charts.competencyTitle")}</h2>
                  </div>
                </div>
                {chartsAvailable ? (
                  <>
                    <svg
                      className="analytics-chart-svg analytics-competency-chart"
                      viewBox="0 0 420 224"
                      role="img"
                      aria-label={t("analytics.charts.competencyAria")}
                    >
                      {[0, 25, 50, 75, 100].map((value) => {
                        const y = 174 - value * 1.48;
                        return (
                          <g key={value}>
                            <line
                              className="analytics-chart-gridline"
                              x1="44"
                              x2="408"
                              y1={y}
                              y2={y}
                            />
                            <text
                              className="analytics-chart-axis-label"
                              x="36"
                              y={y + 4}
                              textAnchor="end"
                            >
                              {value}%
                            </text>
                          </g>
                        );
                      })}
                      {competencyBars.map((bar, index) => {
                        const x = 68 + index * 88;
                        const height = (bar.percent / 100) * 148;
                        return (
                          <g key={bar.key}>
                            <rect
                              x={x}
                              y={174 - height}
                              width="50"
                              height={height}
                              rx="5"
                              fill={bar.color}
                            />
                            <text
                              className="analytics-chart-value"
                              x={x + 25}
                              y={Math.max(18, 174 - height - 8)}
                              textAnchor="middle"
                            >
                              {round(bar.percent)}%
                            </text>
                            <text
                              className="analytics-chart-category"
                              x={x + 25}
                              y="198"
                              textAnchor="middle"
                            >
                              {bar.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                    <ul className="analytics-chart-legend">
                      {competencyBars.map((bar) => (
                        <li key={bar.key}>
                          <span
                            className="analytics-chart-swatch"
                            style={{ backgroundColor: bar.color }}
                            aria-hidden="true"
                          />
                          <span>{bar.label} · {t(bar.nameKey)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="analytics-chart-empty" role="status">
                    {t(
                      source === API_ERROR_SOURCE
                        ? "analytics.charts.apiError"
                        : "analytics.charts.loading",
                    )}
                  </p>
                )}
              </article>

              <article className="analytics-panel analytics-chart-panel">
                <div className="analytics-panel-heading">
                  <div>
                    <p className="analytics-eyebrow">{t("analytics.charts.evolutionEyebrow")}</p>
                    <h2>{t("analytics.charts.evolutionTitle")}</h2>
                  </div>
                </div>
                {chartsAvailable ? (
                  <>
                    <svg
                      className="analytics-chart-svg analytics-evolution-chart"
                      viewBox="0 0 560 244"
                      role="img"
                      aria-label={t("analytics.charts.evolutionAria")}
                    >
                      <defs>
                        <linearGradient
                          id="analytics-evolution-area"
                          x1="0"
                          x2="0"
                          y1="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor="#0072CE" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#00A3E0" stopOpacity="0.03" />
                        </linearGradient>
                      </defs>
                      {[0, 50, 100].map((value) => {
                        const y = 190 - value * 1.64;
                        return (
                          <g key={value}>
                            <line
                              className="analytics-chart-gridline"
                              x1="46"
                              x2="514"
                              y1={y}
                              y2={y}
                            />
                            <text className="analytics-chart-axis-label" x="38" y={y + 4} textAnchor="end">
                              {value}%
                            </text>
                          </g>
                        );
                      })}
                      <text className="analytics-chart-axis-label" x="520" y="30">
                        {maxEvolutionSessions}
                      </text>
                      <text className="analytics-chart-axis-label" x="520" y="194">0</text>
                      {scoreAreaPath && (
                        <path d={scoreAreaPath} fill="url(#analytics-evolution-area)" />
                      )}
                      {scoreLinePath && (
                        <path
                          className="analytics-evolution-score-line"
                          d={scoreLinePath}
                        />
                      )}
                      {evolutionPoints.length > 1 && (
                        <path
                          className="analytics-evolution-session-line"
                          d={sessionsLinePath}
                        />
                      )}
                      {evolutionPoints.map((point, index) => (
                        <g key={`${point.label}-${index}`}>
                          <circle
                            className="analytics-evolution-score-point"
                            cx={point.x}
                            cy={point.yScore}
                            r="4"
                          >
                            <title>
                              {point.label}: {round(point.averagePercentage)}%{" "}
                              {t("analytics.charts.average")} · {point.sessions}{" "}
                              {t("analytics.charts.evaluations")}
                            </title>
                          </circle>
                          {evolutionPoints.length > 1 && (
                            <circle
                              className="analytics-evolution-session-point"
                              cx={point.x}
                              cy={point.ySessions}
                              r="3"
                            />
                          )}
                        </g>
                      ))}
                      {evolutionPoints
                        .filter(
                          (_, index) =>
                            index === 0 ||
                            index === Math.floor((evolutionPoints.length - 1) / 2) ||
                            index === evolutionPoints.length - 1,
                        )
                        .map((point, index) => (
                          <text
                            className="analytics-chart-axis-label"
                            key={`${point.label}-axis-${index}`}
                            x={point.x}
                            y="222"
                            textAnchor="middle"
                          >
                            {point.label}
                          </text>
                        ))}
                    </svg>
                    <div className="analytics-evolution-legend">
                      <span>
                        <i className="is-score" aria-hidden="true" />
                        {t("analytics.charts.average")}
                      </span>
                      <span>
                        <i className="is-sessions" aria-hidden="true" />
                        {t("analytics.charts.evaluations")}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="analytics-chart-empty" role="status">
                    {t(
                      source === API_ERROR_SOURCE
                        ? "analytics.charts.apiError"
                        : "analytics.charts.loading",
                    )}
                  </p>
                )}
                <p className="analytics-chart-note" role="status">
                  {source === SIMULATED_SOURCE
                    ? t("analytics.charts.demoNote")
                    : source === LIVE_SOURCE
                      ? completedSessions === 0
                        ? t("analytics.charts.liveNoSessions")
                        : completedSessions < 5
                          ? t("analytics.charts.liveFewSessions", {
                              count: completedSessions,
                            })
                          : t("analytics.charts.liveAggregateOnly")
                    : ""}
                </p>
              </article>
            </section>

            <section className="analytics-bento">
              <article className="analytics-panel analytics-traffic-panel">
                <div className="analytics-panel-heading">
                  <div>
                    <p className="analytics-eyebrow">{t("analytics.traffic.eyebrow")}</p>
                    <h2>{t("analytics.traffic.title")}</h2>
                  </div>
                  <span className="analytics-panel-total">
                    {t("analytics.traffic.completed", {
                      count: summary.funnel.completed_sessions,
                    })}
                  </span>
                </div>
                <div className="analytics-stack" role="img" aria-label={t("analytics.traffic.stackAria")}>
                  {classifications.map(([key, count]) => (
                    <span key={key} style={{ width: `${classificationShare(count)}%`, background: STATUS_META[key].color }} />
                  ))}
                </div>
                <ul className="analytics-ledger">
                  {classifications.map(([key, count]) => (
                    <li className="analytics-ledger-row" key={key}>
                      <span className="analytics-ledger-name">
                        <span className="analytics-ledger-dot" aria-hidden="true" style={{ background: STATUS_META[key].color }} />
                        <span>
                          <strong>{t(STATUS_META[key].levelKey)}</strong>
                          <small>{t(STATUS_META[key].hintKey)}</small>
                        </span>
                      </span>
                      <span className="analytics-ledger-count">{count} <small>{t("analytics.traffic.sessionsUnit")}</small></span>
                      <b className="analytics-ledger-pct">{round(classificationShare(count))}%</b>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="analytics-panel">
                <div className="analytics-panel-heading">
                  <div><p className="analytics-eyebrow">{t("analytics.funnel.eyebrow")}</p><h2>{t("analytics.funnel.title")}</h2></div>
                </div>
                <div className="analytics-funnel">
                  {[
                    [t("analytics.funnel.started"), total, 100],
                    [t("analytics.funnel.completed"), summary.funnel.completed_sessions, metrics.completionRate],
                    [t("analytics.funnel.abandoned"), summary.funnel.abandoned_sessions, metrics.abandonmentRate],
                  ].map(([label, value, rate]) => (
                    <div className="analytics-funnel-row" key={label}>
                      <div><span>{label}</span><b>{value}</b></div>
                      <div className="analytics-funnel-track"><span style={{ width: `${rate}%` }} /></div>
                      <small>{round(rate)}%</small>
                    </div>
                  ))}
                </div>
              </article>

              <article className="analytics-panel">
                <div className="analytics-panel-heading">
                  <div>
                    <p className="analytics-eyebrow">{t("analytics.competencies.eyebrow")}</p>
                    <h2>{t("analytics.competencies.title")}</h2>
                  </div>
                </div>
                <div className="analytics-table-wrap">
                  <table className="analytics-table analytics-matrix">
                    <thead>
                      <tr>
                        <th>{t("analytics.competencies.colArea")}</th>
                        <th>{t("analytics.competencies.colCompetency")}</th>
                        <th>{t("analytics.competencies.colProgress")}</th>
                        <th>{t("analytics.competencies.colScore")}</th>
                        <th>{t("analytics.competencies.colStatus")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {CATEGORY_META.map((category) => {
                        const value = Number(summary.category_averages[category.key] || 0);
                        const ratio = category.max ? value / category.max : 0;
                        const status = competencyStatus(ratio, t);
                        return (
                          <tr key={category.key}>
                            <td><strong className="analytics-code">{category.label}</strong></td>
                            <td>{t(category.nameKey)}</td>
                            <td className="analytics-matrix-track">
                              <div className="analytics-progress">
                                <span className={`is-${status.tone}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
                              </div>
                            </td>
                            <td>{round(value)} / {category.max}.0</td>
                            <td><span className={`analytics-tag is-${status.tone}`}>{status.label}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </article>

              <article className="analytics-panel analytics-action-panel">
                <div className="analytics-panel-heading"><div><p className="analytics-eyebrow">{t("analytics.actionsPanel.eyebrow")}</p><h2>{t("analytics.actionsPanel.title")}</h2></div></div>
                <ul className="analytics-action-list">
                  <li><span>01</span><div><strong>{t("analytics.actionsPanel.item1Title", { name: t(weakestCategory.nameKey), code: weakestCategory.label })}</strong><p>{t("analytics.actionsPanel.item1Body")}</p></div></li>
                  <li><span>02</span><div><strong>{action2Title}</strong><p>{t("analytics.actionsPanel.item2Body")}</p></div></li>
                  <li><span>03</span><div><strong>{t("analytics.actionsPanel.item3Title", { rate: round(metrics.abandonmentRate) })}</strong><p>{t("analytics.actionsPanel.item3Body")}</p></div></li>
                </ul>
              </article>

              <article className="analytics-panel analytics-zones-panel">
                <div className="analytics-panel-heading">
                  <div>
                    <p className="analytics-eyebrow">{t("analytics.zones.eyebrow")}</p>
                    <h2>{t("analytics.zones.title")}</h2>
                  </div>
                  <button
                    type="button"
                    className="analytics-zones-toggle"
                    aria-pressed={onlyZonesWithData}
                    onClick={() => setOnlyZonesWithData((current) => !current)}
                  >
                    {t("analytics.zones.onlyWithData")}
                  </button>
                </div>
                <div className="analytics-table-wrap">
                  <table className="analytics-table">
                    <thead><tr><th>{t("analytics.zones.colZone")}</th><th>{t("analytics.zones.colSessions")}</th><th>{t("analytics.zones.colCriticalIndex")}</th><th>{t("analytics.zones.colScore")}</th><th>{t("analytics.zones.colStatus")}</th><th>{t("analytics.zones.colPriority")}</th></tr></thead>
                    <tbody>{visibleZones.map((zone) => <tr key={zone.code}><td><strong>{zone.code}</strong><span>{zone.name}</span></td><td>{zone.total}</td><td>{zone.total_sessions ? `${round(zone.critical_literacy_index)}%` : "—"}</td><td>{zone.total_sessions ? zone.score : "—"}</td><td><span className={`analytics-tag is-${STATUS_META[zone.status].tone}`}>{t(STATUS_META[zone.status].tagKey)}</span></td><td>{STATUS_META[zone.status].priorityKey ? t(STATUS_META[zone.status].priorityKey) : "—"}</td></tr>)}</tbody>
                  </table>
                </div>
              </article>

              <article className="analytics-panel analytics-map-panel">
                <div className="analytics-panel-heading">
                  <div><p className="analytics-eyebrow">{t("analytics.map.eyebrow")}</p><h2>{t("analytics.map.title")}</h2></div>
                  <div className="analytics-map-heading-side">
                    {tilesOffline && (
                      <span className="analytics-map-offline-badge" role="status">
                        Mapa vectorial · Modo LAN sin internet
                        <button
                          type="button"
                          className="analytics-map-retry"
                          onClick={() => {
                            setTilesOffline(false);
                            setTilesLoaded(false);
                          }}
                        >
                          Reintentar
                        </button>
                      </span>
                    )}
                    <span className="analytics-panel-total">{t("analytics.map.country")}</span>
                  </div>
                </div>
                <PanamaVectorMapBase
                  center={[9.05, -79.55]}
                  zoom={9}
                  className="analytics-map"
                  showStatus={false}
                  tilesOffline={tilesOffline}
                  tilesLoaded={tilesLoaded}
                  onTilesOfflineChange={setTilesOffline}
                  onTilesLoadedChange={setTilesLoaded}
                >
                  {zones.map((zone) => (
                    <CircleMarker key={zone.code} center={zone.position} radius={12} pathOptions={{ color: STATUS_META[zone.status].color, fillColor: STATUS_META[zone.status].color, fillOpacity: 0.75 }}>
                      <Tooltip direction="top" offset={[0, -6]}>
                        <strong>{zone.code} · {zone.name}</strong><br />{zone.total_sessions ? t("analytics.map.popupStats", { total: zone.total, index: round(zone.critical_literacy_index) }) : t("mapa.popup.noData")}
                      </Tooltip>
                      <Popup><strong>{zone.code} · {zone.name}</strong><br />{zone.total_sessions ? t("analytics.map.popupStats", { total: zone.total, index: round(zone.critical_literacy_index) }) : t("mapa.popup.noData")}<br />{t("analytics.map.popupStatus", { status: t(STATUS_META[zone.status].tagKey) })}</Popup>
                    </CircleMarker>
                  ))}
                </PanamaVectorMapBase>
              </article>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
