import { jsPDF } from 'jspdf';
import {
  formatIndonesianDate,
  formatIndonesianDateNoDay,
  type ViolationRecord,
} from '../types/odol';

const LOGO_URL = '/assets/aistudio/Lambang_Kab._Kutai_Kertanegara_ea5a7e37.png';
const SIGNATURE_URL = '/assets/aistudio/Gemini_Generated_Image_ee01cd4c55b15156_85c23542.jpeg';

interface LoadedImage {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

function loadImageAsDataUrl(
  src: string,
  options?: { flattenWhite?: boolean; brightenSignature?: boolean }
): Promise<LoadedImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        if (options?.flattenWhite || options?.brightenSignature) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);

        // Clean light-gray photo background on signature image so it blends smoothly on PDF paper
        if (options?.brightenSignature) {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i];
            const g = d[i + 1];
            const b = d[i + 2];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            // Push bright neutral paper background to pure white while keeping blue stamp/ink & black text sharp
            if (lum > 185 && sat < 28) {
              d[i] = 255;
              d[i + 1] = 255;
              d[i + 2] = 255;
            }
          }
          ctx.putImageData(imgData, 0, 0);
        }

        const isPng = src.toLowerCase().endsWith('.png') && !options?.brightenSignature;
        resolve({
          dataUrl: canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.92),
          format: isPng ? 'PNG' : 'JPEG',
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCheckbox(doc: jsPDF, x: number, y: number, checked: boolean) {
  const size = 3.2;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.rect(x, y - 2.6, size, size);
  if (checked) {
    doc.setLineWidth(0.45);
    doc.line(x + 0.55, y - 1.0, x + 1.25, y - 0.15);
    doc.line(x + 1.25, y - 0.15, x + 2.7, y - 2.1);
  }
}

export async function downloadSuratTeguranPdf(
  record: ViolationRecord,
  nomorSurat: string,
  repeatCount = 1
): Promise<string> {
  const pageW = 215; // Indonesian F4 / Folio width (mm)
  const pageH = 330; // Indonesian F4 / Folio height (mm)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pageW, pageH],
  });

  const [logoImg, sigImg, photoImg] = await Promise.all([
    loadImageAsDataUrl(LOGO_URL),
    loadImageAsDataUrl(SIGNATURE_URL, { flattenWhite: true, brightenSignature: true }),
    record.fotoBukti ? loadImageAsDataUrl(record.fotoBukti, { flattenWhite: true }) : Promise.resolve(null),
  ]);

  const marginL = 16;
  const marginR = 16;
  const contentW = pageW - marginL - marginR; // 183mm
  const centerX = pageW / 2;
  const maxY = pageH - 12; // 318mm safe bottom margin

  let y = 10;

  // --- KOP SURAT ---
  if (logoImg) {
    const targetH = 19.5;
    const ratio = logoImg.width / Math.max(1, logoImg.height);
    const targetW = targetH * ratio;
    doc.addImage(logoImg.dataUrl, logoImg.format, marginL, y, targetW, targetH);
  }

  const textCenterX = logoImg ? centerX + 8 : centerX;
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('PEMERINTAH KABUPATEN KUTAI KARTANEGARA', textCenterX, y + 4.2, { align: 'center' });
  doc.setFontSize(17);
  doc.text('DINAS PERHUBUNGAN', textCenterX, y + 10.2, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text('Jalan Pesut RT VII Kelurahan Timbau Kecamatan Tenggarong', textCenterX, y + 14.2, {
    align: 'center',
  });
  doc.text('Telp. (0541) 6667077  Fax (0541) 6667052  Email dishub@kukarkab.go.id', textCenterX, y + 17.5, {
    align: 'center',
  });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('T E N G G A R O N G   7 5 5 1 1', textCenterX, y + 21.1, { align: 'center' });

  y += 23.0;
  doc.setLineWidth(0.85);
  doc.line(marginL, y, pageW - marginR, y);
  doc.setLineWidth(0.28);
  doc.line(marginL, y + 1.0, pageW - marginR, y + 1.0);

  // --- JUDUL ---
  y += 6.0;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  const titleText = 'SURAT TEGURAN PELANGGARAN';
  doc.text(titleText, centerX, y, { align: 'center' });
  const titleW = doc.getTextWidth(titleText);
  doc.setLineWidth(0.32);
  doc.line(centerX - titleW / 2, y + 0.7, centerX + titleW / 2, y + 0.7);

  y += 4.3;
  doc.setFontSize(9.8);
  doc.text('OVER DIMENSION DAN/ATAU OVER LOADING (ODOL)', centerX, y, { align: 'center' });

  y += 4.0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.0);
  const effectiveNomor = nomorSurat.trim() || record.id;
  doc.text(`Nomor: ${effectiveNomor}`, centerX, y, { align: 'center' });

  if (repeatCount > 1) {
    y += 3.9;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.4);
    doc.setTextColor(180, 0, 0);
    doc.text(`(CATATAN PENGAWASAN: PELANGGARAN KE-${repeatCount})`, centerX, y, {
      align: 'center',
    });
    doc.setTextColor(0, 0, 0);
  }

  // Only create a new page naturally when content genuinely exceeds F4 height (no forced break)
  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > maxY) {
      doc.addPage([pageW, pageH], 'portrait');
      y = 14;
    }
  };

  const halfGap = 6;
  const colW = (contentW - halfGap) / 2; // 88.5mm each
  const rightColX = marginL + colW + halfGap;

  const drawKeyValAt = (
    x: number,
    rowY: number,
    labelW: number,
    totalW: number,
    label: string,
    val: string
  ): number => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.7);
    doc.text(`• ${label}`, x, rowY);
    doc.text(':', x + labelW, rowY);
    const wrapped = doc.splitTextToSize(val || '-', totalW - labelW - 2.5);
    doc.text(wrapped, x + labelW + 2.5, rowY);
    return Math.max(4.1, wrapped.length * 3.8);
  };

  // --- A. IDENTITAS KENDARAAN (2-column compact official grid) ---
  y += 6.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('A. IDENTITAS KENDARAAN', marginL, y);
  y += 4.5;

  const identityRows: Array<[[string, string], [string, string] | null]> = [
    [
      ['Nomor Polisi', `${record.nomorPolisi} (${record.provinsiPlat})`],
      ['Perusahaan/Pemilik', record.perusahaan || '-'],
    ],
    [
      ['Wilayah Plat', record.wilayahPlat || '-'],
      ['Nama Pengemudi', record.namaPengemudi || '-'],
    ],
    [
      ['Jenis Kendaraan', record.jenisKendaraan || '-'],
      ['Asal', record.asal || '-'],
    ],
    [
      ['Muatan', record.muatan || '-'],
      ['Tujuan', record.tujuan || '-'],
    ],
  ];

  identityRows.forEach(([left, right]) => {
    ensureSpace(6);
    const hL = drawKeyValAt(marginL + 2, y, 27, colW - 2, left[0], left[1]);
    const hR = right
      ? drawKeyValAt(rightColX, y, 30, colW, right[0], right[1])
      : 4.1;
    y += Math.max(hL, hR);
  });

  // --- B. WAKTU & LOKASI TEMUAN ---
  y += 2.8;
  ensureSpace(13);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('B. WAKTU & LOKASI TEMUAN', marginL, y);
  y += 4.5;

  const hB1L = drawKeyValAt(
    marginL + 2,
    y,
    27,
    colW - 2,
    'Hari/Tanggal',
    formatIndonesianDate(record.tanggal)
  );
  const hB1R = drawKeyValAt(
    rightColX,
    y,
    30,
    colW,
    'Waktu',
    record.waktu ? `${record.waktu} WITA` : '-'
  );
  y += Math.max(hB1L, hB1R);
  y += drawKeyValAt(marginL + 2, y, 27, contentW - 2, 'Lokasi', record.lokasiTemuan || '-');

  // --- C. HASIL PEMERIKSAAN (C.1 & C.2 side-by-side, C.3 in 2-col grid) ---
  y += 2.8;
  ensureSpace(36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('C. HASIL PEMERIKSAAN', marginL, y);
  y += 3.9;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.text('Tanda centang pada kotak yang sesuai:', marginL + 1, y);
  y += 4.2;

  const drawCheckGroupAt = (
    x: number,
    startY: number,
    width: number,
    heading: string,
    items: Array<{ checked: boolean; text: string }>
  ): number => {
    let curY = startY;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.text(heading, x, curY);
    curY += 4.1;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    items.forEach((it) => {
      const wrapped = doc.splitTextToSize(it.text, width - 6.5);
      drawCheckbox(doc, x + 0.5, curY, it.checked);
      doc.text(wrapped, x + 5.6, curY);
      curY += Math.max(4.1, wrapped.length * 3.7);
    });
    return curY;
  };

  const cRow1Top = y;
  const endOD = drawCheckGroupAt(
    marginL + 2,
    cRow1Top,
    colW - 2,
    '1. DIMENSI KENDARAAN (OVER DIMENSION)',
    [
      { checked: record.odPanjang, text: 'Perubahan panjang kendaraan tidak sesuai ketentuan' },
      { checked: record.odLebar, text: 'Perubahan lebar kendaraan melebihi ±2,5 meter' },
      { checked: record.odTinggi, text: 'Perubahan tinggi kendaraan melebihi ±4,2 meter' },
    ]
  );
  const endOL = drawCheckGroupAt(
    rightColX,
    cRow1Top,
    colW,
    '2. MUATAN (OVER LOADING)',
    [
      { checked: record.olMelebihiBak, text: 'Muatan melebihi bak kendaraan' },
      { checked: record.olMelebihiJbi, text: 'Muatan melebihi JBI (STNK)' },
      {
        checked: record.olSumbuTurun,
        text: 'Sumbu kendaraan terlihat turun (indikasi beban berlebih)',
      },
    ]
  );
  y = Math.max(endOD, endOL) + 1.5;

  // 3. PELANGGARAN LAINNYA (2-col for first 4 items, full width for Lainnya)
  ensureSpace(19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.6);
  doc.text('3. PELANGGARAN LAINNYA', marginL + 2, y);
  y += 4.1;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);

  const otherRow1: [
    { checked: boolean; text: string },
    { checked: boolean; text: string }
  ] = [
    { checked: record.pelanggaranIkatTutup, text: 'Muatan tidak ditutup/diikat dengan baik' },
    {
      checked: record.pelanggaranJamOps,
      text: 'Jam Operasional (06.00 – 09.00 & 16.00 – 20.00)',
    },
  ];
  const otherRow2: [
    { checked: boolean; text: string },
    { checked: boolean; text: string }
  ] = [
    { checked: record.pelanggaranKirMati, text: 'Uji KIR mati' },
    {
      checked: record.pelanggaranLaikJalan,
      text: 'Persyaratan teknis & laik jalan (lampu mati, kaca retak, spion rusak dll)',
    },
  ];

  [otherRow1, otherRow2].forEach(([lItem, rItem]) => {
    const wL = doc.splitTextToSize(lItem.text, colW - 8);
    const wR = doc.splitTextToSize(rItem.text, colW - 6.5);
    drawCheckbox(doc, marginL + 2.5, y, lItem.checked);
    doc.text(wL, marginL + 7.6, y);
    drawCheckbox(doc, rightColX + 0.5, y, rItem.checked);
    doc.text(wR, rightColX + 5.6, y);
    y += Math.max(4.1, Math.max(wL.length, wR.length) * 3.7);
  });

  const lainnyaText = `Lainnya: ${record.pelanggaranLainnya || '............................................................'}`;
  const lainnyaWrapped = doc.splitTextToSize(lainnyaText, contentW - 10);
  drawCheckbox(doc, marginL + 2.5, y, Boolean(record.pelanggaranLainnya));
  doc.text(lainnyaWrapped, marginL + 7.6, y);
  y += Math.max(4.1, lainnyaWrapped.length * 3.7);

  // --- D. DASAR HUKUM ---
  y += 2.2;
  ensureSpace(12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('D. DASAR HUKUM', marginL, y);
  y += 4.0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  const d1 = doc.splitTextToSize('1. Undang-Undang Nomor 22 Tahun 2009 tentang LLAJ', colW - 2.5);
  const d2 = doc.splitTextToSize(
    '2. Peraturan Pemerintah Nomor 55 Tahun 2012 tentang Kendaraan',
    colW - 1
  );
  doc.text(d1, marginL + 2.5, y);
  doc.text(d2, rightColX, y);
  y += Math.max(d1.length, d2.length) * 3.6 + 2.6;

  // --- E. PERINTAH / KEWAJIBAN (left) & F. PERINGATAN (right) ---
  ensureSpace(22);
  const efTopY = y;

  let yE = efTopY;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('E. PERINTAH / KEWAJIBAN', marginL, yE);
  yE += 4.0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  doc.text('Dengan ini pengemudi/pemilik kendaraan:', marginL + 1, yE);
  yE += 3.8;
  [
    '1. WAJIB menyesuaikan dimensi kendaraan sesuai ketentuan',
    '2. WAJIB menurunkan/menyesuaikan muatan sesuai JBI',
    '3. DILARANG mengulangi pelanggaran yang sama',
    '4. Melakukan perbaikan dalam waktu maksimal: 30 hari',
  ].forEach((line) => {
    const w = doc.splitTextToSize(line, colW - 3);
    doc.text(w, marginL + 2.5, yE);
    yE += w.length * 3.6;
  });

  let yF = efTopY;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('F. PERINGATAN', rightColX, yF);
  yF += 4.0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  doc.text('Apabila teguran ini tidak dipatuhi, maka:', rightColX, yF);
  yF += 3.8;
  [
    '• Kendaraan akan masuk daftar pengawasan khusus',
    '• Akan dilakukan penindakan bersama Kepolisian (tilang)',
    '• Setelah surat teguran ini diberikan akan diberlakukan penegakan hukum tanpa toleransi.',
  ].forEach((line) => {
    const w = doc.splitTextToSize(line, colW - 2);
    doc.text(w, rightColX + 1.5, yF);
    yF += w.length * 3.6;
  });

  y = Math.max(yE, yF) + 2.4;

  // --- G. CATATAN PETUGAS ---
  ensureSpace(11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('G. CATATAN PETUGAS', marginL, y);
  y += 4.0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const catatanLines = doc.splitTextToSize(record.catatanPetugas || '-', contentW - 2);
  doc.text(catatanLines, marginL + 1, y);
  y += Math.max(4.0, catatanLines.length * 3.6 + 0.8);
  doc.setLineDashPattern([1, 1], 0);
  doc.setLineWidth(0.25);
  doc.line(marginL, y, pageW - marginR, y);
  doc.setLineDashPattern([], 0);

  // --- H. PERNYATAAN PENGEMUDI (flows immediately, no forced page break) ---
  y += 4.2;
  ensureSpace(24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('H. PERNYATAAN PENGEMUDI', marginL, y);
  y += 4.0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Saya yang bertanda tangan di bawah ini menyatakan bahwa:', marginL + 1, y);
  y += 3.8;

  const pernyataan = [
    '1. Saya telah menerima dan memahami isi surat teguran ini.',
    '2. Saya bersedia menyampaikan teguran ini kepada pimpinan/perusahaan pemilik kendaraan.',
    '3. Saya berkomitmen untuk tidak mengulangi pelanggaran Over Dimension dan/atau Over Loading (ODOL), Pelanggaran Jam Operasional dan pelanggaran lainnya.',
    '4. Apabila di kemudian hari masih ditemukan pelanggaran yang sama, saya bersedia dikenakan tindakan sesuai ketentuan peraturan perundang-undangan yang berlaku.',
  ];
  pernyataan.forEach((p) => {
    const wrapped = doc.splitTextToSize(p, contentW - 4);
    ensureSpace(wrapped.length * 3.6 + 1);
    doc.text(wrapped, marginL + 2.5, y);
    y += wrapped.length * 3.6 + 0.5;
  });

  // --- I. BUKTI ---
  y += 3.5;
  const sigW = 62; // Matches ~8.5–8.7pt Helvetica "Kabupaten Kutai Kartanegara" width (~60% of image)
  const sigRatio = sigImg ? sigImg.height / Math.max(1, sigImg.width) : 0.78;
  const sigH = sigW * sigRatio;
  const bottomBlockH = Math.max(sigH + 2, photoImg ? 48 : sigH + 2);
  ensureSpace(22 + bottomBlockH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('I. BUKTI', marginL, y);
  y += 4.6;

  // Driver & Officer signature row
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.7);
  doc.text('Pengemudi,', marginL + 2, y);
  doc.text('Petugas Dinas Perhubungan,', rightColX, y);
  y += 12.5;
  doc.text(`Nama   : ${record.namaPengemudi || '................................'}`, marginL + 2, y);
  doc.text(`Nama   : ${record.namaPetugas || '................................'}`, rightColX, y);
  y += 4.0;
  doc.text(`No. HP : ${record.noHpPengemudi || '................................'}`, marginL + 2, y);

  // Bottom row: Vehicle photo (left) + Kepala Dinas signature (right) side-by-side
  y += 6.0;
  const footerStartY = y;

  if (photoImg) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('Dokumentasi Foto Kendaraan:', marginL + 2, footerStartY);
    const imgTopY = footerStartY + 2.2;
    const maxW = 90;
    const maxH = 44;
    const ratio = photoImg.width / Math.max(1, photoImg.height);
    let imgW = maxW;
    let imgH = maxW / ratio;
    if (imgH > maxH) {
      imgH = maxH;
      imgW = maxH * ratio;
    }
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.28);
    doc.rect(marginL + 2, imgTopY, imgW + 1.6, imgH + 1.6);
    doc.addImage(photoImg.dataUrl, photoImg.format, marginL + 2.8, imgTopY + 0.8, imgW, imgH);
  }

  // Official Head of Department Signature Block (right aligned, image drawn before date text)
  const sigX = pageW - marginR - sigW;
  const sigTextCenterX = sigX + sigW * 0.53;

  if (sigImg) {
    doc.addImage(sigImg.dataUrl, sigImg.format, sigX, footerStartY + 1.0, sigW, sigH);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.text(`Tenggarong, ${formatIndonesianDateNoDay(record.tanggal)}`, sigTextCenterX, footerStartY, {
    align: 'center',
  });

  if (!sigImg) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.text('Kepala Dinas Perhubungan', sigTextCenterX, footerStartY + 5.5, { align: 'center' });
    doc.text('Kabupaten Kutai Kartanegara', sigTextCenterX, footerStartY + 9.5, { align: 'center' });
    doc.text('Ahmad Junaidi, S.Pd., M.M', sigTextCenterX, footerStartY + 28, { align: 'center' });
  }

  const safePlate = (record.nomorPolisi || 'ODOL').replace(/[^A-Z0-9]/gi, '-');
  const safeDate = (record.tanggal || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
  const filename = `Surat-Teguran-${safePlate}-${safeDate}.pdf`;

  doc.save(filename);
  return filename;
}
