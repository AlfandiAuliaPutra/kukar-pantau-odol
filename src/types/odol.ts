export interface PlateInfo {
  raw: string;
  normalized: string;
  prefix: string;
  number: string;
  suffix: string;
  suffixFirstLetter: string;
  province: string;
  regency: string;
  sharedRegenciesNote: string | null;
  isKT: boolean;
  isKnownPrefix: boolean;
  isValidFormat: boolean;
}

export interface ViolationFormInput {
  tanggal: string; // YYYY-MM-DD
  waktu: string; // HH:mm
  lokasiTemuan: string;
  nomorPolisi: string;
  provinsiOverride?: string;
  wilayahOverride?: string;
  jenisKendaraan: string;
  perusahaan: string;
  muatan: string;
  namaPengemudi: string;
  noHpPengemudi: string;
  asal: string;
  tujuan: string;
  // 1. Dimensi Kendaraan (Over Dimension)
  odPanjang: boolean;
  odLebar: boolean;
  odTinggi: boolean;
  // 2. Muatan (Over Loading)
  olMelebihiBak: boolean;
  olMelebihiJbi: boolean;
  olSumbuTurun: boolean;
  // 3. Pelanggaran Lainnya
  pelanggaranIkatTutup: boolean;
  pelanggaranJamOps: boolean;
  pelanggaranKirMati: boolean;
  pelanggaranLaikJalan: boolean;
  pelanggaranLainnya: string;
  // Catatan, Petugas & Bukti Foto
  catatanPetugas: string;
  namaPetugas: string;
  fotoBukti: string; // Compressed JPEG data URL (<= 45,000 chars for Google Sheets cell)
}

export interface ViolationRecord extends ViolationFormInput {
  rowNumber: number; // 1-indexed row in Google Sheet (header is row 1)
  id: string;
  timestamp: string;
  kodePlatDepan: string;
  provinsiPlat: string;
  wilayahPlat: string;
  kategoriRingkas: string;
  hasOD: boolean;
  hasOL: boolean;
  hasOther: boolean;
  jumlahTemuan: number;
}

export interface SheetConnection {
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetName: string;
  sheetId: number;
}

export interface DashboardFilters {
  dateFrom: string;
  dateTo: string;
  province: string;
  ktRegency: string;
  cargo: string;
  category: 'ALL' | 'OD' | 'OL' | 'OTHER';
  location: string;
  search: string;
}

export type AppTab = 'dashboard' | 'input' | 'records' | 'sheet';

export const JENIS_KENDARAAN_OPTIONS = [
  'Truk Engkel (4 Roda)',
  'Truk Colt Diesel (6 Roda / CDD)',
  'Truk Dump Truck',
  'Truk Fuso / Sedang',
  'Truk Tronton (10 Roda)',
  'Truk Box',
  'Truk Trailer / Kontainer',
  'Truk Tangki',
  'Pick Up / Bak Terbuka',
  'Lainnya',
] as const;

export const MUATAN_SUGGESTIONS = [
  'Batu Bara',
  'Kelapa Sawit / TBS',
  'CPO (Minyak Sawit)',
  'Pasir / Batu / Split',
  'Tanah Urug',
  'Semen / Material Bangunan',
  'Kayu / Log',
  'Besi / Baja / Konstruksi',
  'Sembako / Logistik',
  'Pupuk / Hasil Bumi',
  'BBM / Bahan Bakar',
  'Alat Berat',
  'Lainnya',
] as const;

export const LOKASI_SUGGESTIONS = [
  'Jl. Pesut / Timbau Tenggarong',
  'Jembatan Kartanegara (Arah Tenggarong)',
  'Simpang 4 Loa Janan',
  'Jl. Soekarno-Hatta KM 12 Loa Janan',
  'Simpang 3 Tenggarong Seberang',
  'Jl. Poros Samarinda – Tenggarong',
  'Jl. Poros Balikpapan – Samarinda (Samboja)',
  'Muara Jawa',
  'Sebulu',
  'Kota Bangun',
] as const;

export const WILAYAH_SUGGESTIONS = [
  'Tenggarong',
  'Tenggarong Seberang',
  'Loa Janan',
  'Loa Kulu',
  'Samboja',
  'Muara Jawa',
  'Sebulu',
  'Kota Bangun',
  'Samarinda',
  'Balikpapan',
  'Bontang',
  'Sangatta (Kutai Timur)',
  'Sendawar (Kutai Barat)',
  'Penajam (PPU)',
  'Tanah Grogot (Paser)',
  'Berau',
  'Banjarmasin (Kalsel)',
] as const;

export const SHEET_HEADERS = [
  'ID Pencatatan',
  'Waktu Simpan',
  'Tanggal Temuan',
  'Jam Temuan',
  'Lokasi Temuan',
  'Nomor Polisi',
  'Kode Plat',
  'Provinsi Plat',
  'Wilayah Plat (Kab/Kota)',
  'Jenis Kendaraan',
  'Perusahaan / Pemilik',
  'Jenis Muatan',
  'Nama Pengemudi',
  'No. HP Pengemudi',
  'Asal',
  'Tujuan',
  'OD: Perubahan Panjang',
  'OD: Lebar > ±2,5 m',
  'OD: Tinggi > ±4,2 m',
  'OL: Melebihi Bak',
  'OL: Melebihi JBI (STNK)',
  'OL: Sumbu Terlihat Turun',
  'Lain: Tidak Ditutup/Diikat',
  'Lain: Jam Operasional',
  'Lain: Keterangan Lainnya',
  'Kategori Ringkas',
  'Catatan Petugas',
  'Nama Petugas Dishub',
  'Foto Bukti Kendaraan',
  'Lain: Uji KIR Mati',
  'Lain: Teknis & Laik Jalan',
] as const;

export const VIOLATION_CHECKLIST_META = [
  {
    key: 'odPanjang',
    group: 'OD' as const,
    groupLabel: 'Over Dimension',
    shortLabel: 'Perubahan panjang',
    label: 'Perubahan panjang kendaraan tidak sesuai ketentuan',
  },
  {
    key: 'odLebar',
    group: 'OD' as const,
    groupLabel: 'Over Dimension',
    shortLabel: 'Lebar > ±2,5 m',
    label: 'Perubahan lebar kendaraan melebihi ±2,5 meter',
  },
  {
    key: 'odTinggi',
    group: 'OD' as const,
    groupLabel: 'Over Dimension',
    shortLabel: 'Tinggi > ±4,2 m',
    label: 'Perubahan tinggi kendaraan melebihi ±4,2 meter',
  },
  {
    key: 'olMelebihiBak',
    group: 'OL' as const,
    groupLabel: 'Over Loading',
    shortLabel: 'Melebihi bak',
    label: 'Muatan melebihi bak kendaraan',
  },
  {
    key: 'olMelebihiJbi',
    group: 'OL' as const,
    groupLabel: 'Over Loading',
    shortLabel: 'Melebihi JBI (STNK)',
    label: 'Muatan melebihi JBI (STNK)',
  },
  {
    key: 'olSumbuTurun',
    group: 'OL' as const,
    groupLabel: 'Over Loading',
    shortLabel: 'Sumbu terlihat turun',
    label: 'Sumbu kendaraan terlihat turun (indikasi beban berlebih)',
  },
  {
    key: 'pelanggaranIkatTutup',
    group: 'OTHER' as const,
    groupLabel: 'Pelanggaran Lainnya',
    shortLabel: 'Tidak ditutup/diikat',
    label: 'Muatan tidak ditutup/diikat dengan baik',
  },
  {
    key: 'pelanggaranJamOps',
    group: 'OTHER' as const,
    groupLabel: 'Pelanggaran Lainnya',
    shortLabel: 'Jam operasional',
    label: 'Jam Operasional (06.00 – 09.00 dan 16.00 – 20.00)',
  },
  {
    key: 'pelanggaranKirMati',
    group: 'OTHER' as const,
    groupLabel: 'Pelanggaran Lainnya',
    shortLabel: 'Uji KIR mati',
    label: 'Uji KIR mati',
  },
  {
    key: 'pelanggaranLaikJalan',
    group: 'OTHER' as const,
    groupLabel: 'Pelanggaran Lainnya',
    shortLabel: 'Teknis & laik jalan',
    label: 'Persyaratan teknis dan laik jalan (lampu mati, kaca depan retak, spion rusak dll)',
  },
] as const;

export function isWithinOperationalRestriction(timeStr: string): boolean {
  const match = /^(\d{1,2}):(\d{2})/.exec(timeStr.trim());
  if (!match) return false;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return (minutes >= 360 && minutes <= 540) || (minutes >= 960 && minutes <= 1200);
}

/**
 * Normalisasi nomor HP Indonesia ke format internasional WhatsApp (628xxxx).
 */
export function normalizeIndonesianPhone(raw: string): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function formatIndonesianDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || '');
  if (!m) return isoDate || '-';
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const dayName = dayNames[dt.getDay()];
  return `${dayName}, ${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}`;
}

export function formatIndonesianDateNoDay(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || '');
  if (!m) return isoDate || '-';
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  return `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}`;
}
