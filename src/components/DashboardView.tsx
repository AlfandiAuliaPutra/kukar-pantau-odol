import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  SlidersHorizontal,
  RotateCcw,
  Plus,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { DashboardFilters, ViolationRecord } from '../types/odol';
import { computeAnalytics, filterRecords } from '../lib/analytics';

interface DashboardViewProps {
  records: ViolationRecord[];
  isLoading: boolean;
  onGoToInput: () => void;
  onRefresh: () => void;
  onOpenRecordsFiltered: (filters: DashboardFilters) => void;
}

const EMPTY_FILTERS: DashboardFilters = {
  dateFrom: '',
  dateTo: '',
  province: '',
  ktRegency: '',
  cargo: '',
  category: 'ALL',
  location: '',
  search: '',
};

function truncateLabel(text: string, max = 22): string {
  if (!text) return '-';
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-slate-900 text-white rounded-lg px-3 py-2 shadow-lg text-xs space-y-1 border border-slate-800">
      {label && <p className="font-semibold text-slate-100">{label}</p>}
      {payload.map((entry, idx) => (
        <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
          <span className="text-slate-300">{entry.name}</span>
          <span className="font-mono font-semibold tabular-nums text-white">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-12 bg-slate-200/70 rounded-xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl p-4" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="h-72 bg-white border border-slate-200 rounded-2xl" />
        <div className="h-72 bg-white border border-slate-200 rounded-2xl" />
      </div>
    </div>
  );
}

export function DashboardView({
  records,
  isLoading,
  onGoToInput,
  onRefresh,
  onOpenRecordsFiltered,
}: DashboardViewProps) {
  const [filters, setFilters] = useState<DashboardFilters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [routeTab, setRouteTab] = useState<'route' | 'origin' | 'destination'>('route');

  const filterOptions = useMemo(() => {
    const provinces = new Set<string>();
    const ktRegencies = new Set<string>();
    const cargos = new Set<string>();
    const locations = new Set<string>();

    records.forEach((r) => {
      if (r.provinsiPlat) provinces.add(r.provinsiPlat);
      if (r.kodePlatDepan === 'KT' && r.wilayahPlat) ktRegencies.add(r.wilayahPlat);
      if (r.muatan) cargos.add(r.muatan);
      if (r.lokasiTemuan) locations.add(r.lokasiTemuan);
    });

    const sortId = (s: Set<string>) => Array.from(s).sort((a, b) => a.localeCompare(b, 'id'));
    return {
      provinces: sortId(provinces),
      ktRegencies: sortId(ktRegencies),
      cargos: sortId(cargos),
      locations: sortId(locations),
    };
  }, [records]);

  const filtered = useMemo(() => filterRecords(records, filters), [records, filters]);
  const stats = useMemo(() => computeAnalytics(filtered), [filtered]);

  const activeFilterCount = [
    filters.dateFrom,
    filters.dateTo,
    filters.province,
    filters.ktRegency,
    filters.cargo,
    filters.location,
    filters.search,
    filters.category !== 'ALL' ? 'cat' : '',
  ].filter(Boolean).length;

  const updateFilter = <K extends keyof DashboardFilters>(
    key: K,
    val: DashboardFilters[K]
  ) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
  };

  if (isLoading && records.length === 0) {
    return <DashboardSkeleton />;
  }

  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center max-w-2xl mx-auto mt-4">
        <h2 className="text-xl font-bold text-slate-900">Belum ada data pelanggaran</h2>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-md mx-auto">
          Spreadsheet Anda sudah terhubung tetapi masih kosong. Mulai catat temuan angkutan barang
          pertama untuk melihat grafik rute, wilayah plat nomor, dan jenis muatan secara otomatis.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
          <button
            type="button"
            onClick={onGoToInput}
            className="min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-[#0C244A] rounded-xl hover:bg-[#133366] inline-flex items-center gap-2 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Input Temuan Pertama
          </button>
          <button
            type="button"
            onClick={onRefresh}
            className="min-h-[46px] px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 inline-flex items-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Muat Ulang Sheets
          </button>
        </div>
      </div>
    );
  }

  const routeChartData =
    routeTab === 'route'
      ? stats.byRoute.slice(0, 8).map((r) => ({
          name: truncateLabel(r.route, 28),
          fullName: r.route,
          count: r.count,
        }))
      : routeTab === 'origin'
        ? stats.byOrigin.slice(0, 8).map((r) => ({
            name: truncateLabel(r.label, 24),
            fullName: r.label,
            count: r.count,
          }))
        : stats.byDestination.slice(0, 8).map((r) => ({
            name: truncateLabel(r.label, 24),
            fullName: r.label,
            count: r.count,
          }));

  const ktChartData = stats.byKtRegency.slice(0, 10).map((r) => ({
    name: truncateLabel(r.label.replace('Kab. ', '').replace('Kota ', ''), 20),
    fullName: r.label,
    count: r.count,
  }));

  const provinceChartData = stats.byProvince.slice(0, 8).map((r) => ({
    name: truncateLabel(r.label, 18),
    fullName: r.label,
    count: r.count,
  }));

  const cargoChartData = stats.byCargo.slice(0, 8).map((r) => ({
    name: truncateLabel(r.label, 20),
    fullName: r.label,
    count: r.count,
  }));

  const checklistChartData = stats.byChecklist.map((r) => ({
    name: truncateLabel(r.label, 22),
    fullName: `${r.label} (${r.sublabel})`,
    count: r.count,
    color: r.color || '#0284C7',
  }));

  return (
    <div className="space-y-6">
      {/* Header & actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Analitik ODOL
          </h2>
          <p className="text-sm text-slate-600">
            Menampilkan <span className="font-mono font-semibold tabular-nums text-slate-900">{filtered.length}</span> dari{' '}
            <span className="font-mono tabular-nums">{records.length}</span> temuan tercatat di Google Sheets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`min-h-[42px] px-3.5 py-2 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeFilterCount > 0 || showFilters
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            {showFilters ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="min-h-[42px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Sinkron
          </button>
          <button
            type="button"
            onClick={onGoToInput}
            className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#0C244A] rounded-xl hover:bg-[#133366] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Catat Temuan
          </button>
        </div>
      </div>

      {/* Category segmented filter bar (always accessible) */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-full sm:w-auto overflow-x-auto">
          {[
            { value: 'ALL' as const, label: 'Semua' },
            { value: 'OL' as const, label: 'Over Loading' },
            { value: 'OD' as const, label: 'Over Dimension' },
            { value: 'OTHER' as const, label: 'Lainnya' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => updateFilter('category', opt.value)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex-1 sm:flex-initial ${
                filters.category === opt.value
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Cari plat, asal, tujuan, muatan..."
            className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
          />
        </div>
      </div>

      {/* Expandable multi-filter drawer */}
      {showFilters && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div className="space-y-1">
              <label htmlFor="f-from" className="block text-xs font-semibold text-slate-700">
                Dari Tanggal
              </label>
              <input
                id="f-from"
                type="date"
                value={filters.dateFrom}
                onChange={(e) => updateFilter('dateFrom', e.target.value)}
                className="w-full min-h-[42px] px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="f-to" className="block text-xs font-semibold text-slate-700">
                Sampai Tanggal
              </label>
              <input
                id="f-to"
                type="date"
                value={filters.dateTo}
                onChange={(e) => updateFilter('dateTo', e.target.value)}
                className="w-full min-h-[42px] px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="f-prov" className="block text-xs font-semibold text-slate-700">
                Provinsi (Kode Plat)
              </label>
              <select
                id="f-prov"
                value={filters.province}
                onChange={(e) => updateFilter('province', e.target.value)}
                className="w-full min-h-[42px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="">Semua Provinsi</option>
                {filterOptions.provinces.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="f-kt" className="block text-xs font-semibold text-slate-700">
                Wilayah Kaltim (KT)
              </label>
              <select
                id="f-kt"
                value={filters.ktRegency}
                onChange={(e) => updateFilter('ktRegency', e.target.value)}
                className="w-full min-h-[42px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="">Semua Kab/Kota</option>
                {filterOptions.ktRegencies.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="f-cargo" className="block text-xs font-semibold text-slate-700">
                Jenis Muatan
              </label>
              <select
                id="f-cargo"
                value={filters.cargo}
                onChange={(e) => updateFilter('cargo', e.target.value)}
                className="w-full min-h-[42px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="">Semua Muatan</option>
                {filterOptions.cargos.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="f-loc" className="block text-xs font-semibold text-slate-700">
                Lokasi Temuan
              </label>
              <select
                id="f-loc"
                value={filters.location}
                onChange={(e) => updateFilter('location', e.target.value)}
                className="w-full min-h-[42px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="">Semua Lokasi</option>
                {filterOptions.locations.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setFilters(EMPTY_FILTERS)}
              className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Semua Filter
            </button>
          </div>
        </div>
      )}

      {/* Active filter summary line (unboxed typography) */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">Filter aktif:</span>
          {filters.province && <span>Provinsi {filters.province}</span>}
          {filters.ktRegency && <span>· {filters.ktRegency}</span>}
          {filters.cargo && <span>· Muatan {filters.cargo}</span>}
          {filters.location && <span>· Lokasi {filters.location}</span>}
          {filters.dateFrom && <span>· Mulai {filters.dateFrom}</span>}
          {filters.dateTo && <span>· Sampai {filters.dateTo}</span>}
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="text-blue-700 font-semibold hover:underline ml-1"
          >
            Hapus filter
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-slate-900">
            Tidak ada temuan yang cocok dengan filter aktif.
          </p>
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="mt-4 min-h-[42px] px-4 py-2 text-xs font-semibold text-blue-700 border border-blue-200 bg-blue-50 rounded-lg hover:bg-blue-100"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <>
          {/* Primary KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">Total Temuan</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0C244A] mt-1.5">
                {stats.total}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                {stats.uniquePlates} plat unik · {stats.repeatPlatesCount} berulang
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs">
              <p className="text-xs font-semibold text-red-700">Over Loading (OL)</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                {stats.olCount}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                {stats.total > 0 ? Math.round((stats.olCount / stats.total) * 100) : 0}% dari total temuan
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs">
              <p className="text-xs font-semibold text-amber-700">Over Dimension (OD)</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                {stats.odCount}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                {stats.total > 0 ? Math.round((stats.odCount / stats.total) * 100) : 0}% dari total temuan
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs">
              <p className="text-xs font-semibold text-sky-700">Pelanggaran Lainnya</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                {stats.otherCount}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                {stats.jamOpsCount} kasus jam operasional
              </p>
            </div>
          </div>

          {/* Highlight Tertinggi Strip (unboxed clean dividers) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-0 lg:divide-x divide-slate-200">
            <div className="lg:pr-5 min-w-0">
              <p className="text-xs font-medium text-slate-500">Rute Tertinggi</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 truncate">
                {stats.topRoute ? stats.topRoute.route : '-'}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {stats.topRoute ? `${stats.topRoute.count} kali (${stats.topRoute.pct}%)` : ''}
              </p>
            </div>
            <div className="lg:px-5 min-w-0">
              <p className="text-xs font-medium text-slate-500">Provinsi Plat Tertinggi</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 truncate">
                {stats.topProvince ? stats.topProvince.label : '-'}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {stats.topProvince
                  ? `${stats.topProvince.count} unit (${stats.topProvince.pct}%)`
                  : ''}
              </p>
            </div>
            <div className="lg:px-5 min-w-0">
              <p className="text-xs font-medium text-slate-500">Muatan Terbanyak</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 truncate">
                {stats.topCargo ? stats.topCargo.label : '-'}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {stats.topCargo ? `${stats.topCargo.count} unit (${stats.topCargo.pct}%)` : ''}
              </p>
            </div>
            <div className="lg:pl-5 min-w-0">
              <p className="text-xs font-medium text-slate-500">Pelanggaran Tertinggi</p>
              <p className="text-sm font-semibold text-slate-900 mt-1 truncate">
                {stats.topViolation ? stats.topViolation.label : '-'}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {stats.topViolation
                  ? `${stats.topViolation.count} temuan (${stats.topViolation.pct}%)`
                  : ''}
              </p>
            </div>
          </div>

          {/* Row 1: Rute Asal -> Tujuan & Asal Provinsi */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Arus Asal & Tujuan Perjalanan
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Rute paling sering melanggar berdasarkan kolom Asal & Tujuan.
                  </p>
                </div>
                <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg">
                  {[
                    { id: 'route' as const, label: 'Rute' },
                    { id: 'origin' as const, label: 'Asal' },
                    { id: 'destination' as const, label: 'Tujuan' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRouteTab(tab.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        routeTab === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={routeChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={145}
                      tick={{ fontSize: 11, fill: '#0F172A' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Jumlah" fill="#1D4ED8" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Asal Provinsi (Kode Plat Nomor)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Plat KT (Kaltim): {stats.ktCount} unit · Luar Kaltim: {stats.outsideKtCount} unit.
                    Klik batang untuk filter.
                  </p>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={provinceChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={125}
                      tick={{ fontSize: 11, fill: '#0F172A' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="count"
                      name="Jumlah"
                      radius={[0, 6, 6, 0]}
                      className="cursor-pointer"
                      onClick={(data) => {
                        const prov = (data as unknown as { fullName?: string })?.fullName;
                        if (prov) {
                          updateFilter('province', filters.province === prov ? '' : prov);
                        }
                      }}
                    >
                      {provinceChartData.map((entry) => (
                        <Cell
                          key={entry.fullName}
                          fill={
                            entry.fullName === 'Kalimantan Timur'
                              ? '#0F172A'
                              : filters.province === entry.fullName
                                ? '#1D4ED8'
                                : '#64748B'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Row 2: Kab/Kota Kaltim (KT) & Jenis Muatan */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Wilayah Kab/Kota Kalimantan Timur (KT)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Terdeteksi dari seri huruf belakang plat nomor KT. Klik batang untuk filter.
                </p>
              </div>

              {ktChartData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                  Tidak ada kendaraan berplat KT pada filter saat ini.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={ktChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748B' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={130}
                        tick={{ fontSize: 11, fill: '#0F172A' }}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar
                        dataKey="count"
                        name="Jumlah"
                        radius={[0, 6, 6, 0]}
                        className="cursor-pointer"
                        onClick={(data) => {
                          const reg = (data as unknown as { fullName?: string })?.fullName;
                          if (reg) {
                            updateFilter('ktRegency', filters.ktRegency === reg ? '' : reg);
                          }
                        }}
                      >
                        {ktChartData.map((entry) => (
                          <Cell
                            key={entry.fullName}
                            fill={
                              entry.fullName.includes('Kutai Kartanegara')
                                ? '#1D4ED8'
                                : filters.ktRegency === entry.fullName
                                  ? '#0F172A'
                                  : '#475569'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Jenis Muatan Terbanyak</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Komoditas atau muatan yang paling banyak terindikasi melanggar.
                </p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={cargoChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{ fontSize: 11, fill: '#0F172A' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="count"
                      name="Jumlah"
                      fill="#0F766E"
                      radius={[0, 6, 6, 0]}
                      className="cursor-pointer"
                      onClick={(data) => {
                        const cargo = (data as unknown as { fullName?: string })?.fullName;
                        if (cargo) {
                          updateFilter('cargo', filters.cargo === cargo ? '' : cargo);
                        }
                      }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Row 3: Rincian Poin Pelanggaran ODOL & Sebaran Jam Temuan */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Poin Pelanggaran Paling Sering
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sesuai ceklis hasil pemeriksaan pada Surat Teguran ODOL.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-red-600" /> OL
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-600" /> OD
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-sky-600" /> Lainnya
                  </span>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={checklistChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={138}
                      tick={{ fontSize: 11, fill: '#0F172A' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Kasus" radius={[0, 6, 6, 0]}>
                      {checklistChartData.map((entry) => (
                        <Cell key={entry.fullName} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Sebaran Jam Temuan (24 Jam)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sorotan merah menandai Jam Operasional terlarang (06.00–09.00 & 16.00–20.00).
                  </p>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.hourlyDistribution}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="hour"
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      interval={1}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Temuan" radius={[4, 4, 0, 0]}>
                      {stats.hourlyDistribution.map((h) => (
                        <Cell
                          key={h.hour}
                          fill={h.isRestricted ? '#DC2626' : '#64748B'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Row 4: Tren Harian */}
          {stats.dailyTrend.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Tren Harian Temuan</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perkembangan jumlah pelanggaran per tanggal temuan.
                </p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={stats.dailyTrend}
                    margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Total"
                      stroke="#1D4ED8"
                      fill="#1D4ED8"
                      fillOpacity={0.12}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {/* Row 5: Tables — Lokasi Temuan, Jenis Kendaraan, Kendaraan Berulang */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Lokasi Temuan Tertinggi</h3>
              <ul className="divide-y divide-slate-100">
                {stats.byLocation.slice(0, 6).map((loc) => (
                  <li key={loc.label} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => updateFilter('location', loc.label)}
                      className="text-xs text-slate-700 hover:text-blue-700 text-left truncate flex-1"
                    >
                      {loc.label}
                    </button>
                    <span className="text-xs font-mono font-semibold tabular-nums text-slate-900 shrink-0">
                      {loc.count}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Jenis Kendaraan</h3>
              <ul className="divide-y divide-slate-100">
                {stats.byVehicleType.slice(0, 6).map((veh) => (
                  <li key={veh.label} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-700 truncate flex-1">{veh.label}</span>
                    <span className="text-xs font-mono font-semibold tabular-nums text-slate-900 shrink-0">
                      {veh.count} · {veh.pct}%
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Kendaraan Berulang</h3>
                {stats.repeatPlatesCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenRecordsFiltered({
                        ...filters,
                        search: stats.repeatPlatesList[0]?.plate ?? '',
                      })
                    }
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Lihat Data
                  </button>
                )}
              </div>
              {stats.repeatPlatesList.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  Belum ada plat nomor yang tercatat lebih dari sekali pada filter ini.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {stats.repeatPlatesList.slice(0, 6).map((item) => (
                    <li
                      key={item.plate}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRecordsFiltered({ ...EMPTY_FILTERS, search: item.plate })
                          }
                          className="text-xs font-mono font-semibold text-slate-900 hover:text-blue-700"
                        >
                          {item.plate}
                        </button>
                        <p className="text-[11px] text-slate-500 truncate">{item.regency}</p>
                      </div>
                      <span className="text-xs font-mono font-semibold tabular-nums text-red-700 shrink-0">
                        {item.count}x
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
