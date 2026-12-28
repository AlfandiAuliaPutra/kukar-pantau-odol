import {
  VIOLATION_CHECKLIST_META,
  type DashboardFilters,
  type ViolationRecord,
} from '../types/odol';

export interface RankedItem {
  label: string;
  count: number;
  pct: number;
  sublabel?: string;
  color?: string;
}

export interface RouteItem {
  route: string;
  asal: string;
  tujuan: string;
  count: number;
  pct: number;
}

export interface DailyPoint {
  date: string;
  label: string;
  total: number;
  od: number;
  ol: number;
  other: number;
}

export interface HourlyPoint {
  hour: string;
  label: string;
  count: number;
  isRestricted: boolean;
}

export interface DashboardAnalytics {
  total: number;
  odCount: number;
  olCount: number;
  otherCount: number;
  jamOpsCount: number;
  uniquePlates: number;
  repeatPlatesCount: number;
  ktCount: number;
  outsideKtCount: number;
  topProvince: RankedItem | null;
  topKtRegency: RankedItem | null;
  topCargo: RankedItem | null;
  topRoute: RouteItem | null;
  topLocation: RankedItem | null;
  topViolation: RankedItem | null;
  byProvince: RankedItem[];
  byKtRegency: RankedItem[];
  byRoute: RouteItem[];
  byOrigin: RankedItem[];
  byDestination: RankedItem[];
  byCargo: RankedItem[];
  byVehicleType: RankedItem[];
  byLocation: RankedItem[];
  byChecklist: RankedItem[];
  byCategory: RankedItem[];
  dailyTrend: DailyPoint[];
  hourlyDistribution: HourlyPoint[];
  repeatPlatesList: Array<{ plate: string; province: string; regency: string; count: number }>;
}

export function filterRecords(
  records: ViolationRecord[],
  filters: DashboardFilters
): ViolationRecord[] {
  const q = filters.search.trim().toLowerCase();

  return records.filter((r) => {
    if (filters.dateFrom && r.tanggal && r.tanggal < filters.dateFrom) return false;
    if (filters.dateTo && r.tanggal && r.tanggal > filters.dateTo) return false;
    if (filters.province && r.provinsiPlat !== filters.province) return false;
    if (filters.ktRegency && r.wilayahPlat !== filters.ktRegency) return false;
    if (filters.cargo && r.muatan !== filters.cargo) return false;
    if (filters.location && r.lokasiTemuan !== filters.location) return false;

    if (filters.category === 'OD' && !r.hasOD) return false;
    if (filters.category === 'OL' && !r.hasOL) return false;
    if (filters.category === 'OTHER' && !r.hasOther) return false;

    if (q) {
      const hay = [
        r.nomorPolisi,
        r.provinsiPlat,
        r.wilayahPlat,
        r.perusahaan,
        r.muatan,
        r.namaPengemudi,
        r.asal,
        r.tujuan,
        r.lokasiTemuan,
        r.namaPetugas,
        r.catatanPetugas,
        r.pelanggaranLainnya,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

function rankMap(map: Map<string, number>, total: number): RankedItem[] {
  return Array.from(map.entries())
    .map(([label, count]) => ({
      label,
      count,
      pct: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'id'));
}

function formatShortDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${Number(m[3])} ${months[Number(m[2]) - 1] ?? m[2]}`;
}

export function computeAnalytics(records: ViolationRecord[]): DashboardAnalytics {
  const total = records.length;
  let odCount = 0;
  let olCount = 0;
  let otherCount = 0;
  let jamOpsCount = 0;
  let ktCount = 0;
  let outsideKtCount = 0;

  const plateCounts = new Map<
    string,
    { plate: string; province: string; regency: string; count: number }
  >();
  const provinceMap = new Map<string, number>();
  const ktRegencyMap = new Map<string, number>();
  const cargoMap = new Map<string, number>();
  const vehicleMap = new Map<string, number>();
  const locationMap = new Map<string, number>();
  const originMap = new Map<string, number>();
  const destMap = new Map<string, number>();
  const routeMap = new Map<string, { asal: string; tujuan: string; count: number }>();
  const checklistMap = new Map<string, number>();
  const dailyMap = new Map<string, { total: number; od: number; ol: number; other: number }>();
  const hourlyCounts = Array<number>(24).fill(0);

  let otherTextCount = 0;

  for (const r of records) {
    if (r.hasOD) odCount++;
    if (r.hasOL) olCount++;
    if (r.hasOther) otherCount++;
    if (r.pelanggaranJamOps) jamOpsCount++;

    const normPlate = r.nomorPolisi.replace(/\s+/g, '').toUpperCase();
    if (normPlate) {
      const existing = plateCounts.get(normPlate);
      if (existing) {
        existing.count++;
      } else {
        plateCounts.set(normPlate, {
          plate: r.nomorPolisi,
          province: r.provinsiPlat,
          regency: r.wilayahPlat,
          count: 1,
        });
      }
    }

    const prov = r.provinsiPlat || 'Tidak Dikenal';
    provinceMap.set(prov, (provinceMap.get(prov) ?? 0) + 1);

    if (r.kodePlatDepan === 'KT' || prov === 'Kalimantan Timur') {
      ktCount++;
      const reg = r.wilayahPlat || 'Kalimantan Timur';
      ktRegencyMap.set(reg, (ktRegencyMap.get(reg) ?? 0) + 1);
    } else {
      outsideKtCount++;
    }

    const cargo = r.muatan || 'Belum Diisi';
    cargoMap.set(cargo, (cargoMap.get(cargo) ?? 0) + 1);

    const veh = r.jenisKendaraan || 'Belum Diisi';
    vehicleMap.set(veh, (vehicleMap.get(veh) ?? 0) + 1);

    const loc = r.lokasiTemuan || 'Belum Diisi';
    locationMap.set(loc, (locationMap.get(loc) ?? 0) + 1);

    const asal = r.asal || 'Tidak Tercatat';
    const tujuan = r.tujuan || 'Tidak Tercatat';
    originMap.set(asal, (originMap.get(asal) ?? 0) + 1);
    destMap.set(tujuan, (destMap.get(tujuan) ?? 0) + 1);
    const routeKey = `${asal} → ${tujuan}`;
    const existingRoute = routeMap.get(routeKey);
    if (existingRoute) {
      existingRoute.count++;
    } else {
      routeMap.set(routeKey, { asal, tujuan, count: 1 });
    }

    for (const item of VIOLATION_CHECKLIST_META) {
      if (r[item.key]) {
        checklistMap.set(item.key, (checklistMap.get(item.key) ?? 0) + 1);
      }
    }
    if (r.pelanggaranLainnya.trim()) {
      otherTextCount++;
    }

    if (r.tanggal) {
      const d = dailyMap.get(r.tanggal) ?? { total: 0, od: 0, ol: 0, other: 0 };
      d.total++;
      if (r.hasOD) d.od++;
      if (r.hasOL) d.ol++;
      if (r.hasOther) d.other++;
      dailyMap.set(r.tanggal, d);
    }

    const hourMatch = /^(\d{1,2}):/.exec(r.waktu || '');
    if (hourMatch) {
      const h = Number(hourMatch[1]);
      if (h >= 0 && h < 24) hourlyCounts[h]++;
    }
  }

  const byProvince = rankMap(provinceMap, total);
  const byKtRegency = rankMap(ktRegencyMap, ktCount);
  const byCargo = rankMap(cargoMap, total);
  const byVehicleType = rankMap(vehicleMap, total);
  const byLocation = rankMap(locationMap, total);
  const byOrigin = rankMap(originMap, total);
  const byDestination = rankMap(destMap, total);

  const byRoute: RouteItem[] = Array.from(routeMap.entries())
    .map(([route, v]) => ({
      route,
      asal: v.asal,
      tujuan: v.tujuan,
      count: v.count,
      pct: total > 0 ? Math.round((v.count / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.route.localeCompare(b.route, 'id'));

  const groupColors = {
    OD: '#D97706',
    OL: '#DC2626',
    OTHER: '#0284C7',
  };

  const byChecklist: RankedItem[] = VIOLATION_CHECKLIST_META.map((item) => {
    const count = checklistMap.get(item.key) ?? 0;
    return {
      label: item.shortLabel,
      sublabel: item.groupLabel,
      count,
      pct: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
      color: groupColors[item.group],
    };
  });

  if (otherTextCount > 0) {
    byChecklist.push({
      label: 'Lainnya (catatan)',
      sublabel: 'Pelanggaran Lainnya',
      count: otherTextCount,
      pct: total > 0 ? Math.round((otherTextCount / total) * 1000) / 10 : 0,
      color: groupColors.OTHER,
    });
  }
  byChecklist.sort((a, b) => b.count - a.count);

  const byCategory: RankedItem[] = [
    {
      label: 'Over Loading (OL)',
      count: olCount,
      pct: total > 0 ? Math.round((olCount / total) * 1000) / 10 : 0,
      color: '#DC2626',
    },
    {
      label: 'Over Dimension (OD)',
      count: odCount,
      pct: total > 0 ? Math.round((odCount / total) * 1000) / 10 : 0,
      color: '#D97706',
    },
    {
      label: 'Pelanggaran Lainnya',
      count: otherCount,
      pct: total > 0 ? Math.round((otherCount / total) * 1000) / 10 : 0,
      color: '#0284C7',
    },
  ];

  const dailyTrend: DailyPoint[] = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({
      date,
      label: formatShortDate(date),
      total: v.total,
      od: v.od,
      ol: v.ol,
      other: v.other,
    }));

  const hourlyDistribution: HourlyPoint[] = hourlyCounts.map((count, h) => ({
    hour: String(h).padStart(2, '0'),
    label: `${String(h).padStart(2, '0')}:00`,
    count,
    // Official Kukar jam operasional restriction: 06:00-09:00 & 16:00-20:00
    isRestricted: (h >= 6 && h < 9) || (h >= 16 && h < 20),
  }));

  const repeatPlatesList = Array.from(plateCounts.values())
    .filter((p) => p.count > 1)
    .sort((a, b) => b.count - a.count);

  return {
    total,
    odCount,
    olCount,
    otherCount,
    jamOpsCount,
    uniquePlates: plateCounts.size,
    repeatPlatesCount: repeatPlatesList.length,
    ktCount,
    outsideKtCount,
    topProvince: byProvince[0] ?? null,
    topKtRegency: byKtRegency[0] ?? null,
    topCargo: byCargo[0] ?? null,
    topRoute: byRoute[0] ?? null,
    topLocation: byLocation[0] ?? null,
    topViolation: byChecklist.find((v) => v.count > 0) ?? null,
    byProvince,
    byKtRegency,
    byRoute,
    byOrigin,
    byDestination,
    byCargo,
    byVehicleType,
    byLocation,
    byChecklist,
    byCategory,
    dailyTrend,
    hourlyDistribution,
    repeatPlatesList,
  };
}
