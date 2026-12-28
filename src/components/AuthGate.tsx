import { ShieldCheck, FileSpreadsheet, MapPin, BarChart3, Camera, MessageCircle } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface AuthGateProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function AuthGate({ onSignIn, isSigningIn, notice }: AuthGateProps) {
  return (
    <div className="min-h-screen civic-grid-bg flex flex-col">
      <header className="w-full border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <BrandMark className="w-8 h-8 shrink-0" />
            <span className="text-base font-bold tracking-tight text-slate-900">
              Kukar Pantau ODOL
            </span>
          </div>
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            Dishub Kutai Kartanegara
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 sm:px-8 py-10 lg:py-14">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-blue-700 tracking-wide">
                Sistem Pencatatan Himbauan Angkutan Barang
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.12] text-balance">
                Catat pelanggaran ODOL di jalan, langsung jadi data &amp; analitik.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Dirancang untuk petugas lapangan Dinas Perhubungan Kabupaten Kutai Kartanegara.
                Semua temuan langsung tersimpan rapi di Google Sheets instansi lengkap dengan
                deteksi asal plat nomor, bukti foto, riwayat kendaraan berulang, dan surat teguran.
              </p>
            </div>

            {/* Clean TNKB visual showcase */}
            <div className="inline-flex flex-wrap items-center gap-4 bg-white border border-slate-200 rounded-2xl p-3.5 pr-5 shadow-xs">
              <div className="bg-white border-2 border-slate-900 rounded-lg px-4 py-1.5 shadow-inner">
                <p className="font-mono text-lg font-bold tracking-widest text-slate-900 leading-none">
                  KT 8234 CU
                </p>
                <p className="font-mono text-[9px] text-center text-slate-500 tracking-widest mt-1 leading-none">
                  08 · 29
                </p>
              </div>
              <div className="space-y-0.5 text-left">
                <p className="text-[11px] font-medium text-slate-500">Contoh deteksi otomatis</p>
                <p className="text-sm font-bold text-slate-900">Kalimantan Timur</p>
                <p className="text-xs text-blue-700 font-medium">Kab. Kutai Kartanegara (seri C)</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-200/80">
              <div className="space-y-1.5">
                <MapPin className="w-4 h-4 text-[#0C244A]" />
                <p className="text-sm font-semibold text-slate-900">Plat RI &amp; KT</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Seluruh provinsi dan rincian kab/kota Kaltim.
                </p>
              </div>
              <div className="space-y-1.5">
                <Camera className="w-4 h-4 text-[#0C244A]" />
                <p className="text-sm font-semibold text-slate-900">Bukti Foto</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Ambil foto langsung dari HP lapangan.
                </p>
              </div>
              <div className="space-y-1.5">
                <FileSpreadsheet className="w-4 h-4 text-[#0C244A]" />
                <p className="text-sm font-semibold text-slate-900">Google Sheets</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Data terstruktur di spreadsheet dinas.
                </p>
              </div>
              <div className="space-y-1.5">
                <MessageCircle className="w-4 h-4 text-[#0C244A]" />
                <p className="text-sm font-semibold text-slate-900">Surat &amp; WA</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Pratinjau surat teguran &amp; kirim ringkasan WA.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-lg shadow-slate-900/5 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-5 h-5 text-[#0C244A]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 leading-snug">
                    Masuk dengan Akun Google
                  </h2>
                  <p className="text-xs text-slate-500">Wajib untuk mengakses Google Sheets</p>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                Gunakan akun Google yang memiliki akses edit ke spreadsheet operasional Dishub
                Kukar (akun petugas yang dibagikan atau akun tim lapangan).
              </p>

              {notice && (
                <div
                  role="alert"
                  className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-snug"
                >
                  {notice}
                </div>
              )}

              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="gsi-material-button w-full"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isSigningIn ? 'Menghubungkan...' : 'Sign in with Google'}
                  </span>
                </div>
              </button>

              <div className="flex items-start gap-2.5 pt-2 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  Akses hanya digunakan untuk Google Sheets milik Anda. Token sesi disimpan di
                  memori sementara dan dihapus otomatis saat keluar.
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/90">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-4 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>Dinas Perhubungan Kabupaten Kutai Kartanegara</span>
          <span>Jl. Pesut RT VII Timbau, Tenggarong 75511</span>
        </div>
      </footer>
    </div>
  );
}
