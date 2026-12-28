import { useMemo, useState } from 'react';
import { X, Download, Printer, MessageCircle, Copy, Check, Loader2 } from 'lucide-react';
import {
  formatIndonesianDate,
  formatIndonesianDateNoDay,
  normalizeIndonesianPhone,
  type ViolationRecord,
} from '../types/odol';
import { downloadSuratTeguranPdf } from '../lib/suratPdf';

const NOMOR_SURAT_STORAGE_KEY = 'kukar_odol_nomor_surat_v1';

export function getSavedNomorSurat(): string {
  try {
    return window.localStorage.getItem(NOMOR_SURAT_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveNomorSurat(value: string) {
  try {
    window.localStorage.setItem(NOMOR_SURAT_STORAGE_KEY, value);
  } catch {
    // ignore storage errors
  }
}

interface SuratTeguranModalProps {
  record: ViolationRecord | null;
  repeatCount?: number;
  onClose: () => void;
}

export function buildWhatsAppMessage(
  record: ViolationRecord,
  nomorSurat?: string,
  repeatCount = 1
): string {
  const effectiveNomor = (nomorSurat ?? getSavedNomorSurat()).trim();
  const findings: string[] = [];
  if (record.odPanjang) findings.push('- Perubahan panjang kendaraan tidak sesuai ketentuan (OD)');
  if (record.odLebar) findings.push('- Perubahan lebar kendaraan melebihi ±2,5 meter (OD)');
  if (record.odTinggi) findings.push('- Perubahan tinggi kendaraan melebihi ±4,2 meter (OD)');
  if (record.olMelebihiBak) findings.push('- Muatan melebihi bak kendaraan (OL)');
  if (record.olMelebihiJbi) findings.push('- Muatan melebihi JBI (STNK) (OL)');
  if (record.olSumbuTurun)
    findings.push('- Sumbu kendaraan terlihat turun / indikasi beban berlebih (OL)');
  if (record.pelanggaranIkatTutup)
    findings.push('- Muatan tidak ditutup/diikat dengan baik');
  if (record.pelanggaranJamOps)
    findings.push('- Melanggar Jam Operasional (06.00–09.00 & 16.00–20.00)');
  if (record.pelanggaranKirMati)
    findings.push('- Uji KIR mati');
  if (record.pelanggaranLaikJalan)
    findings.push('- Persyaratan teknis dan laik jalan (lampu mati, kaca depan retak, spion rusak dll)');
  if (record.pelanggaranLainnya)
    findings.push(`- Lainnya: ${record.pelanggaranLainnya}`);

  const lines = [
    '*SURAT TEGURAN PELANGGARAN ODOL*',
    'Dinas Perhubungan Kabupaten Kutai Kartanegara',
    effectiveNomor ? `Nomor: ${effectiveNomor}` : `ID Pencatatan: ${record.id}`,
    '',
    '*A. Identitas Kendaraan*',
    `• Nomor Polisi: ${record.nomorPolisi}`,
    `• Asal Plat: ${record.provinsiPlat} (${record.wilayahPlat})`,
    `• Jenis Kendaraan: ${record.jenisKendaraan || '-'}`,
    `• Perusahaan/Pemilik: ${record.perusahaan || '-'}`,
    `• Muatan: ${record.muatan || '-'}`,
    `• Pengemudi: ${record.namaPengemudi || '-'}`,
    `• Asal → Tujuan: ${record.asal || '-'} → ${record.tujuan || '-'}`,
    '',
    '*B. Waktu & Lokasi Temuan*',
    `• Hari/Tanggal: ${formatIndonesianDate(record.tanggal)}`,
    `• Waktu: ${record.waktu || '-'} WITA`,
    `• Lokasi: ${record.lokasiTemuan || '-'}`,
    '',
    '*C. Hasil Pemeriksaan*',
    ...(findings.length > 0 ? findings : ['- Teguran umum angkutan barang']),
  ];

  if (repeatCount > 1) {
    lines.push(
      '',
      `*Catatan Pengawasan:* Kendaraan ini tercatat sebagai pelanggaran ke-${repeatCount} dalam pendataan Dishub Kukar.`
    );
  }

  if (record.catatanPetugas) {
    lines.push('', `*Catatan Petugas:* ${record.catatanPetugas}`);
  }

  lines.push(
    '',
    '*Perintah/Kewajiban (UU No. 22/2009 & PP No. 55/2012):*',
    '1. Wajib menyesuaikan dimensi kendaraan sesuai ketentuan.',
    '2. Wajib menurunkan/menyesuaikan muatan sesuai JBI.',
    '3. Dilarang mengulangi pelanggaran yang sama.',
    '4. Melakukan perbaikan dalam waktu maksimal 30 hari.',
    '',
    `Petugas Dishub: ${record.namaPetugas || '-'}`
  );

  return lines.join('\n');
}

export function SuratTeguranModal({
  record,
  repeatCount = 1,
  onClose,
}: SuratTeguranModalProps) {
  const [nomorSurat, setNomorSurat] = useState<string>(() => getSavedNomorSurat());
  const [copied, setCopied] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  const handleNomorChange = (val: string) => {
    setNomorSurat(val);
    saveNomorSurat(val);
  };

  const waHref = useMemo(() => {
    if (!record) return '#';
    const text = buildWhatsAppMessage(record, nomorSurat, repeatCount);
    const phone = normalizeIndonesianPhone(record.noHpPengemudi);
    return phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  }, [record, nomorSurat, repeatCount]);

  if (!record) return null;

  const waPhoneNormalized = normalizeIndonesianPhone(record.noHpPengemudi);

  const handleCopyText = async () => {
    const text = buildWhatsAppMessage(record, nomorSurat, repeatCount);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    setPdfNotice(null);
    try {
      const filename = await downloadSuratTeguranPdf(record, nomorSurat, repeatCount);
      setPdfNotice(`File "${filename}" berhasil diunduh.`);
      window.setTimeout(() => setPdfNotice(null), 4000);
    } catch (err) {
      setPdfNotice(
        err instanceof Error ? err.message : 'Gagal membuat file PDF. Silakan coba lagi.'
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const CheckBox = ({ checked }: { checked: boolean }) => (
    <span className="inline-flex w-3.5 h-3.5 border border-black items-center justify-center text-[10px] font-bold leading-none shrink-0 mt-0.5">
      {checked ? '✓' : ''}
    </span>
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Surat Teguran ODOL"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-4xl max-h-screen sm:max-h-[92vh] bg-slate-100 sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <h3 className="text-sm font-bold text-slate-900 whitespace-nowrap">
              Surat Teguran ODOL
            </h3>
            <div className="hidden sm:flex items-center gap-2 flex-1 max-w-sm">
              <input
                type="text"
                value={nomorSurat}
                onChange={(e) => handleNomorChange(e.target.value)}
                placeholder="Nomor surat (berlaku untuk semua surat)"
                className="flex-1 min-h-[36px] px-3 py-1 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-700"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyText}
              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Disalin' : 'Salin Teks'}
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {waPhoneNormalized ? 'Kirim WA' : 'Bagikan WA'}
            </a>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={() => void handleDownloadPdf()}
              className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0C244A] rounded-lg hover:bg-[#133366] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-65"
            >
              {isGeneratingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {isGeneratingPdf ? 'Membuat PDF...' : 'Simpan PDF'}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              title="Cetak langsung via dialog browser"
              aria-label="Cetak langsung"
              className="min-h-[38px] p-2 text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <Printer className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau surat"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Nomor Surat Input */}
        <div className="no-print sm:hidden bg-white border-b border-slate-200 px-4 py-2 space-y-1">
          <input
            type="text"
            value={nomorSurat}
            onChange={(e) => handleNomorChange(e.target.value)}
            placeholder="Isi nomor surat (otomatis berlaku ke semua surat)"
            className="w-full min-h-[38px] px-3 py-1 text-xs font-mono border border-slate-300 rounded-lg"
          />
        </div>

        {pdfNotice && (
          <div className="no-print bg-emerald-50 border-b border-emerald-200 px-5 py-2 text-xs font-medium text-emerald-800">
            {pdfNotice}
          </div>
        )}

        {/* Scrollable A4 Document Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <article
            id="surat-teguran-print-root"
            className="bg-white text-black mx-auto max-w-[210mm] border border-slate-300 shadow-sm p-6 sm:p-10 text-[12px] leading-[1.45] font-sans"
          >
            {/* Kop Surat */}
            <div className="border-b-[3px] border-black pb-3 flex items-center gap-3 sm:gap-5">
              <img
                src="/assets/aistudio/Lambang_Kab._Kutai_Kertanegara_ea5a7e37.png"
                alt="Lambang Kabupaten Kutai Kartanegara"
                className="w-16 sm:w-[76px] h-auto object-contain shrink-0"
              />
              <div className="flex-1 text-center pr-0 sm:pr-6">
                <p className="text-[12px] sm:text-[13.5px] font-bold tracking-wide uppercase">
                  Pemerintah Kabupaten Kutai Kartanegara
                </p>
                <p className="text-[18px] sm:text-[21px] font-bold tracking-wide uppercase leading-tight mt-0.5">
                  Dinas Perhubungan
                </p>
                <p className="text-[10px] sm:text-[10.5px] mt-1">
                  Jalan Pesut RT VII Kelurahan Timbau Kecamatan Tenggarong
                </p>
                <p className="text-[10px] sm:text-[10.5px]">
                  Telp. (0541) 6667077 Fax (0541) 6667052 Email dishub@kukarkab.go.id
                </p>
                <p className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.2em] uppercase mt-0.5">
                  Tenggarong 75511
                </p>
              </div>
            </div>
            <div className="border-b border-black mt-[2px]" />

            {/* Judul */}
            <div className="text-center mt-5 mb-4">
              <p className="text-[13px] font-bold underline uppercase">
                Surat Teguran Pelanggaran
              </p>
              <p className="text-[12px] font-bold uppercase mt-0.5">
                Over Dimension dan/atau Over Loading (ODOL)
              </p>
              <p className="text-[11.5px] mt-0.5">
                Nomor: <span className="font-mono">{nomorSurat.trim() || record.id}</span>
              </p>
              {repeatCount > 1 && (
                <p className="text-[11px] font-bold mt-1 uppercase">
                  (Catatan Pengawasan: Pelanggaran Ke-{repeatCount})
                </p>
              )}
            </div>

            {/* A. IDENTITAS KENDARAAN */}
            <div className="mt-3.5">
              <p className="font-bold text-[12px] mb-1">A. IDENTITAS KENDARAAN</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 text-[11.5px] pl-2">
                <table className="w-full">
                  <tbody>
                    {[
                      ['Nomor Polisi', `${record.nomorPolisi} (${record.provinsiPlat})`],
                      ['Wilayah Plat', record.wilayahPlat || '-'],
                      ['Jenis Kendaraan', record.jenisKendaraan || '-'],
                      ['Muatan', record.muatan || '-'],
                    ].map(([k, v]) => (
                      <tr key={k}>
                        <td className="py-0.5 w-32 align-top">• {k}</td>
                        <td className="py-0.5 w-3 align-top">:</td>
                        <td className="py-0.5 align-top font-medium">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <table className="w-full">
                  <tbody>
                    {[
                      ['Perusahaan/Pemilik', record.perusahaan || '-'],
                      ['Nama Pengemudi', record.namaPengemudi || '-'],
                      ['Asal', record.asal || '-'],
                      ['Tujuan', record.tujuan || '-'],
                    ].map(([k, v]) => (
                      <tr key={k}>
                        <td className="py-0.5 w-36 align-top">• {k}</td>
                        <td className="py-0.5 w-3 align-top">:</td>
                        <td className="py-0.5 align-top font-medium">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* B. WAKTU & LOKASI */}
            <div className="mt-3">
              <p className="font-bold text-[12px] mb-1">B. WAKTU &amp; LOKASI TEMUAN</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 text-[11.5px] pl-2">
                <table className="w-full">
                  <tbody>
                    <tr>
                      <td className="py-0.5 w-32 align-top">• Hari/Tanggal</td>
                      <td className="py-0.5 w-3 align-top">:</td>
                      <td className="py-0.5 align-top font-medium">
                        {formatIndonesianDate(record.tanggal)}
                      </td>
                    </tr>
                  </tbody>
                </table>
                <table className="w-full">
                  <tbody>
                    <tr>
                      <td className="py-0.5 w-36 align-top">• Waktu</td>
                      <td className="py-0.5 w-3 align-top">:</td>
                      <td className="py-0.5 align-top font-medium">
                        {record.waktu ? `${record.waktu} WITA` : '-'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <table className="w-full text-[11.5px] pl-2">
                <tbody>
                  <tr>
                    <td className="py-0.5 pl-2 w-[136px] align-top">• Lokasi</td>
                    <td className="py-0.5 w-3 align-top">:</td>
                    <td className="py-0.5 align-top font-medium">{record.lokasiTemuan || '-'}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* C. HASIL PEMERIKSAAN */}
            <div className="mt-3">
              <p className="font-bold text-[12px]">C. HASIL PEMERIKSAAN</p>
              <p className="text-[11px] mb-1">Beri tanda (✓) pada yang sesuai:</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pl-2 text-[11.5px]">
                <div>
                  <p className="font-semibold">1. DIMENSI KENDARAAN (OVER DIMENSION)</p>
                  <div className="space-y-1 my-1">
                    <div className="flex items-start gap-2">
                      <CheckBox checked={record.odPanjang} />
                      <span>Perubahan panjang kendaraan tidak sesuai ketentuan</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckBox checked={record.odLebar} />
                      <span>Perubahan lebar kendaraan melebihi ±2,5 meter</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckBox checked={record.odTinggi} />
                      <span>Perubahan tinggi kendaraan melebihi ±4,2 meter</span>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="font-semibold">2. MUATAN (OVER LOADING)</p>
                  <div className="space-y-1 my-1">
                    <div className="flex items-start gap-2">
                      <CheckBox checked={record.olMelebihiBak} />
                      <span>Muatan melebihi bak kendaraan</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckBox checked={record.olMelebihiJbi} />
                      <span>Muatan melebihi JBI (STNK)</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckBox checked={record.olSumbuTurun} />
                      <span>Sumbu kendaraan terlihat turun (indikasi beban berlebih)</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pl-2 mt-1.5 text-[11.5px]">
                <p className="font-semibold">3. PELANGGARAN LAINNYA</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 my-1">
                  <div className="flex items-start gap-2">
                    <CheckBox checked={record.pelanggaranIkatTutup} />
                    <span>Muatan tidak ditutup/diikat dengan baik</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckBox checked={record.pelanggaranJamOps} />
                    <span>Jam Operasional (06.00 – 09.00 &amp; 16.00 – 20.00)</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckBox checked={record.pelanggaranKirMati} />
                    <span>Uji KIR mati</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckBox checked={record.pelanggaranLaikJalan} />
                    <span>
                      Persyaratan teknis &amp; laik jalan (lampu mati, kaca retak, spion rusak dll)
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2 mt-1">
                  <CheckBox checked={Boolean(record.pelanggaranLainnya)} />
                  <span>
                    Lainnya: {record.pelanggaranLainnya || '..............................'}
                  </span>
                </div>
              </div>
            </div>

            {/* D. DASAR HUKUM */}
            <div className="mt-3 text-[11.5px]">
              <p className="font-bold text-[12px]">D. DASAR HUKUM</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 mt-0.5 pl-2">
                <p>1. Undang-Undang Nomor 22 Tahun 2009 tentang LLAJ</p>
                <p>2. Peraturan Pemerintah Nomor 55 Tahun 2012 tentang Kendaraan</p>
              </div>
            </div>

            {/* E. PERINTAH / KEWAJIBAN & F. PERINGATAN */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-[11.5px]">
              <div>
                <p className="font-bold text-[12px]">E. PERINTAH / KEWAJIBAN</p>
                <p className="mt-0.5">Dengan ini pengemudi/pemilik kendaraan:</p>
                <ol className="list-decimal pl-5 mt-0.5 space-y-0.5">
                  <li>WAJIB menyesuaikan dimensi kendaraan sesuai ketentuan</li>
                  <li>WAJIB menurunkan/menyesuaikan muatan sesuai JBI</li>
                  <li>DILARANG mengulangi pelanggaran yang sama</li>
                  <li>Melakukan perbaikan dalam waktu maksimal: 30 hari</li>
                </ol>
              </div>

              <div>
                <p className="font-bold text-[12px]">F. PERINGATAN</p>
                <p className="mt-0.5">Apabila teguran ini tidak dipatuhi, maka:</p>
                <ul className="list-disc pl-5 mt-0.5 space-y-0.5">
                  <li>Kendaraan akan masuk daftar pengawasan khusus</li>
                  <li>Akan dilakukan penindakan bersama Kepolisian (tilang)</li>
                  <li>
                    Setelah surat teguran ini diberikan akan diberlakukan penegakan hukum tanpa
                    toleransi.
                  </li>
                </ul>
              </div>
            </div>

            {/* G. CATATAN PETUGAS */}
            <div className="mt-3.5 text-[11.5px]">
              <p className="font-bold text-[12px]">G. CATATAN PETUGAS</p>
              <div className="border-b border-dotted border-black min-h-[24px] mt-1 pb-1">
                {record.catatanPetugas || ''}
              </div>
            </div>

            {/* H. PERNYATAAN PENGEMUDI */}
            <div className="mt-4 text-[11.5px]">
              <p className="font-bold text-[12px]">H. PERNYATAAN PENGEMUDI</p>
              <p className="mt-0.5">Saya yang bertanda tangan di bawah ini menyatakan bahwa:</p>
              <ol className="list-decimal pl-7 mt-0.5 space-y-0.5">
                <li>Saya telah menerima dan memahami isi surat teguran ini</li>
                <li>
                  Saya bersedia menyampaikan teguran ini kepada pimpinan/perusahaan pemilik
                  kendaraan.
                </li>
                <li>
                  Saya berkomitmen untuk tidak mengulangi pelanggaran Over Dimension dan/atau Over
                  Loading (ODOL), Pelanggaran Jam Operasional dan pelanggaran lainnya.
                </li>
                <li>
                  Apabila di kemudian hari masih ditemukan pelanggaran yang sama, saya bersedia
                  dikenakan tindakan sesuai ketentuan peraturan perundang-undangan yang berlaku.
                </li>
              </ol>
            </div>

            {/* I. BUKTI + FOTO */}
            <div className="mt-4 text-[11.5px]">
              <p className="font-bold text-[12px] mb-2">I. BUKTI</p>

              <div className="grid grid-cols-2 gap-8 mt-2">
                <div>
                  <p>Pengemudi,</p>
                  <div className="h-14" />
                  <p>Nama : {record.namaPengemudi || '................................'}</p>
                  <p>No. HP : {record.noHpPengemudi || '................................'}</p>
                </div>
                <div>
                  <p>Petugas Dinas Perhubungan,</p>
                  <div className="h-14" />
                  <p>Nama : {record.namaPetugas || '................................'}</p>
                </div>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
                <div className="flex-1">
                  {record.fotoBukti && (
                    <div>
                      <p className="text-[11px] font-semibold mb-1">Dokumentasi Foto Kendaraan:</p>
                      <img
                        src={record.fotoBukti}
                        alt={`Bukti foto ${record.nomorPolisi}`}
                        className="max-h-44 max-w-full border border-slate-400 object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center w-[250px] text-[11.5px] leading-snug shrink-0 self-end sm:self-auto">
                  <p className="relative z-10 text-center pl-[14px]">
                    Tenggarong, {formatIndonesianDateNoDay(record.tanggal)}
                  </p>
                  <img
                    src="/assets/aistudio/Gemini_Generated_Image_ee01cd4c55b15156_85c23542.jpeg"
                    alt="Tanda tangan Kepala Dinas Perhubungan Kabupaten Kutai Kartanegara"
                    className="w-[250px] h-auto object-contain mix-blend-multiply -mt-2"
                  />
                </div>
              </div>
            </div>
          </article>

          <p className="no-print text-center text-xs text-slate-500 mt-4 max-w-xl mx-auto leading-relaxed">
            Nomor surat yang Anda ketik otomatis tersimpan dan berlaku untuk semua surat berikutnya
            hingga diubah kembali. Klik <strong>Simpan PDF</strong> untuk langsung mengunduh file
            PDF ukuran F4 (1 halaman tanpa halaman kosong).
          </p>
        </div>
      </div>
    </div>
  );
}
