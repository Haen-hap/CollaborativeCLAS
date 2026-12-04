import { PANAMA_METRO_GRID_GEOJSON } from "./panamaOfflineBasemap.js";

export const PANAMA_METRO_CENTER = [9.03, -79.5];

const MAP_BOUNDS = {
  minLat: 8.92,
  maxLat: 9.105,
  minLng: -79.625,
  maxLng: -79.36,
};

const DECLINED_ZONE_CODE = "DECLINED";

export const COLOR_CODE_LEVELS = {
  CRITICAL: {
    key: "CRITICAL",
    color: "#EF4444",
    labelKey: "mapa.level.critical",
    shortKey: "mapa.level.criticalShort",
    range: ">= 50",
  },
  HIGH: {
    key: "HIGH",
    color: "#F97316",
    labelKey: "mapa.level.high",
    shortKey: "mapa.level.highShort",
    range: "30 - 49.99",
  },
  MODERATE: {
    key: "MODERATE",
    color: "#F59E0B",
    labelKey: "mapa.level.moderate",
    shortKey: "mapa.level.moderateShort",
    range: "15 - 29.99",
  },
  LOW: {
    key: "LOW",
    color: "#10B981",
    labelKey: "mapa.level.low",
    shortKey: "mapa.level.lowShort",
    range: "0 - 14.99",
  },
  NO_DATA: {
    key: "NO_DATA",
    color: "#64748B",
    labelKey: "mapa.level.noData",
    shortKey: "mapa.level.noDataShort",
    range: "0 sessions",
  },
};

export const RISK_LEVELS = COLOR_CODE_LEVELS;
export const COLOR_CODE_LEVEL_ORDER = [
  "CRITICAL",
  "HIGH",
  "MODERATE",
  "LOW",
  "NO_DATA",
];

export const VULNERABILITY_CATEGORIES = [
  {
    key: "c1",
    label: "C1",
    averageField: "avg_c1_visual_signs",
    nameKey: "analytics.competency.c1",
    max: 2,
  },
  {
    key: "c2",
    label: "C2",
    averageField: "avg_c2_sentence_comprehension",
    nameKey: "analytics.competency.c2",
    max: 2,
  },
  {
    key: "c3",
    label: "C3",
    averageField: "avg_c3_mobile_icons",
    nameKey: "analytics.competency.c3",
    max: 2,
  },
  {
    key: "c4",
    label: "C4",
    averageField: "avg_c4_cybersecurity",
    nameKey: "analytics.competency.c4",
    max: 3,
  },
];

export const PANAMA_ZONE_CENTROIDS = {
  Z001: [8.9775, -79.532],
  Z002: [9.006, -79.52],
  Z003: [8.96, -79.549],
  Z004: [8.983, -79.527],
  Z005: [8.97, -79.535],
  Z006: [8.951, -79.543],
  Z007: [8.96, -79.537],
  Z008: [8.951, -79.534],
  Z009: [9.018, -79.525],
  Z010: [8.992, -79.506],
  Z011: [9.006, -79.49],
  Z012: [9.02, -79.487],
  Z013: [9.035, -79.45],
  Z014: [9.083, -79.383],
  Z015: [9.098, -79.405],
  Z016: [9.068, -79.432],
  Z017: [9.05, -79.405],
  Z018: [9.055, -79.465],
  Z019: [9.09, -79.53],
  Z020: [9.1, -79.615],
  Z021: [9.098, -79.555],
  Z022: [9.08, -79.37],
  Z023: [9.04, -79.37],
  Z024: [9.03, -79.435],
  Z025: [9.065, -79.5],
  Z026: [9.055, -79.505],
  Z027: [9.05, -79.47],
  Z028: [9.04, -79.485],
  Z029: [9.06, -79.52],
  Z030: [9.06, -79.48],
  Z031: [9.04, -79.51],
  Z032: [9.05, -79.53],
  Z033: [9.07, -79.53],
  Z034: [8.995, -79.54],
  Z035: [9.01, -79.46],
  Z036: [9.07, -79.45],
};

export const ZONE_CENTROIDS = PANAMA_ZONE_CENTROIDS;
export const OFFLINE_ZONE_CENTROIDS = PANAMA_ZONE_CENTROIDS;

const ZONE_NAMES = {
  Z001: "Curundú",
  Z002: "Bethania",
  Z003: "Ancón",
  Z004: "Bella Vista",
  Z005: "Calidonia",
  Z006: "El Chorrillo",
  Z007: "Santa Ana",
  Z008: "San Felipe",
  Z009: "Pueblo Nuevo",
  Z010: "San Francisco",
  Z011: "Parque Lefevre",
  Z012: "Río Abajo",
  Z013: "Juan Díaz",
  Z014: "Tocumen",
  Z015: "Las Mañanitas",
  Z016: "Pedregal",
  Z017: "24 de Diciembre",
  Z018: "Ernesto Córdoba Campos",
  Z019: "Las Cumbres",
  Z020: "Chilibre",
  Z021: "Alcalde Díaz",
  Z022: "Pacora",
  Z023: "San Martín",
  Z024: "Don Bosco",
  Z025: "Belisario Frías",
  Z026: "Belisario Porras",
  Z027: "José Domingo Espinar",
  Z028: "Mateo Iturralde",
  Z029: "Omar Torrijos",
  Z030: "Rufina Alfaro",
  Z031: "Victoriano Lorenzo",
  Z032: "Amelia Denis de Icaza",
  Z033: "Arnulfo Arias",
  Z034: "Samaria",
  Z035: "Zona 035",
  Z036: "Zona 036",
};

export const PANAMA_ZONES_CATALOG = Object.keys(PANAMA_ZONE_CENTROIDS).map(
  (code) => ({
    code,
    name: ZONE_NAMES[code],
    position: PANAMA_ZONE_CENTROIDS[code],
  }),
);

export const PANAMA_ZONES = PANAMA_ZONES_CATALOG;

function toFiniteNumber(value, fallback = 0) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function toWholeNumber(value, fallback = 0) {
  return Math.max(0, Math.trunc(toFiniteNumber(value, fallback)));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round(toFiniteNumber(value, 0) * factor) / factor;
}

function normalizeCode(value) {
  return String(value ?? "").trim().toUpperCase();
}

export function isValidLatLng(value) {
  const candidate = Array.isArray(value)
    ? value
    : value && typeof value === "object"
      ? [value.lat, value.lng ?? value.lon]
      : null;

  if (!Array.isArray(candidate) || candidate.length < 2) return false;

  const lat = candidate[0];
  const lng = candidate[1];

  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function sanitizeLatLng(value) {
  if (!isValidLatLng(value)) return null;
  const candidate = Array.isArray(value)
    ? value
    : [value.lat, value.lng ?? value.lon];
  return [Number(candidate[0]), Number(candidate[1])];
}

export const normalizeLatLng = sanitizeLatLng;

function hashString(value) {
  let hash = 0;
  const text = String(value ?? "");
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function deterministicFallbackPosition(code) {
  const hash = hashString(code);
  const latSteps = 19;
  const lngSteps = 27;
  const lat =
    MAP_BOUNDS.minLat +
    0.01 +
    ((hash % latSteps) / (latSteps - 1)) *
      (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat - 0.02);
  const lng =
    MAP_BOUNDS.minLng +
    0.01 +
    ((Math.floor(hash / latSteps) % lngSteps) / (lngSteps - 1)) *
      (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng - 0.02);
  return [roundTo(lat, 5), roundTo(lng, 5)];
}

export function getZoneCoordinates(code) {
  const normalized = normalizeCode(code);
  if (!normalized || normalized === DECLINED_ZONE_CODE) return null;

  const known = sanitizeLatLng(PANAMA_ZONE_CENTROIDS[normalized]);
  if (known) return known;

  const fallback = deterministicFallbackPosition(normalized);
  return sanitizeLatLng(fallback) ? fallback : [...PANAMA_METRO_CENTER];
}

export const getZonePosition = getZoneCoordinates;
export const resolveZonePosition = getZoneCoordinates;

export function getRiskLevel(totalSessions, criticalLiteracyIndex) {
  const total = toWholeNumber(totalSessions);
  if (total === 0) return "NO_DATA";

  const index = clamp(toFiniteNumber(criticalLiteracyIndex), 0, 100);
  if (index >= 50) return "CRITICAL";
  if (index >= 30) return "HIGH";
  if (index >= 15) return "MODERATE";
  return "LOW";
}

export const classifyRiskLevel = getRiskLevel;
export const getZoneStatus = getRiskLevel;

export function getLevelMeta(level) {
  return COLOR_CODE_LEVELS[level] ?? COLOR_CODE_LEVELS.NO_DATA;
}

function categoryRatios(source) {
  return VULNERABILITY_CATEGORIES.map((category) => ({
    category,
    ratio:
      toFiniteNumber(source?.[category.averageField]) / category.max,
  }));
}

export function calculateWeakestCategory(source) {
  const ratios = categoryRatios(source);
  let weakest = ratios[0];
  for (const item of ratios.slice(1)) {
    if (item.ratio < weakest.ratio) weakest = item;
  }
  return weakest?.category?.key ?? null;
}

function buildRankingIndex(rankingResponse) {
  const rows = Array.isArray(rankingResponse)
    ? rankingResponse
    : Array.isArray(rankingResponse?.zones)
      ? rankingResponse.zones
      : [];

  const index = new Map();
  for (const row of rows) {
    const code = normalizeCode(row?.zone_code ?? row?.code);
    if (!code || code === DECLINED_ZONE_CODE) continue;
    index.set(code, row);
  }
  return index;
}

export function mergeZonesWithRanking(zonesCatalog, rankingResponse) {
  const catalogRows = Array.isArray(zonesCatalog) ? zonesCatalog : [];
  const rankingIndex = buildRankingIndex(rankingResponse);
  const catalogByCode = new Map();
  const orderedCodes = [];

  for (const zone of catalogRows) {
    const code = normalizeCode(zone?.code ?? zone?.zone_code);
    if (!code || code === DECLINED_ZONE_CODE || catalogByCode.has(code)) {
      continue;
    }
    catalogByCode.set(code, zone);
    orderedCodes.push(code);
  }

  for (const code of rankingIndex.keys()) {
    if (!catalogByCode.has(code)) {
      catalogByCode.set(code, null);
      orderedCodes.push(code);
    }
  }

  return orderedCodes.map((code) => {
    const catalogZone = catalogByCode.get(code) || {};
    const ranking = rankingIndex.get(code) || {};
    const totalSessions = toWholeNumber(ranking.total_sessions);
    const redSessions = toWholeNumber(ranking.red_sessions);
    const yellowSessions = toWholeNumber(ranking.yellow_sessions);
    const greenSessions = toWholeNumber(ranking.green_sessions);
    const avgC1 = toFiniteNumber(ranking.avg_c1_visual_signs);
    const avgC2 = toFiniteNumber(ranking.avg_c2_sentence_comprehension);
    const avgC3 = toFiniteNumber(ranking.avg_c3_mobile_icons);
    const avgC4 = toFiniteNumber(ranking.avg_c4_cybersecurity);
    const computedCriticalIndex =
      totalSessions > 0 ? (redSessions / totalSessions) * 100 : 0;
    const criticalLiteracyIndex = clamp(
      ranking.critical_literacy_index == null
        ? computedCriticalIndex
        : toFiniteNumber(ranking.critical_literacy_index, computedCriticalIndex),
      0,
      100,
    );
    const computedAverage = avgC1 + avgC2 + avgC3 + avgC4;
    const avgTotalScore = clamp(
      ranking.avg_total_score == null
        ? computedAverage
        : toFiniteNumber(ranking.avg_total_score, computedAverage),
      0,
      9,
    );
    const categorySource = {
      avg_c1_visual_signs: avgC1,
      avg_c2_sentence_comprehension: avgC2,
      avg_c3_mobile_icons: avgC3,
      avg_c4_cybersecurity: avgC4,
    };
    const weakestCategory =
      ranking.weakest_category ||
      (totalSessions > 0 ? calculateWeakestCategory(categorySource) : null);
    const catalogPosition =
      sanitizeLatLng(catalogZone.position) ||
      sanitizeLatLng([catalogZone.lat, catalogZone.lng]);
    const position =
      catalogPosition ||
      getZoneCoordinates(code) ||
      [...PANAMA_METRO_CENTER];
    const level = getRiskLevel(totalSessions, criticalLiteracyIndex);

    return {
      ...ranking,
      code,
      name: catalogZone.name || ranking.zone_name || code,
      zone_code: code,
      zone_name: catalogZone.name || ranking.zone_name || code,
      total_sessions: totalSessions,
      red_sessions: redSessions,
      yellow_sessions: yellowSessions,
      green_sessions: greenSessions,
      avg_total_score: avgTotalScore,
      avg_c1_visual_signs: avgC1,
      avg_c2_sentence_comprehension: avgC2,
      avg_c3_mobile_icons: avgC3,
      avg_c4_cybersecurity: avgC4,
      weakest_category: weakestCategory,
      critical_literacy_index: criticalLiteracyIndex,
      vulnerability_rank:
        ranking.vulnerability_rank == null
          ? null
          : toWholeNumber(ranking.vulnerability_rank) || null,
      level,
      risk_level: level,
      color: getLevelMeta(level).color,
      position,
      lat: position[0],
      lng: position[1],
    };
  });
}

const SIMULATION_CRITICAL_INDEXES = [
  62, 18, 35, 24, 8, 54, 41, 12, 47, 29, 21, 33, 51, 58, 67, 44, 38, 26, 31,
  16, 23, 49, 36, 55, 52, 43, 46, 27, 34, 19, 25, 37, 56, 11, 0, 0,
];

export function buildSimulatedMapRanking() {
  const zones = PANAMA_ZONES_CATALOG.map((zone, index) => {
    const totalSessions =
      index >= SIMULATION_CRITICAL_INDEXES.length - 2
        ? 0
        : 12 + ((index * 7 + 5) % 46);
    const criticalIndex = totalSessions
      ? SIMULATION_CRITICAL_INDEXES[index]
      : 0;
    const redSessions = Math.round((totalSessions * criticalIndex) / 100);
    const yellowSessions = Math.round(
      totalSessions * (0.34 - (criticalIndex / 100) * 0.12),
    );
    const greenSessions = Math.max(
      0,
      totalSessions - redSessions - yellowSessions,
    );
    const progress = totalSessions ? 1 - criticalIndex / 100 : 0;
    const avgC1 = roundTo(0.45 + progress * 1.4 >= 2 ? 2 : 0.45 + progress * 1.4);
    const avgC2 =
      totalSessions > 0
        ? roundTo(clamp(0.55 + progress * 1.3, 0, 2))
        : 0;
    const avgC3 =
      totalSessions > 0
        ? roundTo(clamp(0.35 + progress * 1.45, 0, 2))
        : 0;
    const avgC4 =
      totalSessions > 0
        ? roundTo(clamp(0.3 + progress * 2.45, 0, 3))
        : 0;
    const categorySource = {
      avg_c1_visual_signs: avgC1,
      avg_c2_sentence_comprehension: avgC2,
      avg_c3_mobile_icons: avgC3,
      avg_c4_cybersecurity: avgC4,
    };
    return {
      zone_code: zone.code,
      zone_name: zone.name,
      total_sessions: totalSessions,
      red_sessions: redSessions,
      yellow_sessions: yellowSessions,
      green_sessions: greenSessions,
      avg_total_score: roundTo(avgC1 + avgC2 + avgC3 + avgC4),
      avg_c1_visual_signs: avgC1,
      avg_c2_sentence_comprehension: avgC2,
      avg_c3_mobile_icons: avgC3,
      avg_c4_cybersecurity: avgC4,
      weakest_category:
        totalSessions > 0 ? calculateWeakestCategory(categorySource) : null,
      critical_literacy_index: criticalIndex,
      vulnerability_rank: index + 1,
      dense_vulnerability_rank: index + 1,
    };
  });

  const assessedZones = zones.filter((zone) => zone.total_sessions > 0);
  const globalAverage =
    assessedZones.length > 0
      ? roundTo(
          assessedZones.reduce(
            (sum, zone) => sum + zone.critical_literacy_index,
            0,
          ) / assessedZones.length,
        )
      : 0;

  return {
    global_avg_critical_index: globalAverage,
    zones,
  };
}

export function normalizeSearchText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function filterMapZones(zones, { level = "ALL", query = "" } = {}) {
  const rows = Array.isArray(zones) ? zones : [];
  const normalizedLevel = normalizeCode(level) || "ALL";
  const normalizedQuery = normalizeSearchText(query);

  return rows.filter((zone) => {
    const code = normalizeCode(zone?.zone_code ?? zone?.code);
    if (!code || code === DECLINED_ZONE_CODE) return false;

    const zoneLevel = normalizeCode(zone?.level ?? zone?.risk_level);
    if (normalizedLevel !== "ALL" && zoneLevel !== normalizedLevel) {
      return false;
    }

    if (!normalizedQuery) return true;

    const haystack = normalizeSearchText(
      `${zone?.zone_name ?? zone?.name ?? ""} ${code}`,
    );
    return haystack.includes(normalizedQuery);
  });
}

export function countZonesByLevel(zones) {
  const counts = {
    ALL: 0,
    CRITICAL: 0,
    HIGH: 0,
    MODERATE: 0,
    LOW: 0,
    NO_DATA: 0,
  };

  for (const zone of Array.isArray(zones) ? zones : []) {
    const code = normalizeCode(zone?.zone_code ?? zone?.code);
    if (!code || code === DECLINED_ZONE_CODE) continue;
    counts.ALL += 1;
    const level = normalizeCode(zone?.level ?? zone?.risk_level);
    if (Object.hasOwn(counts, level) && level !== "ALL") counts[level] += 1;
  }

  return counts;
}

export function getGlobalCriticalAverage(zones, rankingResponse) {
  const rankingAverage = toFiniteNumber(
    rankingResponse?.global_avg_critical_index,
    Number.NaN,
  );
  if (Number.isFinite(rankingAverage)) {
    return clamp(rankingAverage, 0, 100);
  }

  const assessed = (Array.isArray(zones) ? zones : []).filter(
    (zone) => toWholeNumber(zone?.total_sessions) > 0,
  );
  if (assessed.length === 0) return 0;

  return clamp(
    assessed.reduce(
      (sum, zone) => sum + toFiniteNumber(zone?.critical_literacy_index),
      0,
    ) / assessed.length,
    0,
    100,
  );
}

export function getMapTileBounds() {
  return { ...MAP_BOUNDS };
}

export function getBasemapGridBounds() {
  const coordinates =
    PANAMA_METRO_GRID_GEOJSON?.features?.flatMap((feature) =>
      (feature?.geometry?.coordinates || []).flat(2),
    ) || [];
  const lngs = coordinates
    .filter((_, index) => index % 2 === 0)
    .filter((value) => Number.isFinite(value));
  const lats = coordinates
    .filter((_, index) => index % 2 === 1)
    .filter((value) => Number.isFinite(value));
  return {
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats),
    minLng: Math.min(...lngs),
    maxLng: Math.max(...lngs),
  };
}
