import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  PlusCircle,
  Table2,
  FileSpreadsheet,
  LogOut,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileText,
  MessageCircle,
  X,
} from 'lucide-react';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/firebaseAuth';
import {
  appendOdolRecord,
  createOdolSpreadsheet,
  deleteOdolRecord,
  initializeHeadersIfEmpty,
  loadOdolRecords,
  updateOdolRecord,
} from './lib/sheetsService';
import {
  normalizeIndonesianPhone,
  type AppTab,
  type DashboardFilters,
  type SheetConnection,
  type ViolationFormInput,
  type ViolationRecord,
} from './types/odol';
import { AuthGate } from './components/AuthGate';
import { BrandMark } from './components/BrandMark';
import { SheetSetupPanel } from './components/SheetSetupPanel';
import { DashboardView } from './components/DashboardView';
import { InputFormView } from './components/InputFormView';
import { RecordsTableView } from './components/RecordsTableView';
import {
  SuratTeguranModal,
  buildWhatsAppMessage,
} from './components/SuratTeguranModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast, type ToastMessage } from './components/Toast';

// Only non-sensitive spreadsheet metadata & officer name are saved locally.
// OAuth access tokens are NEVER persisted to storage.
const STORAGE_SHEET_KEY = 'kukar_odol_sheet_connection_v1';
const STORAGE_OFFICER_KEY = 'kukar_odol_officer_name_v1';

function readStoredConnection(): SheetConnection | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_SHEET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SheetConnection;
    if (parsed?.spreadsheetId && parsed?.sheetName) return parsed;
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveStoredConnection(conn: SheetConnection | null) {
  try {
    if (conn) window.localStorage.setItem(STORAGE_SHEET_KEY, JSON.stringify(conn));
    else window.localStorage.removeItem(STORAGE_SHEET_KEY);
  } catch {
    // ignore
  }
}

function formatClock(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [connection, setConnection] = useState<SheetConnection | null>(() =>
    readStoredConnection()
  );
  const [records, setRecords] = useState<ViolationRecord[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [officerName, setOfficerName] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_OFFICER_KEY) ?? '';
    } catch {
      return '';
    }
  });

  const [isSaving, setIsSaving] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ViolationRecord | null>(null);
  const [recordsInitialSearch, setRecordsInitialSearch] = useState('');

  // Surat Teguran preview modal state
  const [suratTarget, setSuratTarget] = useState<{
    record: ViolationRecord;
    repeatCount: number;
  } | null>(null);

  // Post-save quick action prompt for Surat Teguran / WhatsApp
  const [justSaved, setJustSaved] = useState<{
    record: ViolationRecord;
    repeatCount: number;
  } | null>(null);

  // Explicit confirmation modals for destructive/mutating Sheets operations
  const [pendingDelete, setPendingDelete] = useState<ViolationRecord | null>(null);
  const [pendingUpdate, setPendingUpdate] = useState<{
    record: ViolationRecord;
    input: ViolationFormInput;
  } | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  const handleAuthExpired = useCallback(() => {
    clearCachedToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice('Sesi Google Sheets telah berakhir. Silakan masuk kembali.');
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        if (signedInUser.displayName) {
          setOfficerName((prev) => prev || signedInUser.displayName || '');
        }
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const syncRecords = useCallback(
    async (activeToken: string, conn: SheetConnection) => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const result = await loadOdolRecords(
          activeToken,
          conn.spreadsheetId,
          conn.sheetName
        );
        setRecords(result.records);
        setLastSyncedAt(formatClock());
        return result.records;
      } catch (err) {
        if (err instanceof Error && err.name === 'AuthExpiredError') {
          handleAuthExpired();
          return [];
        }
        const msg = err instanceof Error ? err.message : 'Gagal memuat data Google Sheets.';
        setSyncError(msg);
        return [];
      } finally {
        setIsSyncing(false);
      }
    },
    [handleAuthExpired]
  );

  useEffect(() => {
    if (!token || !connection) return;
    void syncRecords(token, connection);
  }, [token, connection, syncRecords]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setToken(result.accessToken);
      setUser(result.user);
      setNeedsAuth(false);
      if (result.user.displayName) {
        setOfficerName((prev) => prev || result.user.displayName || '');
      }
      if (!connection) {
        setActiveTab('sheet');
      }
    } catch (err) {
      console.error('Login error:', err);
      setAuthNotice(
        'Proses masuk dibatalkan atau pop-up diblokir. Izinkan pop-up browser lalu coba lagi.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setRecords([]);
    setLastSyncedAt(null);
    setEditingRecord(null);
    setSuratTarget(null);
    setJustSaved(null);
  };

  const handleCreateNewSheet = async (title: string) => {
    if (!token) return;
    const conn = await createOdolSpreadsheet(token, title);
    saveStoredConnection(conn);
    setConnection(conn);
    setRecords([]);
    setLastSyncedAt(formatClock());
    setActiveTab('input');
    pushToast('success', `Spreadsheet "${conn.spreadsheetTitle}" berhasil dibuat dan terhubung.`);
  };

  const handleConnectExistingSheet = async (
    conn: SheetConnection,
    shouldInitHeaders: boolean
  ) => {
    if (!token) return;
    if (shouldInitHeaders) {
      await initializeHeadersIfEmpty(token, conn.spreadsheetId, conn.sheetName);
    }
    saveStoredConnection(conn);
    setConnection(conn);
    setActiveTab('dashboard');
    pushToast('success', `Terhubung ke "${conn.spreadsheetTitle}" (tab ${conn.sheetName}).`);
  };

  const handleDisconnectSheet = () => {
    saveStoredConnection(null);
    setConnection(null);
    setRecords([]);
    setLastSyncedAt(null);
    setSyncError(null);
    setEditingRecord(null);
    setActiveTab('sheet');
    pushToast('success', 'Koneksi spreadsheet dilepas dari perangkat ini.');
  };

  const handleSaveNewRecord = async (input: ViolationFormInput) => {
    if (!token || !connection) {
      pushToast('error', 'Hubungkan spreadsheet terlebih dahulu sebelum menyimpan.');
      setActiveTab('sheet');
      return;
    }

    setIsSaving(true);
    try {
      const saved = await appendOdolRecord(
        token,
        connection.spreadsheetId,
        connection.sheetName,
        input
      );
      if (input.namaPetugas.trim()) {
        setOfficerName(input.namaPetugas.trim());
        try {
          window.localStorage.setItem(STORAGE_OFFICER_KEY, input.namaPetugas.trim());
        } catch {
          // ignore
        }
      }
      const updated = await syncRecords(token, connection);
      const normKey = saved.nomorPolisi.replace(/[^A-Z0-9]/gi, '').toUpperCase();
      const repeatCount = updated.filter(
        (r) => r.nomorPolisi.replace(/[^A-Z0-9]/gi, '').toUpperCase() === normKey
      ).length;
      setJustSaved({ record: saved, repeatCount: Math.max(1, repeatCount) });
    } catch (err) {
      if (err instanceof Error && err.name === 'AuthExpiredError') {
        handleAuthExpired();
        return;
      }
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan data ke Google Sheets.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmUpdate = async () => {
    if (!token || !connection || !pendingUpdate) return;
    setIsMutating(true);
    try {
      await updateOdolRecord(
        token,
        connection.spreadsheetId,
        connection.sheetName,
        pendingUpdate.record.rowNumber,
        pendingUpdate.record.id,
        pendingUpdate.record.timestamp,
        pendingUpdate.input
      );
      await syncRecords(token, connection);
      pushToast('success', `Baris ${pendingUpdate.input.nomorPolisi} berhasil diperbarui.`);
      setPendingUpdate(null);
      setEditingRecord(null);
      setActiveTab('records');
    } catch (err) {
      if (err instanceof Error && err.name === 'AuthExpiredError') {
        handleAuthExpired();
        return;
      }
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memperbarui data di Google Sheets.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!token || !connection || !pendingDelete) return;
    setIsMutating(true);
    try {
      await deleteOdolRecord(
        token,
        connection.spreadsheetId,
        connection.sheetId,
        pendingDelete.rowNumber
      );
      await syncRecords(token, connection);
      pushToast(
        'success',
        `Data ${pendingDelete.nomorPolisi} (baris ${pendingDelete.rowNumber}) dihapus dari Google Sheets.`
      );
      setPendingDelete(null);
    } catch (err) {
      if (err instanceof Error && err.name === 'AuthExpiredError') {
        handleAuthExpired();
        return;
      }
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menghapus baris di Google Sheets.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleStartEdit = (record: ViolationRecord) => {
    setEditingRecord(record);
    setActiveTab('input');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenRecordsFiltered = (filters: DashboardFilters) => {
    setRecordsInitialSearch(filters.search);
    setActiveTab('records');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#F3F6FA] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#0C244A]" />
        <p className="text-sm font-medium text-slate-600">Memeriksa sesi Google...</p>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <AuthGate
        onSignIn={handleLogin}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  const navItems: Array<{
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: typeof BarChart3;
  }> = [
    { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Dashboard', icon: BarChart3 },
    { id: 'input', label: 'Input Temuan', mobileLabel: 'Input', icon: PlusCircle },
    { id: 'records', label: 'Riwayat Data', mobileLabel: 'Data', icon: Table2 },
    { id: 'sheet', label: 'Google Sheets', mobileLabel: 'Sheet', icon: FileSpreadsheet },
  ];

  const effectiveTab: AppTab = !connection && activeTab !== 'sheet' ? 'sheet' : activeTab;

  return (
    <div className="min-h-screen bg-[#F3F6FA] flex flex-col md:flex-row">
      {/* Desktop Sidebar (248px) */}
      <aside className="hidden md:flex md:flex-col md:w-62 md:shrink-0 bg-[#0C244A] text-white md:sticky md:top-0 md:h-screen">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-white/10">
          <BrandMark className="w-8 h-8 shrink-0" />
          <span className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap">
            Kukar Pantau ODOL
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = effectiveTab === item.id;
            const disabled = !connection && item.id !== 'sheet';
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (item.id !== 'input') setEditingRecord(null);
                  setActiveTab(item.id);
                }}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0C244A] font-semibold shadow-xs'
                    : disabled
                      ? 'text-white/30 cursor-not-allowed'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          {connection && (
            <div className="text-xs space-y-0.5 min-w-0 bg-white/8 rounded-xl p-3">
              <p className="font-semibold text-white truncate">{connection.spreadsheetTitle}</p>
              <p className="text-slate-300 truncate tabular-nums">
                {connection.sheetName} · {records.length} baris
              </p>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-xs text-slate-300 truncate">
              {user?.displayName || user?.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              title="Keluar akun Google"
              aria-label="Keluar akun Google"
              className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top Bar (52px) */}
        <header className="md:hidden sticky top-0 z-30 h-[52px] bg-[#0C244A] text-white px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <BrandMark className="w-7 h-7 shrink-0" />
            <span className="text-sm font-bold tracking-tight truncate whitespace-nowrap">
              Kukar Pantau ODOL
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('sheet')}
            className="text-xs font-medium text-sky-200 whitespace-nowrap shrink-0"
          >
            {connection ? `${records.length} baris` : 'Hubungkan'}
          </button>
        </header>

        {/* Desktop Top Bar */}
        <header className="hidden md:flex h-16 bg-white border-b border-slate-200 px-8 items-center justify-between gap-8">
          <p className="text-sm font-medium text-slate-500 truncate">
            Dishub Kutai Kartanegara{' '}
            <span className="text-slate-300 mx-1.5" aria-hidden="true">
              /
            </span>
            <span className="text-slate-900 font-semibold">
              {navItems.find((n) => n.id === effectiveTab)?.label}
            </span>
          </p>

          {connection && (
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setActiveTab('input');
              }}
              className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#0C244A] rounded-lg hover:bg-[#133366] transition-colors whitespace-nowrap shrink-0"
            >
              Catat Temuan
            </button>
          )}
        </header>

        <main className="flex-1 px-4 sm:px-6 md:px-8 py-5 sm:py-7 pb-24 md:pb-10 max-w-[1440px] w-full mx-auto">
          {syncError && (
            <div
              role="alert"
              className="mb-5 flex items-start justify-between gap-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{syncError}</span>
              </div>
              {token && connection && (
                <button
                  type="button"
                  onClick={() => void syncRecords(token, connection)}
                  className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  Coba lagi
                </button>
              )}
            </div>
          )}

          {effectiveTab === 'sheet' && (
            <SheetSetupPanel
              token={token ?? ''}
              userEmail={user?.email ?? ''}
              userName={user?.displayName ?? ''}
              connection={connection}
              recordCount={records.length}
              lastSyncedAt={lastSyncedAt}
              isSyncing={isSyncing}
              onCreateNew={handleCreateNewSheet}
              onConnectExisting={handleConnectExistingSheet}
              onDisconnect={handleDisconnectSheet}
              onRefresh={() => {
                if (token && connection) void syncRecords(token, connection);
              }}
              onSignOut={handleSignOut}
              onAuthExpired={handleAuthExpired}
              onCopyUrlNotify={() => pushToast('success', 'Tautan Google Sheets disalin.')}
            />
          )}

          {effectiveTab === 'dashboard' && connection && (
            <DashboardView
              records={records}
              isLoading={isSyncing}
              onGoToInput={() => {
                setEditingRecord(null);
                setActiveTab('input');
              }}
              onRefresh={() => {
                if (token && connection) void syncRecords(token, connection);
              }}
              onOpenRecordsFiltered={handleOpenRecordsFiltered}
            />
          )}

          {effectiveTab === 'input' && connection && (
            <InputFormView
              existingRecords={records}
              defaultOfficerName={officerName}
              editingRecord={editingRecord}
              isSaving={isSaving}
              onSubmitNew={handleSaveNewRecord}
              onRequestUpdate={(record, input) => setPendingUpdate({ record, input })}
              onCancelEdit={() => {
                setEditingRecord(null);
                setActiveTab('records');
              }}
            />
          )}

          {effectiveTab === 'records' && connection && (
            <RecordsTableView
              key={recordsInitialSearch}
              records={records}
              initialSearch={recordsInitialSearch}
              isLoading={isSyncing}
              onEdit={handleStartEdit}
              onRequestDelete={(record) => setPendingDelete(record)}
              onOpenSurat={(record, repeatCount) =>
                setSuratTarget({ record, repeatCount })
              }
              onGoToInput={() => {
                setEditingRecord(null);
                setActiveTab('input');
              }}
              onRefresh={() => {
                if (token && connection) void syncRecords(token, connection);
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (64px; combined with 52px top bar = 116px <= 15% cap) */}
      <nav
        aria-label="Navigasi utama"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = effectiveTab === item.id;
            const disabled = !connection && item.id !== 'sheet';
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (item.id !== 'input') setEditingRecord(null);
                  setActiveTab(item.id);
                }}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[#0C244A]'
                    : disabled
                      ? 'text-slate-300'
                      : 'text-slate-500 active:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} />
                <span className={`text-[11px] tracking-tight leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Post-save quick action modal: Surat Teguran PDF & Kirim WhatsApp */}
      {justSaved && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setJustSaved(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Tersimpan ke Google Sheets
                  </h3>
                  <p className="text-sm text-slate-600 mt-0.5 font-mono">
                    {justSaved.record.nomorPolisi}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {justSaved.record.provinsiPlat} · {justSaved.record.wilayahPlat}
                    {justSaved.repeatCount > 1 && (
                      <span className="font-bold text-red-700">
                        {' '}
                        · Pelanggaran ke-{justSaved.repeatCount}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setJustSaved(null)}
                aria-label="Tutup"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = justSaved;
                  setJustSaved(null);
                  setSuratTarget(target);
                }}
                className="w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold text-white bg-[#0C244A] rounded-xl hover:bg-[#133366] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <FileText className="w-4 h-4" />
                Buka Surat Teguran (Cetak PDF)
              </button>

              <a
                href={(() => {
                  const phone = normalizeIndonesianPhone(justSaved.record.noHpPengemudi);
                  const msg = buildWhatsAppMessage(
                    justSaved.record,
                    undefined,
                    justSaved.repeatCount
                  );
                  return phone
                    ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
                    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
                })()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Kirim Ringkasan ke WhatsApp
              </a>

              <button
                type="button"
                onClick={() => setJustSaved(null)}
                className="w-full min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
              >
                Input Kendaraan Berikutnya
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Surat Teguran Print / WA Modal */}
      <SuratTeguranModal
        record={suratTarget?.record ?? null}
        repeatCount={suratTarget?.repeatCount ?? 1}
        onClose={() => setSuratTarget(null)}
      />

      {/* Explicit Confirmation Modal: Update Row */}
      <ConfirmModal
        open={Boolean(pendingUpdate)}
        title="Perbarui data di Google Sheets?"
        description="Perubahan ini akan menimpa isi baris yang sudah tersimpan di spreadsheet Anda."
        details={
          pendingUpdate
            ? [
                { label: 'Baris Sheet', value: `Baris ${pendingUpdate.record.rowNumber}` },
                { label: 'Nomor Polisi', value: pendingUpdate.input.nomorPolisi },
                { label: 'Tanggal', value: pendingUpdate.input.tanggal },
                { label: 'Muatan', value: pendingUpdate.input.muatan },
              ]
            : undefined
        }
        confirmLabel="Ya, Perbarui Baris"
        variant="primary"
        isBusy={isMutating}
        onConfirm={() => void handleConfirmUpdate()}
        onCancel={() => !isMutating && setPendingUpdate(null)}
      />

      {/* Explicit Confirmation Modal: Delete Row */}
      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Hapus baris dari Google Sheets?"
        description="Baris ini akan dihapus secara permanen dari spreadsheet dan tidak dapat dikembalikan."
        details={
          pendingDelete
            ? [
                { label: 'Baris Sheet', value: `Baris ${pendingDelete.rowNumber}` },
                { label: 'Nomor Polisi', value: pendingDelete.nomorPolisi },
                { label: 'Wilayah Plat', value: pendingDelete.provinsiPlat },
                { label: 'Tanggal', value: pendingDelete.tanggal },
              ]
            : undefined
        }
        confirmLabel="Ya, Hapus Permanen"
        variant="danger"
        isBusy={isMutating}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => !isMutating && setPendingDelete(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
