import { useState } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Link2,
  RefreshCw,
  LogOut,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Copy,
  Unlink,
} from 'lucide-react';
import type { SheetConnection } from '../types/odol';
import {
  extractSpreadsheetId,
  fetchSpreadsheetMeta,
  type SheetTabMeta,
} from '../lib/sheetsService';
import { SHEET_HEADERS } from '../types/odol';

interface SheetSetupPanelProps {
  token: string;
  userEmail: string;
  userName: string;
  connection: SheetConnection | null;
  recordCount: number;
  lastSyncedAt: string | null;
  isSyncing: boolean;
  onCreateNew: (title: string) => Promise<void>;
  onConnectExisting: (conn: SheetConnection, initializeHeaders: boolean) => Promise<void>;
  onDisconnect: () => void;
  onRefresh: () => void;
  onSignOut: () => void;
  onAuthExpired: () => void;
  onCopyUrlNotify: () => void;
}

export function SheetSetupPanel({
  token,
  userEmail,
  userName,
  connection,
  recordCount,
  lastSyncedAt,
  isSyncing,
  onCreateNew,
  onConnectExisting,
  onDisconnect,
  onRefresh,
  onSignOut,
  onAuthExpired,
  onCopyUrlNotify,
}: SheetSetupPanelProps) {
  const [newTitle, setNewTitle] = useState('Data Pelanggaran ODOL — Dishub Kukar');
  const [isCreating, setIsCreating] = useState(false);

  const [urlInput, setUrlInput] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState<{
    spreadsheetId: string;
    title: string;
    sheets: SheetTabMeta[];
  } | null>(null);
  const [selectedSheetName, setSelectedSheetName] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsCreating(true);
    try {
      await onCreateNew(newTitle.trim() || 'Data Pelanggaran ODOL — Dishub Kukar');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat spreadsheet baru.';
      if (msg.toLowerCase().includes('berakhir')) onAuthExpired();
      else setError(msg);
    } finally {
      setIsCreating(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLookupResult(null);

    const id = extractSpreadsheetId(urlInput);
    if (!id) {
      setError('Masukkan tautan Google Sheets yang valid atau ID spreadsheet.');
      return;
    }

    setIsLookingUp(true);
    try {
      const meta = await fetchSpreadsheetMeta(token, id);
      if (meta.sheets.length === 0) {
        setError('Spreadsheet ini tidak memiliki tab yang dapat dibaca.');
        return;
      }
      setLookupResult(meta);
      setSelectedSheetName(meta.sheets[0].title);
    } catch (err) {
      if (err instanceof Error && err.name === 'AuthExpiredError') {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Gagal membaca metadata spreadsheet.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleConnectTab = async () => {
    if (!lookupResult || !selectedSheetName) return;
    const tab = lookupResult.sheets.find((s) => s.title === selectedSheetName);
    if (!tab) return;

    setError(null);
    setIsConnecting(true);
    try {
      await onConnectExisting(
        {
          spreadsheetId: lookupResult.spreadsheetId,
          spreadsheetTitle: lookupResult.title,
          sheetName: tab.title,
          sheetId: tab.sheetId,
        },
        true
      );
      setLookupResult(null);
      setUrlInput('');
    } catch (err) {
      if (err instanceof Error && err.name === 'AuthExpiredError') {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Gagal menghubungkan spreadsheet.');
    } finally {
      setIsConnecting(false);
    }
  };

  const sheetUrl = connection
    ? `https://docs.google.com/spreadsheets/d/${connection.spreadsheetId}/edit`
    : '';

  const handleCopyLink = async () => {
    if (!sheetUrl) return;
    try {
      await navigator.clipboard.writeText(sheetUrl);
      onCopyUrlNotify();
    } catch {
      // clipboard blocked
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Koneksi Google Sheets
        </h2>
        <p className="text-sm text-slate-600">
          Atur spreadsheet tujuan pencatatan lapangan dan sumber data dashboard analitik Anda.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {connection && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-emerald-700">Spreadsheet Terhubung</p>
                <h3 className="text-base font-semibold text-slate-900 truncate mt-0.5">
                  {connection.spreadsheetTitle}
                </h3>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1">
                  <span>Tab: {connection.sheetName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums font-mono">{recordCount} baris data</span>
                  {lastSyncedAt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Sinkron {lastSyncedAt}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isSyncing}
                className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                Muat Ulang
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin Tautan
              </button>
              <button
                type="button"
                onClick={onDisconnect}
                className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Unlink className="w-3.5 h-3.5" />
                Lepas
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-mono truncate max-w-full">ID: {connection.spreadsheetId}</span>
            <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
              <ExternalLink className="w-3.5 h-3.5" />
              Gunakan tautan di atas untuk membuka langsung di Google Sheets
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Buat Spreadsheet Baru Otomatis
              </h3>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                Membuat file Google Sheets baru di akun Anda lengkap dengan {SHEET_HEADERS.length}{' '}
                kolom sesuai format Surat Teguran ODOL Dishub Kukar.
              </p>
            </div>

            <div className="space-y-1.5 pt-1">
              <label htmlFor="new-sheet-title" className="block text-xs font-semibold text-slate-700">
                Nama File Spreadsheet
              </label>
              <input
                id="new-sheet-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Rekap ODOL Kukar 2026"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {isCreating ? 'Membuat Spreadsheet...' : 'Buat & Hubungkan Sekarang'}
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Hubungkan Spreadsheet yang Ada
              </h3>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                Tempel tautan lengkap atau ID Google Sheets milik dinas. Pastikan akun Anda punya
                akses edit.
              </p>
            </div>

            <form onSubmit={handleLookup} className="space-y-2.5 pt-1">
              <label htmlFor="existing-sheet-url" className="block text-xs font-semibold text-slate-700">
                Tautan atau ID Google Sheets
              </label>
              <input
                id="existing-sheet-url"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="w-full min-h-[44px] px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
              />
              <button
                type="submit"
                disabled={isLookingUp || !urlInput.trim()}
                className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-50"
              >
                {isLookingUp ? 'Memeriksa Spreadsheet...' : 'Cek Daftar Tab'}
              </button>
            </form>

            {lookupResult && (
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div>
                  <p className="text-xs text-slate-500">Ditemukan</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {lookupResult.title}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sheet-tab-select" className="block text-xs font-semibold text-slate-700">
                    Pilih Tab / Sheet
                  </label>
                  <select
                    id="sheet-tab-select"
                    value={selectedSheetName}
                    onChange={(e) => setSelectedSheetName(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
                  >
                    {lookupResult.sheets.map((s) => (
                      <option key={s.sheetId} value={s.title}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleConnectTab}
                  disabled={isConnecting}
                  className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-60"
                >
                  {isConnecting ? 'Menghubungkan...' : `Gunakan Tab "${selectedSheetName}"`}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Akun Google Aktif</p>
          <p className="text-sm font-semibold text-slate-900 truncate">
            {userName || userEmail}
          </p>
          {userName && <p className="text-xs text-slate-500 truncate">{userEmail}</p>}
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" />
          Keluar Akun
        </button>
      </div>
    </div>
  );
}
