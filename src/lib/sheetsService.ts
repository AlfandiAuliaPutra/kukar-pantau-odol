import {
  SHEET_HEADERS,
  type SheetConnection,
  type ViolationFormInput,
  type ViolationRecord,
} from '../types/odol';
import { parseLicensePlate } from '../data/plateCodes';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DEFAULT_TAB_TITLE = 'Data_ODOL';
const LAST_COL = 'AE'; // 31 columns (A..AE)

export class AuthExpiredError extends Error {
  constructor(message = 'Sesi akses Google telah berakhir. Silakan masuk kembali.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

export interface SheetTabMeta {
  sheetId: number;
  title: string;
}

export interface SpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  sheets: SheetTabMeta[];
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(trimmed);
  if (urlMatch) return urlMatch[1];

  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;

  return null;
}

function escapeSheetRange(sheetName: string, range: string): string {
  const escaped = sheetName.replace(/'/g, "''");
  return encodeURIComponent(`'${escaped}'!${range}`);
}

async function sheetsFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new AuthExpiredError();
  }

  if (!res.ok) {
    let detail = `Gagal menghubungi Google Sheets (${res.status}).`;
    try {
      const payload = await res.json();
      if (payload?.error?.message) {
        if (res.status === 403) {
          detail =
            'Akses ditolak. Pastikan akun Google Anda memiliki izin edit pada spreadsheet ini.';
        } else if (res.status === 404) {
          detail = 'Spreadsheet tidak ditemukan. Periksa kembali tautan atau ID yang dimasukkan.';
        } else {
          detail = payload.error.message;
        }
      }
    } catch {
      // keep default message
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

function toYesNo(value: boolean): string {
  return value ? 'Ya' : 'Tidak';
}

function fromYesNo(raw: string | undefined): boolean {
  if (!raw) return false;
  const v = raw.trim().toLowerCase();
  return v === 'ya' || v === 'yes' || v === 'true' || v === '1' || v === '✓' || v === 'v';
}

export function buildCategorySummary(input: {
  odPanjang: boolean;
  odLebar: boolean;
  odTinggi: boolean;
  olMelebihiBak: boolean;
  olMelebihiJbi: boolean;
  olSumbuTurun: boolean;
  pelanggaranIkatTutup: boolean;
  pelanggaranJamOps: boolean;
  pelanggaranKirMati: boolean;
  pelanggaranLaikJalan: boolean;
  pelanggaranLainnya: string;
}): {
  kategoriRingkas: string;
  hasOD: boolean;
  hasOL: boolean;
  hasOther: boolean;
  jumlahTemuan: number;
} {
  const hasOD = input.odPanjang || input.odLebar || input.odTinggi;
  const hasOL = input.olMelebihiBak || input.olMelebihiJbi || input.olSumbuTurun;
  const hasOtherText = input.pelanggaranLainnya.trim().length > 0;
  const hasOther =
    input.pelanggaranIkatTutup ||
    input.pelanggaranJamOps ||
    input.pelanggaranKirMati ||
    input.pelanggaranLaikJalan ||
    hasOtherText;

  const jumlahTemuan = [
    input.odPanjang,
    input.odLebar,
    input.odTinggi,
    input.olMelebihiBak,
    input.olMelebihiJbi,
    input.olSumbuTurun,
    input.pelanggaranIkatTutup,
    input.pelanggaranJamOps,
    input.pelanggaranKirMati,
    input.pelanggaranLaikJalan,
    hasOtherText,
  ].filter(Boolean).length;

  const labels: string[] = [];
  if (hasOD) labels.push('OD');
  if (hasOL) labels.push('OL');
  if (hasOther) labels.push('Lainnya');

  return {
    kategoriRingkas: labels.length > 0 ? labels.join(' & ') : 'Teguran Umum',
    hasOD,
    hasOL,
    hasOther,
    jumlahTemuan,
  };
}

function generateRecordId(tanggal: string): string {
  const compact = (tanggal || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ODOL-${compact}-${rand}`;
}

function inputToRowValues(
  id: string,
  timestamp: string,
  input: ViolationFormInput
): string[] {
  const parsed = parseLicensePlate(input.nomorPolisi);
  const nomorPolisi = parsed.normalized || input.nomorPolisi.trim().toUpperCase();
  const kodePlat = parsed.prefix;
  const provinsiPlat = input.provinsiOverride?.trim() || parsed.province || 'Tidak Dikenal';
  const wilayahPlat =
    input.wilayahOverride?.trim() ||
    (parsed.isKT ? parsed.regency : parsed.regency || provinsiPlat);

  const summary = buildCategorySummary(input);

  return [
    id,
    timestamp,
    input.tanggal,
    input.waktu,
    input.lokasiTemuan.trim(),
    nomorPolisi,
    kodePlat,
    provinsiPlat,
    wilayahPlat,
    input.jenisKendaraan.trim(),
    input.perusahaan.trim(),
    input.muatan.trim(),
    input.namaPengemudi.trim(),
    input.noHpPengemudi.trim(),
    input.asal.trim(),
    input.tujuan.trim(),
    toYesNo(input.odPanjang),
    toYesNo(input.odLebar),
    toYesNo(input.odTinggi),
    toYesNo(input.olMelebihiBak),
    toYesNo(input.olMelebihiJbi),
    toYesNo(input.olSumbuTurun),
    toYesNo(input.pelanggaranIkatTutup),
    toYesNo(input.pelanggaranJamOps),
    input.pelanggaranLainnya.trim(),
    summary.kategoriRingkas,
    input.catatanPetugas.trim(),
    input.namaPetugas.trim(),
    input.fotoBukti || '',
    toYesNo(input.pelanggaranKirMati),
    toYesNo(input.pelanggaranLaikJalan),
  ];
}

function rowValuesToRecord(row: string[], rowNumber: number): ViolationRecord {
  const get = (idx: number) => (row[idx] ?? '').toString().trim();

  const nomorPolisi = get(5);
  const parsed = parseLicensePlate(nomorPolisi);

  const odPanjang = fromYesNo(get(16));
  const odLebar = fromYesNo(get(17));
  const odTinggi = fromYesNo(get(18));
  const olMelebihiBak = fromYesNo(get(19));
  const olMelebihiJbi = fromYesNo(get(20));
  const olSumbuTurun = fromYesNo(get(21));
  const pelanggaranIkatTutup = fromYesNo(get(22));
  const pelanggaranJamOps = fromYesNo(get(23));
  const pelanggaranLainnya = get(24);
  const pelanggaranKirMati = fromYesNo(get(29));
  const pelanggaranLaikJalan = fromYesNo(get(30));

  const summary = buildCategorySummary({
    odPanjang,
    odLebar,
    odTinggi,
    olMelebihiBak,
    olMelebihiJbi,
    olSumbuTurun,
    pelanggaranIkatTutup,
    pelanggaranJamOps,
    pelanggaranKirMati,
    pelanggaranLaikJalan,
    pelanggaranLainnya,
  });

  const kodePlatDepan = get(6) || parsed.prefix;
  const provinsiPlat = get(7) || parsed.province || 'Tidak Dikenal';
  const wilayahPlat = get(8) || parsed.regency || provinsiPlat;
  const rawFoto = get(28);
  const fotoBukti = rawFoto.startsWith('data:image/') || rawFoto.startsWith('http') ? rawFoto : '';

  return {
    rowNumber,
    id: get(0) || `ROW-${rowNumber}`,
    timestamp: get(1),
    tanggal: normalizeDateString(get(2)),
    waktu: normalizeTimeString(get(3)),
    lokasiTemuan: get(4),
    nomorPolisi,
    kodePlatDepan,
    provinsiPlat,
    wilayahPlat,
    jenisKendaraan: get(9),
    perusahaan: get(10),
    muatan: get(11),
    namaPengemudi: get(12),
    noHpPengemudi: get(13),
    asal: get(14),
    tujuan: get(15),
    odPanjang,
    odLebar,
    odTinggi,
    olMelebihiBak,
    olMelebihiJbi,
    olSumbuTurun,
    pelanggaranIkatTutup,
    pelanggaranJamOps,
    pelanggaranKirMati,
    pelanggaranLaikJalan,
    pelanggaranLainnya,
    kategoriRingkas: get(25) || summary.kategoriRingkas,
    catatanPetugas: get(26),
    namaPetugas: get(27),
    fotoBukti,
    hasOD: summary.hasOD,
    hasOL: summary.hasOL,
    hasOther: summary.hasOther,
    jumlahTemuan: summary.jumlahTemuan,
  };
}

function normalizeDateString(raw: string): string {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return s;
}

function normalizeTimeString(raw: string): string {
  const s = raw.trim().replace('.', ':');
  const m = /^(\d{1,2}):(\d{2})/.exec(s);
  if (!m) return s;
  return `${m[1].padStart(2, '0')}:${m[2]}`;
}

export async function createOdolSpreadsheet(
  token: string,
  title = 'Data Pelanggaran ODOL — Dishub Kukar'
): Promise<SheetConnection> {
  const created = await sheetsFetch<{
    spreadsheetId: string;
    properties: { title: string };
    sheets: Array<{ properties: { sheetId: number; title: string } }>;
  }>(SHEETS_API_BASE, token, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title, locale: 'id_ID' },
      sheets: [
        {
          properties: {
            title: DEFAULT_TAB_TITLE,
            gridProperties: {
              rowCount: 1000,
              columnCount: SHEET_HEADERS.length,
              frozenRowCount: 1,
            },
          },
        },
      ],
    }),
  });

  const firstSheet = created.sheets[0].properties;
  const spreadsheetId = created.spreadsheetId;

  await sheetsFetch(
    `${SHEETS_API_BASE}/${spreadsheetId}/values/${escapeSheetRange(firstSheet.title, `A1:${LAST_COL}1`)}?valueInputOption=RAW`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [[...SHEET_HEADERS]] }),
    }
  );

  await sheetsFetch(`${SHEETS_API_BASE}/${spreadsheetId}:batchUpdate`, token, {
    method: 'POST',
    body: JSON.stringify({
      requests: [
        {
          repeatCell: {
            range: {
              sheetId: firstSheet.sheetId,
              startRowIndex: 0,
              endRowIndex: 1,
              startColumnIndex: 0,
              endColumnIndex: SHEET_HEADERS.length,
            },
            cell: {
              userEnteredFormat: {
                backgroundColor: { red: 0.05, green: 0.14, blue: 0.28 },
                textFormat: {
                  foregroundColor: { red: 1, green: 1, blue: 1 },
                  bold: true,
                  fontSize: 10,
                },
                verticalAlignment: 'MIDDLE',
                wrapStrategy: 'WRAP',
              },
            },
            fields:
              'userEnteredFormat(backgroundColor,textFormat,verticalAlignment,wrapStrategy)',
          },
        },
        {
          updateDimensionProperties: {
            range: {
              sheetId: firstSheet.sheetId,
              dimension: 'ROWS',
              startIndex: 0,
              endIndex: 1,
            },
            properties: { pixelSize: 40 },
            fields: 'pixelSize',
          },
        },
      ],
    }),
  });

  return {
    spreadsheetId,
    spreadsheetTitle: created.properties.title,
    sheetName: firstSheet.title,
    sheetId: firstSheet.sheetId,
  };
}

export async function fetchSpreadsheetMeta(
  token: string,
  spreadsheetId: string
): Promise<SpreadsheetMeta> {
  const data = await sheetsFetch<{
    spreadsheetId: string;
    properties: { title: string };
    sheets: Array<{ properties: { sheetId: number; title: string } }>;
  }>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,properties.title,sheets.properties(sheetId,title)`,
    token
  );

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties.title,
    sheets: (data.sheets ?? []).map((s) => ({
      sheetId: s.properties.sheetId,
      title: s.properties.title,
    })),
  };
}

export async function initializeHeadersIfEmpty(
  token: string,
  spreadsheetId: string,
  sheetName: string
): Promise<boolean> {
  const data = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${escapeSheetRange(sheetName, `A1:${LAST_COL}1`)}`,
    token
  );

  const existingRow = data.values?.[0] ?? [];
  const hasAnyHeader = existingRow.some((cell) => cell && cell.trim().length > 0);
  if (hasAnyHeader) return false;

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${escapeSheetRange(sheetName, `A1:${LAST_COL}1`)}?valueInputOption=RAW`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [[...SHEET_HEADERS]] }),
    }
  );
  return true;
}

export async function loadOdolRecords(
  token: string,
  spreadsheetId: string,
  sheetName: string
): Promise<{ records: ViolationRecord[]; hasHeaders: boolean; headerCount: number }> {
  const data = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${escapeSheetRange(sheetName, `A1:${LAST_COL}`)}`,
    token
  );

  const rows = data.values ?? [];
  if (rows.length === 0) {
    return { records: [], hasHeaders: false, headerCount: 0 };
  }

  const headerRow = rows[0] ?? [];
  const hasHeaders = headerRow.some((c) => c && c.trim().length > 0);
  const dataRows = rows.slice(1);

  const records: ViolationRecord[] = [];
  dataRows.forEach((row, idx) => {
    const isCompletelyEmpty = !row || row.every((c) => !c || c.toString().trim() === '');
    if (isCompletelyEmpty) return;
    records.push(rowValuesToRecord(row, idx + 2));
  });

  records.sort((a, b) => {
    const keyA = `${a.tanggal} ${a.waktu || '00:00'} ${String(a.rowNumber).padStart(6, '0')}`;
    const keyB = `${b.tanggal} ${b.waktu || '00:00'} ${String(b.rowNumber).padStart(6, '0')}`;
    return keyB.localeCompare(keyA);
  });

  return { records, hasHeaders, headerCount: headerRow.length };
}

export async function appendOdolRecord(
  token: string,
  spreadsheetId: string,
  sheetName: string,
  input: ViolationFormInput
): Promise<ViolationRecord> {
  const id = generateRecordId(input.tanggal);
  const timestamp = new Date().toISOString();
  const values = inputToRowValues(id, timestamp, input);

  // Use RAW for the base64 photo or USER_ENTERED? USER_ENTERED can garble strings starting with '=' or '+',
  // so use RAW to preserve exact dates, phone numbers (leading 0), and base64 photo strings intact!
  const res = await sheetsFetch<{ updates?: { updatedRange?: string } }>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${escapeSheetRange(sheetName, `A:${LAST_COL}`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({ values: [values] }),
    }
  );

  const rangeMatch = /(\d+)(?::[A-Z]+(\d+))?$/.exec(res.updates?.updatedRange ?? '');
  const rowNumber = rangeMatch ? Number(rangeMatch[2] || rangeMatch[1]) : 2;
  return rowValuesToRecord(values, rowNumber);
}

export async function updateOdolRecord(
  token: string,
  spreadsheetId: string,
  sheetName: string,
  rowNumber: number,
  existingId: string,
  existingTimestamp: string,
  input: ViolationFormInput
): Promise<ViolationRecord> {
  const values = inputToRowValues(existingId, existingTimestamp || new Date().toISOString(), input);
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${escapeSheetRange(sheetName, `A${rowNumber}:${LAST_COL}${rowNumber}`)}?valueInputOption=RAW`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [values] }),
    }
  );
  return rowValuesToRecord(values, rowNumber);
}

export async function deleteOdolRecord(
  token: string,
  spreadsheetId: string,
  sheetId: number,
  rowNumber: number
): Promise<void> {
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowNumber - 1,
                endIndex: rowNumber,
              },
            },
          },
        ],
      }),
    }
  );
}

export function exportRecordsToCsv(records: ViolationRecord[], filename = 'data-odol-kukar.csv') {
  const escapeCsv = (val: string) => {
    const str = (val ?? '').toString();
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  // Omit huge base64 strings from CSV download; replace with descriptive status
  const lines = [SHEET_HEADERS.map(escapeCsv).join(',')];
  records.forEach((r) => {
    const row = [
      r.id,
      r.timestamp,
      r.tanggal,
      r.waktu,
      r.lokasiTemuan,
      r.nomorPolisi,
      r.kodePlatDepan,
      r.provinsiPlat,
      r.wilayahPlat,
      r.jenisKendaraan,
      r.perusahaan,
      r.muatan,
      r.namaPengemudi,
      r.noHpPengemudi,
      r.asal,
      r.tujuan,
      toYesNo(r.odPanjang),
      toYesNo(r.odLebar),
      toYesNo(r.odTinggi),
      toYesNo(r.olMelebihiBak),
      toYesNo(r.olMelebihiJbi),
      toYesNo(r.olSumbuTurun),
      toYesNo(r.pelanggaranIkatTutup),
      toYesNo(r.pelanggaranJamOps),
      r.pelanggaranLainnya,
      r.kategoriRingkas,
      r.catatanPetugas,
      r.namaPetugas,
      r.fotoBukti ? 'Ada Foto (tersimpan di Google Sheets)' : 'Tidak Ada',
      toYesNo(r.pelanggaranKirMati),
      toYesNo(r.pelanggaranLaikJalan),
    ];
    lines.push(row.map(escapeCsv).join(','));
  });

  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
