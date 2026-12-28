import { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Pencil,
  Trash2,
  X,
  Plus,
  RefreshCw,
  Camera,
  FileText,
  MessageCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  VIOLATION_CHECKLIST_META,
  normalizeIndonesianPhone,
  type DashboardFilters,
  type ViolationRecord,
} from '../types/odol';
import { exportRecordsToCsv } from '../lib/sheetsService';
import { buildWhatsAppMessage } from './SuratTeguranModal';

interface RecordsTableViewProps {
  records: ViolationRecord[];
  initialSearch?: string;
  isLoading: boolean;
  onEdit: (record: ViolationRecord) => void;
  onRequestDelete: (record: ViolationRecord) => void;
  onOpenSurat: (record: ViolationRecord, repeatCount: number) => void;
  onGoToInput: () => void;
  onRefresh: () => void;
}

function normPlateKey(plate: string): string {
  return (plate || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
}

export function RecordsTableView({
  records,
  initialSearch = '',
  isLoading,
  onEdit,
  onRequestDelete,
  onOpenSurat,
  onGoToInput,
  onRefresh,
}: RecordsTableViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState<DashboardFilters['category']>('ALL');
  const [selectedProvince, setSelectedProvince] = useState('');
  const [onlyRepeat, setOnlyRepeat] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<ViolationRecord | null>(null);
  const [zoomedPhoto, setZoomedPhoto] = useState<string | null>(null);

  const plateCounts = useMemo(() => {
    const map = new Map<string, number>();
    records.forEach((r) => {
      const k = normPlateKey(r.nomorPolisi);
      if (k) map.set(k, (map.get(k) ?? 0) + 1);
    });
    return map;
  }, [records]);

  const repeatPlatesTotal = useMemo(() => {
    let n = 0;
    plateCounts.forEach((c) => {
      if (c > 1) n++;
    });
    return n;
  }, [plateCounts]);

  const provinces = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.provinsiPlat) set.add(r.provinsiPlat);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (category === 'OD' && !r.hasOD) return false;
      if (category === 'OL' && !r.hasOL) return false;
      if (category === 'OTHER' && !r.hasOther) return false;
      if (selectedProvince && r.provinsiPlat !== selectedProvince) return false;
      if (onlyRepeat && (plateCounts.get(normPlateKey(r.nomorPolisi)) ?? 0) < 2) return false;
      if (q) {
        const hay = [
          r.nomorPolisi,
          r.provinsiPlat,
          r.wilayahPlat,
          r.muatan,
          r.perusahaan,
          r.namaPengemudi,
          r.asal,
          r.tujuan,
          r.lokasiTemuan,
          r.namaPetugas,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, search, category, selectedProvince, onlyRepeat, plateCounts]);

  const selectedRepeatHistory = useMemo(() => {
    if (!selectedRecord) return [];
    const k = normPlateKey(selectedRecord.nomorPolisi);
    return records.filter(
      (r) => r.rowNumber !== selectedRecord.rowNumber && normPlateKey(r.nomorPolisi) === k
    );
  }, [records, selectedRecord]);

  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    exportRecordsToCsv(filtered, `data-odol-kukar-${stamp}.csv`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Riwayat Pencatatan
          </h2>
          <p className="text-sm text-slate-600 tabular-nums">
            {filtered.length} baris ditampilkan dari total {records.length} data Google Sheets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="min-h-[42px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="min-h-[42px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh CSV
          </button>
          <button
            type="button"
            onClick={onGoToInput}
            className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#0C244A] rounded-xl hover:bg-[#133366] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Input Baru
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari plat nomor, muatan, asal, tujuan, pengemudi..."
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
          />
        </div>
        <select
          aria-label="Filter kategori pelanggaran"
          value={category}
          onChange={(e) => setCategory(e.target.value as DashboardFilters['category'])}
          className="min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl md:w-44"
        >
          <option value="ALL">Semua Kategori</option>
          <option value="OL">Over Loading (OL)</option>
          <option value="OD">Over Dimension (OD)</option>
          <option value="OTHER">Lainnya</option>
        </select>
        <select
          aria-label="Filter provinsi plat nomor"
          value={selectedProvince}
          onChange={(e) => setSelectedProvince(e.target.value)}
          className="min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl md:w-48"
        >
          <option value="">Semua Provinsi</option>
          {provinces.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setOnlyRepeat((v) => !v)}
          className={`min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-xl border inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
            onlyRepeat
              ? 'bg-red-700 text-white border-red-700'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Berulang ({repeatPlatesTotal})
        </button>
      </div>

      {records.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-xs">
          <p className="text-sm font-semibold text-slate-900">Belum ada baris data</p>
          <p className="text-xs text-slate-500 mt-1">
            Temuan yang disimpan dari formulir Input akan langsung tampil di sini.
          </p>
          <button
            type="button"
            onClick={onGoToInput}
            className="mt-5 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-[#0C244A] rounded-xl hover:bg-[#133366] inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Input Temuan Pertama
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-xs">
          <p className="text-sm font-semibold text-slate-900">Tidak ada hasil yang sesuai.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('ALL');
              setSelectedProvince('');
              setOnlyRepeat(false);
            }}
            className="mt-3 text-xs font-semibold text-blue-700 hover:underline"
          >
            Reset pencarian
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">Tanggal &amp; Jam</th>
                    <th className="py-3 px-4 whitespace-nowrap">Nomor Polisi</th>
                    <th className="py-3 px-4 whitespace-nowrap">Asal Wilayah Plat</th>
                    <th className="py-3 px-4 whitespace-nowrap">Muatan</th>
                    <th className="py-3 px-4 whitespace-nowrap">Asal → Tujuan</th>
                    <th className="py-3 px-4 whitespace-nowrap">Kategori</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((r) => {
                    const count = plateCounts.get(normPlateKey(r.nomorPolisi)) ?? 1;
                    return (
                      <tr
                        key={`${r.id}-${r.rowNumber}`}
                        onClick={() => setSelectedRecord(r)}
                        className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                          <div>{r.tanggal || '-'}</div>
                          <div className="text-slate-400">{r.waktu || '-'}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-bold text-slate-900">
                              {r.nomorPolisi}
                            </span>
                            {r.fotoBukti && (
                              <span title="Ada bukti foto" className="text-slate-400">
                                <Camera className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                          {count > 1 && (
                            <p className="text-[11px] font-semibold text-red-700">
                              Terdata {count}x
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 max-w-[200px]">
                          <div className="font-medium text-slate-900 truncate">
                            {r.provinsiPlat}
                          </div>
                          <div className="text-slate-500 truncate">{r.wilayahPlat}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-800 max-w-[160px] truncate">
                          {r.muatan || '-'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 max-w-[190px] truncate">
                          {r.asal || '-'} → {r.tujuan || '-'}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              r.hasOL
                                ? 'text-red-700'
                                : r.hasOD
                                  ? 'text-amber-700'
                                  : 'text-sky-700'
                            }`}
                          >
                            {r.kategoriRingkas}
                          </span>
                          <span className="text-slate-400 font-mono tabular-nums ml-1">
                            ({r.jumlahTemuan})
                          </span>
                        </td>
                        <td
                          className="py-3 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => onOpenSurat(r, count)}
                              title="Surat Teguran & Kirim WA"
                              aria-label={`Surat teguran ${r.nomorPolisi}`}
                              className="p-2 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(r)}
                              title="Ubah data"
                              aria-label={`Ubah ${r.nomorPolisi}`}
                              className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRequestDelete(r)}
                              title="Hapus baris"
                              aria-label={`Hapus ${r.nomorPolisi}`}
                              className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {filtered.map((r) => {
              const count = plateCounts.get(normPlateKey(r.nomorPolisi)) ?? 1;
              return (
                <div
                  key={`${r.id}-${r.rowNumber}`}
                  onClick={() => setSelectedRecord(r)}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 shadow-xs active:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-base font-bold font-mono text-slate-900">
                          {r.nomorPolisi}
                        </p>
                        {r.fotoBukti && <Camera className="w-3.5 h-3.5 text-slate-400" />}
                        {count > 1 && (
                          <span className="text-[11px] font-bold text-red-700">
                            · {count}x
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {r.provinsiPlat} · {r.wilayahPlat}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        r.hasOL ? 'text-red-700' : r.hasOD ? 'text-amber-700' : 'text-sky-700'
                      }`}
                    >
                      {r.kategoriRingkas}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-0.5">
                    <p className="truncate">
                      <span className="font-medium text-slate-800">{r.muatan || '-'}</span> ·{' '}
                      {r.asal || '-'} → {r.tujuan || '-'}
                    </p>
                    <p className="font-mono tabular-nums text-slate-500">
                      {r.tanggal} {r.waktu} · {r.lokasiTemuan || 'Lokasi tidak tercatat'}
                    </p>
                  </div>

                  <div
                    className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenSurat(r, count)}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Surat / WA
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(r)}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(r)}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Detail Modal */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[92vh] bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 p-5 border-b border-slate-100">
              <div>
                <p className="text-xs font-mono text-slate-500">
                  {selectedRecord.id} · Baris {selectedRecord.rowNumber}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                  <h3 className="text-xl font-bold font-mono text-slate-900">
                    {selectedRecord.nomorPolisi}
                  </h3>
                  {selectedRepeatHistory.length > 0 && (
                    <span className="text-xs font-bold text-red-700">
                      · Tercatat {selectedRepeatHistory.length + 1}x
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {selectedRecord.provinsiPlat} · {selectedRecord.wilayahPlat}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Tutup detail"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5 text-sm">
              {/* Bukti Foto */}
              {selectedRecord.fotoBukti && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Bukti Foto Kendaraan</p>
                  <button
                    type="button"
                    onClick={() => setZoomedPhoto(selectedRecord.fotoBukti)}
                    className="w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 block"
                  >
                    <img
                      src={selectedRecord.fotoBukti}
                      alt={`Foto bukti ${selectedRecord.nomorPolisi}`}
                      className="w-full max-h-60 object-contain mx-auto"
                    />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <p className="text-xs text-slate-500">Jenis Kendaraan</p>
                  <p className="font-medium text-slate-900">
                    {selectedRecord.jenisKendaraan || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Jenis Muatan</p>
                  <p className="font-medium text-slate-900">{selectedRecord.muatan || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Perusahaan / Pemilik</p>
                  <p className="font-medium text-slate-900">
                    {selectedRecord.perusahaan || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pengemudi</p>
                  <p className="font-medium text-slate-900">
                    {selectedRecord.namaPengemudi || '-'}
                  </p>
                  {selectedRecord.noHpPengemudi && (
                    <p className="text-xs font-mono text-slate-500">
                      {selectedRecord.noHpPengemudi}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-500">Asal → Tujuan</p>
                  <p className="font-medium text-slate-900">
                    {selectedRecord.asal || '-'} → {selectedRecord.tujuan || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Waktu &amp; Tanggal</p>
                  <p className="font-medium font-mono tabular-nums text-slate-900">
                    {selectedRecord.tanggal || '-'} {selectedRecord.waktu || ''}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-500">Lokasi Temuan</p>
                  <p className="font-medium text-slate-900">
                    {selectedRecord.lokasiTemuan || '-'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-700">Hasil Pemeriksaan</p>
                <ul className="space-y-1.5">
                  {VIOLATION_CHECKLIST_META.filter((m) => selectedRecord[m.key]).map((m) => (
                    <li key={m.key} className="text-xs text-slate-800 flex items-start gap-2">
                      <span
                        className={`font-semibold shrink-0 ${
                          m.group === 'OL'
                            ? 'text-red-700'
                            : m.group === 'OD'
                              ? 'text-amber-700'
                              : 'text-sky-700'
                        }`}
                      >
                        {m.group === 'OTHER' ? 'Lain' : m.group}
                      </span>
                      <span>{m.label}</span>
                    </li>
                  ))}
                  {selectedRecord.pelanggaranLainnya && (
                    <li className="text-xs text-slate-800 flex items-start gap-2">
                      <span className="font-semibold text-sky-700 shrink-0">Lain</span>
                      <span>{selectedRecord.pelanggaranLainnya}</span>
                    </li>
                  )}
                </ul>
              </div>

              {selectedRepeatHistory.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-red-700">
                    Riwayat Sebelumnya ({selectedRepeatHistory.length}x)
                  </p>
                  <ul className="space-y-1.5">
                    {selectedRepeatHistory.map((hit) => (
                      <li
                        key={`${hit.id}-${hit.rowNumber}`}
                        className="text-xs text-slate-700 flex items-center justify-between gap-2"
                      >
                        <span className="font-mono tabular-nums">{hit.tanggal}</span>
                        <span className="truncate flex-1 text-slate-500">
                          {hit.lokasiTemuan || '-'}
                        </span>
                        <span className="font-semibold text-red-700 shrink-0">
                          {hit.kategoriRingkas}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 gap-3">
                <div>
                  <p className="text-xs text-slate-500">Catatan Petugas</p>
                  <p className="text-xs text-slate-800 mt-0.5 leading-relaxed">
                    {selectedRecord.catatanPetugas || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Petugas Dishub</p>
                  <p className="text-xs font-semibold text-slate-900 mt-0.5">
                    {selectedRecord.namaPetugas || '-'}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const rec = selectedRecord;
                    const c = selectedRepeatHistory.length + 1;
                    setSelectedRecord(null);
                    onOpenSurat(rec, c);
                  }}
                  className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#0C244A] rounded-lg hover:bg-[#133366] inline-flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Surat Teguran
                </button>
                <a
                  href={(() => {
                    const phone = normalizeIndonesianPhone(selectedRecord.noHpPengemudi);
                    const msg = buildWhatsAppMessage(
                      selectedRecord,
                      undefined,
                      selectedRepeatHistory.length + 1
                    );
                    return phone
                      ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
                      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
                  })()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Kirim WA
                </a>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const rec = selectedRecord;
                    setSelectedRecord(null);
                    onEdit(rec);
                  }}
                  className="min-h-[40px] px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 inline-flex items-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Ubah
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const rec = selectedRecord;
                    setSelectedRecord(null);
                    onRequestDelete(rec);
                  }}
                  aria-label="Hapus baris"
                  className="min-h-[40px] px-3 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox photo zoom */}
      {zoomedPhoto && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setZoomedPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setZoomedPhoto(null)}
            aria-label="Tutup foto"
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white bg-white/10 rounded-full"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={zoomedPhoto}
            alt="Bukti foto kendaraan diperbesar"
            className="max-w-full max-h-[90vh] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
}
