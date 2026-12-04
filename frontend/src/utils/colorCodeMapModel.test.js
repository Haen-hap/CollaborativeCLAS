import assert from "node:assert/strict";
import test from "node:test";
import {
  COLOR_CODE_LEVELS,
  PANAMA_METRO_CENTER,
  PANAMA_ZONE_CENTROIDS,
  PANAMA_ZONES_CATALOG,
  buildSimulatedMapRanking,
  calculateWeakestCategory,
  countZonesByLevel,
  filterMapZones,
  getGlobalCriticalAverage,
  getLevelMeta,
  getRiskLevel,
  getZoneCoordinates,
  isValidLatLng,
  mergeZonesWithRanking,
  sanitizeLatLng,
} from "./colorCodeMapModel.js";

const BASEMAP_BOUNDS = {
  minLat: 8.92,
  maxLat: 9.105,
  minLng: -79.625,
  maxLng: -79.36,
};

test("offline dictionary covers Z001..Z036 with valid basemap coordinates", () => {
  const codes = Object.keys(PANAMA_ZONE_CENTROIDS);
  assert.equal(codes.length, 36);
  assert.equal(PANAMA_ZONES_CATALOG.length, 36);

  for (let index = 1; index <= 36; index += 1) {
    const code = `Z${String(index).padStart(3, "0")}`;
    const coordinates = getZoneCoordinates(code);
    assert.ok(isValidLatLng(coordinates), `${code} valid coordinates`);
    assert.ok(
      coordinates[0] >= BASEMAP_BOUNDS.minLat &&
        coordinates[0] <= BASEMAP_BOUNDS.maxLat,
      `${code} latitude inside basemap`,
    );
    assert.ok(
      coordinates[1] >= BASEMAP_BOUNDS.minLng &&
        coordinates[1] <= BASEMAP_BOUNDS.maxLng,
      `${code} longitude inside basemap`,
    );
  }
});

test("coordinate validation never leaks NaN or null to Leaflet", () => {
  assert.equal(isValidLatLng([9.03, -79.5]), true);
  assert.equal(isValidLatLng([Number.NaN, -79.5]), false);
  assert.equal(isValidLatLng([91, -79.5]), false);
  assert.equal(isValidLatLng([9.03, -181]), false);
  assert.equal(isValidLatLng(null), false);
  assert.equal(sanitizeLatLng(["9.03", "-79.5"]), null);
  assert.equal(getZoneCoordinates("DECLINED"), null);

  const first = getZoneCoordinates("UNKNOWN_ZONE");
  const second = getZoneCoordinates("UNKNOWN_ZONE");
  assert.deepEqual(first, second);
  assert.ok(isValidLatLng(first));
  assert.deepEqual(getZoneCoordinates(""), null);
  assert.notDeepEqual(first, PANAMA_METRO_CENTER);
});

test("five-state risk scale uses the exact thresholds and colors", () => {
  assert.equal(getRiskLevel(1, 50), "CRITICAL");
  assert.equal(getRiskLevel(1, 80), "CRITICAL");
  assert.equal(getRiskLevel(1, 49.99), "HIGH");
  assert.equal(getRiskLevel(1, 30), "HIGH");
  assert.equal(getRiskLevel(1, 29.99), "MODERATE");
  assert.equal(getRiskLevel(1, 15), "MODERATE");
  assert.equal(getRiskLevel(1, 14.99), "LOW");
  assert.equal(getRiskLevel(1, 0), "LOW");
  assert.equal(getRiskLevel(0, 99), "NO_DATA");
  assert.equal(getRiskLevel("0", 99), "NO_DATA");
  assert.equal(getRiskLevel(Number.NaN, 99), "NO_DATA");

  assert.equal(COLOR_CODE_LEVELS.CRITICAL.color, "#EF4444");
  assert.equal(COLOR_CODE_LEVELS.HIGH.color, "#F97316");
  assert.equal(COLOR_CODE_LEVELS.MODERATE.color, "#F59E0B");
  assert.equal(COLOR_CODE_LEVELS.LOW.color, "#10B981");
  assert.equal(COLOR_CODE_LEVELS.NO_DATA.color, "#64748B");
  assert.equal(getLevelMeta("CRITICAL").key, "CRITICAL");
  assert.equal(getLevelMeta("MISSING").key, "NO_DATA");
});

test("weakest_category is normalized against real maximums 2, 2, 2, 3", () => {
  assert.equal(
    calculateWeakestCategory({
      avg_c1_visual_signs: 1.8,
      avg_c2_sentence_comprehension: 0.8,
      avg_c3_mobile_icons: 1.9,
      avg_c4_cybersecurity: 2.1,
    }),
    "c2",
  );
  assert.equal(
    calculateWeakestCategory({
      avg_c1_visual_signs: 1.8,
      avg_c2_sentence_comprehension: 1.8,
      avg_c3_mobile_icons: 1.8,
      avg_c4_cybersecurity: 1.8,
    }),
    "c4",
  );
  assert.equal(
    calculateWeakestCategory({
      avg_c1_visual_signs: 0,
      avg_c2_sentence_comprehension: 0,
      avg_c3_mobile_icons: 0,
      avg_c4_cybersecurity: 0,
    }),
    "c1",
  );
});

test("mergeZonesWithRanking joins catalog and ranking without DECLINED", () => {
  const catalog = [
    { code: "Z001", name: "Curundú" },
    { code: "Z002", name: "Bethania" },
    { code: "DECLINED", name: "Location declined" },
  ];
  const ranking = {
    global_avg_critical_index: 42.5,
    zones: [
      {
        zone_code: "Z001",
        zone_name: "Curundú",
        total_sessions: 10,
        red_sessions: 6,
        yellow_sessions: 3,
        green_sessions: 1,
        avg_total_score: 3.5,
        avg_c1_visual_signs: 1.5,
        avg_c2_sentence_comprehension: 1.2,
        avg_c3_mobile_icons: 0.4,
        avg_c4_cybersecurity: 1.1,
        weakest_category: null,
        critical_literacy_index: 60,
        vulnerability_rank: 1,
      },
      {
        zone_code: "DECLINED",
        zone_name: "Location declined",
        total_sessions: 4,
        red_sessions: 4,
        yellow_sessions: 0,
        green_sessions: 0,
        avg_total_score: 1,
        avg_c1_visual_signs: 0,
        avg_c2_sentence_comprehension: 0,
        avg_c3_mobile_icons: 0,
        avg_c4_cybersecurity: 0,
        weakest_category: "c1",
        critical_literacy_index: 100,
        vulnerability_rank: 1,
      },
    ],
  };

  const merged = mergeZonesWithRanking(catalog, ranking);
  assert.equal(merged.length, 2);
  assert.deepEqual(
    merged.map((zone) => zone.zone_code),
    ["Z001", "Z002"],
  );

  const curundu = merged.find((zone) => zone.zone_code === "Z001");
  assert.equal(curundu.level, "CRITICAL");
  assert.equal(curundu.color, "#EF4444");
  assert.equal(curundu.weakest_category, "c3");
  assert.equal(curundu.total_sessions, 10);
  assert.ok(isValidLatLng(curundu.position));

  const bethania = merged.find((zone) => zone.zone_code === "Z002");
  assert.equal(bethania.level, "NO_DATA");
  assert.equal(bethania.total_sessions, 0);
  assert.equal(bethania.critical_literacy_index, 0);
  assert.equal(bethania.weakest_category, null);
  assert.ok(isValidLatLng(bethania.position));
  assert.equal(getGlobalCriticalAverage(merged, ranking), 42.5);
});

test("mergeZonesWithRanking tolerates malformed numeric ranking fields", () => {
  const merged = mergeZonesWithRanking(
    [{ code: "Z003", name: "Ancón" }],
    {
      zones: [
        {
          zone_code: "Z003",
          zone_name: "Ancón",
          total_sessions: "7",
          red_sessions: "3",
          yellow_sessions: "2",
          green_sessions: "2",
          avg_total_score: "NaN",
          avg_c1_visual_signs: "1",
          avg_c2_sentence_comprehension: "1",
          avg_c3_mobile_icons: "1",
          avg_c4_cybersecurity: "1.5",
          weakest_category: null,
          critical_literacy_index: "51",
          vulnerability_rank: "2",
        },
      ],
    },
  );

  assert.equal(merged[0].total_sessions, 7);
  assert.equal(merged[0].avg_total_score, 4.5);
  assert.equal(merged[0].level, "CRITICAL");
  assert.equal(merged[0].weakest_category, "c1");
  assert.ok(Number.isFinite(merged[0].lat));
  assert.ok(Number.isFinite(merged[0].lng));
});

test("buildSimulatedMapRanking provides deterministic demo data for all zones", () => {
  const simulation = buildSimulatedMapRanking();
  assert.equal(simulation.zones.length, 36);
  assert.ok(Number.isFinite(simulation.global_avg_critical_index));
  assert.ok(
    simulation.zones.some((zone) => zone.level == null && zone.total_sessions === 0),
  );

  const merged = mergeZonesWithRanking(
    PANAMA_ZONES_CATALOG,
    simulation,
  );
  assert.equal(merged.length, 36);
  assert.ok(merged.some((zone) => zone.level === "CRITICAL"));
  assert.ok(merged.some((zone) => zone.level === "HIGH"));
  assert.ok(merged.some((zone) => zone.level === "MODERATE"));
  assert.ok(merged.some((zone) => zone.level === "LOW"));
  assert.ok(merged.some((zone) => zone.level === "NO_DATA"));
  assert.ok(merged.every((zone) => isValidLatLng(zone.position)));
});

test("filterMapZones filters by level and accent-insensitive name or code", () => {
  const zones = mergeZonesWithRanking(PANAMA_ZONES_CATALOG, {
    zones: [
      {
        zone_code: "Z001",
        zone_name: "Curundú",
        total_sessions: 10,
        red_sessions: 6,
        yellow_sessions: 3,
        green_sessions: 1,
        critical_literacy_index: 60,
        vulnerability_rank: 1,
      },
      {
        zone_code: "Z002",
        zone_name: "Bethania",
        total_sessions: 10,
        red_sessions: 1,
        yellow_sessions: 4,
        green_sessions: 5,
        critical_literacy_index: 10,
        vulnerability_rank: 2,
      },
      {
        zone_code: "Z006",
        zone_name: "El Chorrillo",
        total_sessions: 0,
        red_sessions: 0,
        yellow_sessions: 0,
        green_sessions: 0,
        critical_literacy_index: 0,
        vulnerability_rank: 3,
      },
    ],
  });

  assert.equal(filterMapZones(zones, { level: "ALL" }).length, 36);
  assert.deepEqual(
    filterMapZones(zones, { level: "CRITICAL" }).map((zone) => zone.zone_code),
    ["Z001"],
  );
  assert.deepEqual(
    filterMapZones(zones, { level: "LOW" }).map((zone) => zone.zone_code),
    ["Z002"],
  );
  assert.deepEqual(
    filterMapZones(zones, { level: "ALL", query: "curundu" }).map(
      (zone) => zone.zone_code,
    ),
    ["Z001"],
  );
  assert.deepEqual(
    filterMapZones(zones, { level: "ALL", query: "CHORRILLO" }).map(
      (zone) => zone.zone_code,
    ),
    ["Z006"],
  );
  assert.deepEqual(
    filterMapZones(zones, { level: "ALL", query: "z002" }).map(
      (zone) => zone.zone_code,
    ),
    ["Z002"],
  );
  assert.equal(
    filterMapZones(zones, { level: "ALL", query: "no-existe" }).length,
    0,
  );
  assert.equal(
    filterMapZones(
      [{ zone_code: "DECLINED", zone_name: "Location declined", level: "LOW" }],
      { level: "ALL" },
    ).length,
    0,
  );

  const counts = countZonesByLevel(zones);
  assert.equal(counts.ALL, 36);
  assert.equal(counts.CRITICAL, 1);
  assert.equal(counts.LOW, 1);
  assert.equal(counts.NO_DATA, 34);
});
