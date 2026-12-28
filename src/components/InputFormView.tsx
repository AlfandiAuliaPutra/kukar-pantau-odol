import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  AlertTriangle,
  ArrowLeftRight,
  Save,
  RotateCcw,
  MapPin,
  X,
  Camera,
  ImagePlus,
  Trash2,
} from 'lucide-react';
import {
  JENIS_KENDARAAN_OPTIONS,
  LOKASI_SUGGESTIONS,
  MUATAN_SUGGESTIONS,
  VIOLATION_CHECKLIST_META,
  WILAYAH_SUGGESTIONS,
  isWithinOperationalRestriction,
  type ViolationFormInput,
  type ViolationRecord,
} from '../types/odol';
import {
  KT_REGENCIES,
  getAllProvinceNames,
  parseLicensePlate,
} from '../data/plateCodes';
import { compressPhotoForSheets } from '../lib/imageUtils';

interface InputFormViewProps {
  existingRecords: ViolationRecord[];
  defaultOfficerName: string;
  editingRecord: ViolationRecord | null;
  isSaving: boolean;
  onSubmitNew: (input: ViolationFormInput) => Promise<void>;
  onRequestUpdate: (record: ViolationRecord, input: ViolationFormInput) => void;
  onCancelEdit: () => void;
}

const KNOWN_CARGO_PRESETS = MUATAN_SUGGESTIONS.filter((c) => c !== 'Lainnya');

function getTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function buildEmptyForm(officerName: string): ViolationFormInput {
  return {
    tanggal: getTodayDate(),
    waktu: getCurrentTime(),
    lokasiTemuan: '',
    nomorPolisi: '',
    provinsiOverride: '',
    wilayahOverride: '',
    jenisKendaraan: '',
    perusahaan: '',
    muatan: '',
    namaPengemudi: '',
    noHpPengemudi: '',
    asal: '',
    tujuan: '',
    odPanjang: false,
    odLebar: false,
    odTinggi: false,
    olMelebihiBak: false,
    olMelebihiJbi: false,
    olSumbuTurun: false,
    pelanggaranIkatTutup: false,
    pelanggaranJamOps: false,
    pelanggaranKirMati: false,
    pelanggaranLaikJalan: false,
    pelanggaranLainnya: '',
    catatanPetugas: '',
    namaPetugas: officerName,
    fotoBukti: '',
  };
}

function mergeSuggestions(base: readonly string[], fromRecords: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const item of [...fromRecords, ...base]) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(clean);
    }
  }
  return merged.slice(0, 24);
}

export function InputFormView({
  existingRecords,
  defaultOfficerName,
  editingRecord,
  isSaving,
  onSubmitNew,
  onRequestUpdate,
  onCancelEdit,
}: InputFormViewProps) {
  const [form, setForm] = useState<ViolationFormInput>(() =>
    buildEmptyForm(defaultOfficerName)
  );
  const [isCustomCargo, setIsCustomCargo] = useState(false);
  const [customCargoNote, setCustomCargoNote] = useState('');
  const [showRegionOverride, setShowRegionOverride] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(null);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingRecord) {
      const muatanVal = editingRecord.muatan || '';
      const startsWithLainnya = muatanVal.toLowerCase().startsWith('lainnya:');
      const matchesPreset = KNOWN_CARGO_PRESETS.some(
        (c) => c.toLowerCase() === muatanVal.toLowerCase()
      );

      setForm({
        tanggal: editingRecord.tanggal || getTodayDate(),
        waktu: editingRecord.waktu || getCurrentTime(),
        lokasiTemuan: editingRecord.lokasiTemuan,
        nomorPolisi: editingRecord.nomorPolisi,
        provinsiOverride: editingRecord.provinsiPlat,
        wilayahOverride: editingRecord.wilayahPlat,
        jenisKendaraan: editingRecord.jenisKendaraan,
        perusahaan: editingRecord.perusahaan,
        muatan: startsWithLainnya || (!matchesPreset && muatanVal) ? 'Lainnya' : muatanVal,
        namaPengemudi: editingRecord.namaPengemudi,
        noHpPengemudi: editingRecord.noHpPengemudi,
        asal: editingRecord.asal,
        tujuan: editingRecord.tujuan,
        odPanjang: editingRecord.odPanjang,
        odLebar: editingRecord.odLebar,
        odTinggi: editingRecord.odTinggi,
        olMelebihiBak: editingRecord.olMelebihiBak,
        olMelebihiJbi: editingRecord.olMelebihiJbi,
        olSumbuTurun: editingRecord.olSumbuTurun,
        pelanggaranIkatTutup: editingRecord.pelanggaranIkatTutup,
        pelanggaranJamOps: editingRecord.pelanggaranJamOps,
        pelanggaranKirMati: editingRecord.pelanggaranKirMati,
        pelanggaranLaikJalan: editingRecord.pelanggaranLaikJalan,
        pelanggaranLainnya: editingRecord.pelanggaranLainnya,
        catatanPetugas: editingRecord.catatanPetugas,
        namaPetugas: editingRecord.namaPetugas || defaultOfficerName,
        fotoBukti: editingRecord.fotoBukti || '',
      });

      if (startsWithLainnya) {
        setIsCustomCargo(true);
        setCustomCargoNote(muatanVal.slice(8).trim());
      } else if (!matchesPreset && muatanVal) {
        setIsCustomCargo(true);
        setCustomCargoNote(muatanVal);
      } else {
        setIsCustomCargo(false);
        setCustomCargoNote('');
      }
      setPhotoSizeKb(
        editingRecord.fotoBukti
          ? Math.round((editingRecord.fotoBukti.length * 0.75) / 1024)
          : null
      );
      setShowRegionOverride(false);
    } else {
      setForm((prev) => ({
        ...buildEmptyForm(defaultOfficerName),
        lokasiTemuan: prev.lokasiTemuan,
        namaPetugas: prev.namaPetugas || defaultOfficerName,
      }));
      setIsCustomCargo(false);
      setCustomCargoNote('');
      setPhotoSizeKb(null);
    }
    setValidationError(null);
    setPhotoError(null);
  }, [editingRecord, defaultOfficerName]);

  const plateInfo = useMemo(() => parseLicensePlate(form.nomorPolisi), [form.nomorPolisi]);
  const allProvinces = useMemo(() => getAllProvinceNames(), []);

  const repeatHits = useMemo(() => {
    const compact = form.nomorPolisi.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (compact.length < 4) return [];
    return existingRecords.filter((r) => {
      if (editingRecord && r.rowNumber === editingRecord.rowNumber) return false;
      return r.nomorPolisi.replace(/[^A-Z0-9]/gi, '').toUpperCase() === compact;
    });
  }, [existingRecords, form.nomorPolisi, editingRecord]);

  const locationOptions = useMemo(
    () =>
      mergeSuggestions(
        LOKASI_SUGGESTIONS,
        existingRecords.map((r) => r.lokasiTemuan)
      ),
    [existingRecords]
  );

  const areaOptions = useMemo(
    () =>
      mergeSuggestions(
        WILAYAH_SUGGESTIONS,
        existingRecords.flatMap((r) => [r.asal, r.tujuan])
      ),
    [existingRecords]
  );

  const inRestrictedHours = isWithinOperationalRestriction(form.waktu);

  const checkedCount =
    [
      form.odPanjang,
      form.odLebar,
      form.odTinggi,
      form.olMelebihiBak,
      form.olMelebihiJbi,
      form.olSumbuTurun,
      form.pelanggaranIkatTutup,
      form.pelanggaranJamOps,
      form.pelanggaranKirMati,
      form.pelanggaranLaikJalan,
    ].filter(Boolean).length + (form.pelanggaranLainnya.trim() ? 1 : 0);

  const handleField = <K extends keyof ViolationFormInput>(
    key: K,
    value: ViolationFormInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (validationError) setValidationError(null);
  };

  const handleSelectCargo = (value: string) => {
    if (value === 'Lainnya') {
      setIsCustomCargo(true);
      handleField('muatan', 'Lainnya');
    } else {
      setIsCustomCargo(false);
      setCustomCargoNote('');
      handleField('muatan', value);
    }
  };

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    setIsCompressingPhoto(true);
    try {
      const compressed = await compressPhotoForSheets(file);
      handleField('fotoBukti', compressed.dataUrl);
      setPhotoSizeKb(compressed.approxKb);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      setIsCompressingPhoto(false);
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = () => {
    handleField('fotoBukti', '');
    setPhotoSizeKb(null);
    setPhotoError(null);
  };

  const handleReset = () => {
    setForm((prev) => ({
      ...buildEmptyForm(prev.namaPetugas || defaultOfficerName),
      lokasiTemuan: prev.lokasiTemuan,
    }));
    setIsCustomCargo(false);
    setCustomCargoNote('');
    setShowRegionOverride(false);
    setPhotoSizeKb(null);
    setPhotoError(null);
    setValidationError(null);
  };

  const handleSwapOriginDest = () => {
    setForm((prev) => ({ ...prev, asal: prev.tujuan, tujuan: prev.asal }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!form.nomorPolisi.trim()) {
      setValidationError('Nomor polisi kendaraan wajib diisi.');
      return;
    }
    if (!form.tanggal) {
      setValidationError('Tanggal temuan wajib diisi.');
      return;
    }

    const finalMuatan = isCustomCargo ? customCargoNote.trim() : form.muatan.trim();
    if (!finalMuatan || finalMuatan.toLowerCase() === 'lainnya') {
      setValidationError(
        isCustomCargo
          ? 'Isi keterangan jenis muatan pada kolom "Lainnya".'
          : 'Jenis muatan wajib dipilih atau diisi.'
      );
      return;
    }

    if (checkedCount === 0) {
      setValidationError('Centang minimal satu poin pelanggaran pada bagian Hasil Pemeriksaan.');
      return;
    }

    const payload: ViolationFormInput = {
      ...form,
      muatan: isCustomCargo ? `Lainnya: ${customCargoNote.trim()}` : form.muatan.trim(),
      provinsiOverride: showRegionOverride
        ? form.provinsiOverride?.trim()
        : editingRecord && form.nomorPolisi === editingRecord.nomorPolisi
          ? editingRecord.provinsiPlat
          : undefined,
      wilayahOverride: showRegionOverride
        ? form.wilayahOverride?.trim()
        : editingRecord && form.nomorPolisi === editingRecord.nomorPolisi
          ? editingRecord.wilayahPlat
          : undefined,
    };

    if (editingRecord) {
      onRequestUpdate(editingRecord, payload);
    } else {
      await onSubmitNew(payload);
      setForm((prev) => ({
        ...buildEmptyForm(prev.namaPetugas || defaultOfficerName),
        tanggal: prev.tanggal,
        waktu: getCurrentTime(),
        lokasiTemuan: prev.lokasiTemuan,
        namaPetugas: prev.namaPetugas,
      }));
      setIsCustomCargo(false);
      setCustomCargoNote('');
      setShowRegionOverride(false);
      setPhotoSizeKb(null);
    }
  };

  const odItems = VIOLATION_CHECKLIST_META.filter((i) => i.group === 'OD');
  const olItems = VIOLATION_CHECKLIST_META.filter((i) => i.group === 'OL');
  const otherItems = VIOLATION_CHECKLIST_META.filter((i) => i.group === 'OTHER');

  const displayProvince =
    showRegionOverride && form.provinsiOverride
      ? form.provinsiOverride
      : plateInfo.province || 'Belum terdeteksi';
  const displayRegency =
    showRegionOverride && form.wilayahOverride
      ? form.wilayahOverride
      : plateInfo.regency ||
        (plateInfo.prefix ? 'Periksa kode huruf depan' : 'Ketik plat nomor untuk deteksi otomatis');

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl mx-auto pb-28 md:pb-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {editingRecord
              ? `Ubah Data ${editingRecord.nomorPolisi}`
              : 'Input Temuan Angkutan Barang'}
          </h2>
          <p className="text-sm text-slate-600">
            {editingRecord
              ? `Baris ${editingRecord.rowNumber} di Google Sheets · perubahan akan meminta konfirmasi.`
              : 'Formulir sesuai format Surat Teguran Pelanggaran ODOL Dishub Kukar.'}
          </p>
        </div>

        {editingRecord ? (
          <button
            type="button"
            onClick={onCancelEdit}
            className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Batal Edit
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {/* A. IDENTITAS KENDARAAN + LIVE PLATE DETECTOR */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="border-b border-slate-100 pb-3.5">
          <h3 className="text-base font-bold text-slate-900">A. Identitas Kendaraan</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Provinsi dan wilayah kab/kota Kalimantan Timur (KT) terdeteksi otomatis dari plat nomor.
          </p>
        </div>

        {/* High-contrast Indonesian TNKB plate preview + live detection */}
        <div className="space-y-3">
          <label htmlFor="nopol" className="block text-sm font-semibold text-slate-800">
            Nomor Polisi <span className="text-red-600">*</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="flex-1 relative">
              <input
                id="nopol"
                type="text"
                value={form.nomorPolisi}
                onChange={(e) => handleField('nomorPolisi', e.target.value.toUpperCase())}
                placeholder="KT 8234 CU"
                autoCapitalize="characters"
                autoComplete="off"
                className="w-full min-h-[60px] px-4 py-2 text-2xl font-bold font-mono tracking-widest text-slate-900 bg-white border-2 border-slate-900 rounded-xl shadow-inner focus:outline-none focus:ring-3 focus:ring-blue-600/20 focus:border-blue-700 placeholder:text-slate-300 placeholder:font-medium placeholder:tracking-wider"
              />
            </div>
            <div className="sm:w-64 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-center">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-500">Wilayah Registrasi</span>
                {plateInfo.prefix && (
                  <span className="text-xs font-mono font-bold text-[#0C244A]">
                    {plateInfo.prefix}
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                {displayProvince}
              </p>
              <p className="text-xs text-slate-600 truncate">{displayRegency}</p>
            </div>
          </div>

          {plateInfo.sharedRegenciesNote && !showRegionOverride && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              <span>{plateInfo.sharedRegenciesNote}.</span>
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({
                    ...prev,
                    provinsiOverride: plateInfo.province,
                    wilayahOverride: plateInfo.regency,
                  }));
                  setShowRegionOverride(true);
                }}
                className="font-semibold text-amber-950 underline underline-offset-2 whitespace-nowrap text-left"
              >
                Sesuaikan wilayah
              </button>
            </div>
          )}

          {!plateInfo.sharedRegenciesNote && form.nomorPolisi.trim() && (
            <button
              type="button"
              onClick={() => {
                setForm((prev) => ({
                  ...prev,
                  provinsiOverride: prev.provinsiOverride || plateInfo.province,
                  wilayahOverride: prev.wilayahOverride || plateInfo.regency,
                }));
                setShowRegionOverride((v) => !v);
              }}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800"
            >
              {showRegionOverride ? 'Sembunyikan penyesuaian wilayah' : 'Koreksi wilayah plat manual'}
            </button>
          )}

          {showRegionOverride && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="space-y-1">
                <label htmlFor="prov-override" className="block text-xs font-semibold text-slate-700">
                  Provinsi (Manual)
                </label>
                <select
                  id="prov-override"
                  value={form.provinsiOverride ?? ''}
                  onChange={(e) => handleField('provinsiOverride', e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="">Pilih provinsi</option>
                  {allProvinces.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="wil-override" className="block text-xs font-semibold text-slate-700">
                  Kabupaten / Kota
                </label>
                {form.provinsiOverride === 'Kalimantan Timur' || plateInfo.isKT ? (
                  <select
                    id="wil-override"
                    value={form.wilayahOverride ?? ''}
                    onChange={(e) => handleField('wilayahOverride', e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="">Pilih kab/kota Kaltim</option>
                    {KT_REGENCIES.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="wil-override"
                    type="text"
                    value={form.wilayahOverride ?? ''}
                    onChange={(e) => handleField('wilayahOverride', e.target.value)}
                    placeholder="Contoh: Kota Surabaya"
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                )}
              </div>
            </div>
          )}

          {/* Enhanced Repeat Vehicle Warning + Prior History */}
          {repeatHits.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50/90 p-4 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
                <div className="text-xs text-red-900 space-y-0.5">
                  <p className="font-bold text-sm">
                    Pelanggaran ke-{repeatHits.length + 1} (Kendaraan Berulang)
                  </p>
                  <p className="leading-relaxed">
                    Sesuai peringatan Surat Teguran Dishub Kukar: kendaraan ini sudah pernah
                    terdata <strong>{repeatHits.length}x</strong> sebelumnya sehingga masuk daftar{' '}
                    <strong>pengawasan khusus</strong>. Data tetap dapat disimpan sebagai riwayat
                    baru.
                  </p>
                </div>
              </div>
              <ul className="border-t border-red-200/80 pt-2 space-y-1.5">
                {repeatHits.slice(0, 3).map((hit) => (
                  <li
                    key={`${hit.id}-${hit.rowNumber}`}
                    className="text-xs text-red-950 flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="font-mono tabular-nums font-semibold">
                      {hit.tanggal} {hit.waktu}
                    </span>
                    <span className="text-red-800 truncate flex-1">
                      {hit.lokasiTemuan || 'Lokasi tidak tercatat'} · {hit.muatan || '-'}
                    </span>
                    <span className="font-semibold text-red-700 shrink-0">
                      {hit.kategoriRingkas}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="jenis-kendaraan" className="block text-sm font-semibold text-slate-800">
              Jenis Kendaraan
            </label>
            <select
              id="jenis-kendaraan"
              value={form.jenisKendaraan}
              onChange={(e) => handleField('jenisKendaraan', e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
            >
              <option value="">Pilih jenis kendaraan</option>
              {JENIS_KENDARAAN_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="perusahaan" className="block text-sm font-semibold text-slate-800">
              Perusahaan / Pemilik
            </label>
            <input
              id="perusahaan"
              type="text"
              value={form.perusahaan}
              onChange={(e) => handleField('perusahaan', e.target.value)}
              placeholder="Contoh: PT Maju Jaya Trans"
              className="w-full min-h-[46px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
            />
          </div>
        </div>

        {/* Jenis Muatan with explicit "Lainnya" + description */}
        <div className="space-y-2.5">
          <label htmlFor="muatan-select" className="block text-sm font-semibold text-slate-800">
            Jenis Muatan <span className="text-red-600">*</span>
          </label>
          <select
            id="muatan-select"
            value={isCustomCargo ? 'Lainnya' : form.muatan}
            onChange={(e) => handleSelectCargo(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
          >
            <option value="">Pilih jenis muatan</option>
            {MUATAN_SUGGESTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1.5">
            {['Batu Bara', 'Kelapa Sawit / TBS', 'Pasir / Batu / Split', 'Tanah Urug', 'Semen / Material Bangunan', 'Sembako / Logistik', 'Lainnya'].map((c) => {
              const selected = c === 'Lainnya' ? isCustomCargo : form.muatan === c && !isCustomCargo;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleSelectCargo(c)}
                  className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-[#0C244A] text-white border-[#0C244A]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>

          {isCustomCargo && (
            <div className="space-y-1.5 pt-1">
              <label htmlFor="muatan-lainnya" className="block text-xs font-semibold text-slate-700">
                Keterangan Jenis Muatan Lainnya <span className="text-red-600">*</span>
              </label>
              <input
                id="muatan-lainnya"
                type="text"
                value={customCargoNote}
                onChange={(e) => {
                  setCustomCargoNote(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Contoh: Limbah sawit, mesin genset, pakan ternak, dll."
                className="w-full min-h-[46px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-blue-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <div className="space-y-1.5">
            <label htmlFor="asal" className="block text-sm font-semibold text-slate-800">
              Asal Perjalanan
            </label>
            <input
              id="asal"
              list="wilayah-list"
              type="text"
              value={form.asal}
              onChange={(e) => handleField('asal', e.target.value)}
              placeholder="Contoh: Samarinda"
              className="w-full min-h-[46px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
            />
          </div>

          <button
            type="button"
            onClick={handleSwapOriginDest}
            title="Tukar asal dan tujuan"
            aria-label="Tukar asal dan tujuan"
            className="hidden sm:flex min-h-[46px] w-[46px] items-center justify-center text-slate-600 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div className="space-y-1.5">
            <label htmlFor="tujuan" className="block text-sm font-semibold text-slate-800">
              Tujuan Perjalanan
            </label>
            <input
              id="tujuan"
              list="wilayah-list"
              type="text"
              value={form.tujuan}
              onChange={(e) => handleField('tujuan', e.target.value)}
              placeholder="Contoh: Tenggarong"
              className="w-full min-h-[46px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
            />
          </div>
          <datalist id="wilayah-list">
            {areaOptions.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="pengemudi" className="block text-sm font-semibold text-slate-800">
              Nama Pengemudi
            </label>
            <input
              id="pengemudi"
              type="text"
              value={form.namaPengemudi}
              onChange={(e) => handleField('namaPengemudi', e.target.value)}
              placeholder="Nama sesuai SIM"
              className="w-full min-h-[46px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="hp-pengemudi" className="block text-sm font-semibold text-slate-800">
              No. HP / WhatsApp Pengemudi
            </label>
            <input
              id="hp-pengemudi"
              type="tel"
              inputMode="tel"
              value={form.noHpPengemudi}
              onChange={(e) => handleField('noHpPengemudi', e.target.value)}
              placeholder="Contoh: 0812xxxxxxxx"
              className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
            />
          </div>
        </div>
      </section>

      {/* B. WAKTU & LOKASI TEMUAN */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="border-b border-slate-100 pb-3.5">
          <h3 className="text-base font-bold text-slate-900">B. Waktu &amp; Lokasi Temuan</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="tanggal" className="block text-sm font-semibold text-slate-800">
              Tanggal Temuan <span className="text-red-600">*</span>
            </label>
            <input
              id="tanggal"
              type="date"
              value={form.tanggal}
              onChange={(e) => handleField('tanggal', e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="waktu" className="block text-sm font-semibold text-slate-800">
              Waktu Temuan
            </label>
            <div className="flex gap-2">
              <input
                id="waktu"
                type="time"
                value={form.waktu}
                onChange={(e) => handleField('waktu', e.target.value)}
                className="flex-1 min-h-[46px] px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
              />
              <button
                type="button"
                onClick={() => {
                  handleField('tanggal', getTodayDate());
                  handleField('waktu', getCurrentTime());
                }}
                className="min-h-[46px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl hover:bg-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Clock className="w-3.5 h-3.5" />
                Sekarang
              </button>
            </div>
          </div>
        </div>

        {inRestrictedHours && !form.pelanggaranJamOps && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2.5">
            <span>
              Waktu <strong>{form.waktu}</strong> berada dalam pembatasan Jam Operasional (06.00–09.00
              / 16.00–20.00).
            </span>
            <button
              type="button"
              onClick={() => handleField('pelanggaranJamOps', true)}
              className="font-semibold text-sky-950 underline underline-offset-2 whitespace-nowrap text-left"
            >
              Centang jam operasional
            </button>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="lokasi" className="block text-sm font-semibold text-slate-800">
            Lokasi Temuan
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="lokasi"
              list="lokasi-list"
              type="text"
              value={form.lokasiTemuan}
              onChange={(e) => handleField('lokasiTemuan', e.target.value)}
              placeholder="Contoh: Simpang 4 Loa Janan"
              className="w-full min-h-[46px] pl-10 pr-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
            />
          </div>
          <datalist id="lokasi-list">
            {locationOptions.map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {LOKASI_SUGGESTIONS.slice(0, 5).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => handleField('lokasiTemuan', loc)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg border transition-colors ${
                  form.lokasiTemuan === loc
                    ? 'bg-[#0C244A] text-white border-[#0C244A]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* C. HASIL PEMERIKSAAN */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-3.5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              C. Hasil Pemeriksaan <span className="text-red-600">*</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Sentuh untuk mencentang satu atau lebih poin temuan sesuai kondisi lapangan.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums shrink-0">
            {checkedCount} dipilih
          </span>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-amber-800">
            1. Dimensi Kendaraan (Over Dimension)
          </h4>
          <div className="space-y-2">
            {odItems.map((item) => {
              const checked = form[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => handleField(item.key, !checked)}
                  className={`w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                    checked
                      ? 'bg-amber-50 border-amber-400 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-amber-600 border-amber-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                  <span className="text-sm font-medium leading-snug">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-red-700">2. Muatan (Over Loading)</h4>
          <div className="space-y-2">
            {olItems.map((item) => {
              const checked = form[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => handleField(item.key, !checked)}
                  className={`w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                    checked
                      ? 'bg-red-50 border-red-400 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-red-600 border-red-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                  <span className="text-sm font-medium leading-snug">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-sky-800">3. Pelanggaran Lainnya</h4>
          <div className="space-y-2">
            {otherItems.map((item) => {
              const checked = form[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => handleField(item.key, !checked)}
                  className={`w-full min-h-[50px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                    checked
                      ? 'bg-sky-50 border-sky-400 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                  <span className="text-sm font-medium leading-snug">{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="pt-1 space-y-1.5">
            <label
              htmlFor="pelanggaran-lainnya"
              className="block text-xs font-semibold text-slate-700"
            >
              Lainnya (opsional)
            </label>
            <input
              id="pelanggaran-lainnya"
              type="text"
              value={form.pelanggaranLainnya}
              onChange={(e) => handleField('pelanggaranLainnya', e.target.value)}
              placeholder="Contoh: Uji KIR mati, lampu belakang tidak menyala, dll."
              className="w-full min-h-[46px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
            />
          </div>
        </div>
      </section>

      {/* D. BUKTI FOTO KENDARAAN (1 FOTO) */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="border-b border-slate-100 pb-3.5">
          <h3 className="text-base font-bold text-slate-900">D. Bukti Foto Kendaraan (1 Foto)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Foto dikompresi otomatis agar langsung tersimpan rapi di Google Sheets dan dapat tampil
            pada Surat Teguran.
          </p>
        </div>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => void handlePhotoFile(e.target.files?.[0])}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void handlePhotoFile(e.target.files?.[0])}
        />

        {photoError && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
            {photoError}
          </div>
        )}

        {form.fotoBukti ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
              <img
                src={form.fotoBukti}
                alt="Pratinjau bukti foto kendaraan"
                className="w-full max-h-72 object-contain mx-auto"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Terlampir{photoSizeKb ? ` · ~${photoSizeKb} KB (siap disimpan ke Sheets)` : ''}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Foto Ulang
                </button>
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isCompressingPhoto}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[76px] px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50/60 hover:border-blue-400 transition-colors flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-800 disabled:opacity-60"
            >
              <Camera className="w-5 h-5 text-[#0C244A]" />
              {isCompressingPhoto ? 'Memproses foto...' : 'Ambil dari Kamera'}
            </button>
            <button
              type="button"
              disabled={isCompressingPhoto}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[76px] px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-blue-50/60 hover:border-blue-400 transition-colors flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-800 disabled:opacity-60"
            >
              <ImagePlus className="w-5 h-5 text-[#0C244A]" />
              Pilih dari Galeri
            </button>
          </div>
        )}
      </section>

      {/* G & I. CATATAN & PETUGAS */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="border-b border-slate-100 pb-3.5">
          <h3 className="text-base font-bold text-slate-900">E. Catatan &amp; Petugas</h3>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="catatan" className="block text-sm font-semibold text-slate-800">
            Catatan Petugas
          </label>
          <textarea
            id="catatan"
            rows={3}
            value={form.catatanPetugas}
            onChange={(e) => handleField('catatanPetugas', e.target.value)}
            placeholder="Catatan tambahan hasil pemeriksaan atau respon pengemudi..."
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700 resize-y"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="petugas" className="block text-sm font-semibold text-slate-800">
            Nama Petugas Dinas Perhubungan
          </label>
          <input
            id="petugas"
            type="text"
            value={form.namaPetugas}
            onChange={(e) => handleField('namaPetugas', e.target.value)}
            placeholder="Nama petugas pencatat"
            className="w-full min-h-[46px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
          />
        </div>
      </section>

      {/* Desktop submit bar */}
      <div className="hidden md:flex items-center justify-end gap-3 pt-1">
        {editingRecord && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="min-h-[48px] px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
          >
            Batal
          </button>
        )}
        <button
          type="submit"
          disabled={isSaving || isCompressingPhoto}
          className="min-h-[48px] px-6 py-2.5 text-sm font-semibold text-white bg-[#0C244A] rounded-xl hover:bg-[#133366] transition-colors disabled:opacity-60 inline-flex items-center gap-2 shadow-sm"
        >
          <Save className="w-4 h-4" />
          {isSaving
            ? 'Menyimpan ke Sheets...'
            : editingRecord
              ? 'Tinjau & Perbarui Baris'
              : 'Simpan ke Google Sheets'}
        </button>
      </div>

      {/* Mobile primary submit */}
      <div className="md:hidden pt-1">
        <button
          type="submit"
          disabled={isSaving || isCompressingPhoto}
          className="w-full min-h-[52px] px-5 py-3 text-sm font-semibold text-white bg-[#0C244A] rounded-xl hover:bg-[#133366] active:scale-[0.99] transition-all disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-sm"
        >
          <Save className="w-4 h-4" />
          {isSaving
            ? 'Menyimpan ke Sheets...'
            : editingRecord
              ? 'Tinjau & Perbarui Baris'
              : 'Simpan ke Google Sheets'}
        </button>
      </div>
    </form>
  );
}
