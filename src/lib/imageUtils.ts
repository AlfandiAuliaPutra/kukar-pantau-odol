/**
 * Google Sheets membatasi isi satu sel maksimal 50.000 karakter.
 * Utility ini mengompresi foto kendaraan menjadi JPEG data URL
 * dengan ukuran aman (<= 45.000 karakter) agar langsung tersimpan di Sheets.
 */
const MAX_DATA_URL_CHARS = 45000;

export interface CompressedPhoto {
  dataUrl: string;
  width: number;
  height: number;
  approxKb: number;
}

export function compressPhotoForSheets(file: File): Promise<CompressedPhoto> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File yang dipilih harus berupa gambar (JPG/PNG/WEBP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses oleh browser.'));
      img.onload = () => {
        const attempts = [
          { maxDim: 640, quality: 0.65 },
          { maxDim: 560, quality: 0.58 },
          { maxDim: 480, quality: 0.52 },
          { maxDim: 420, quality: 0.45 },
          { maxDim: 360, quality: 0.38 },
          { maxDim: 300, quality: 0.32 },
        ];

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }

        let lastResult: CompressedPhoto | null = null;

        for (const attempt of attempts) {
          const scale = Math.min(1, attempt.maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          canvas.width = w;
          canvas.height = h;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
          const approxKb = Math.round((dataUrl.length * 0.75) / 1024);
          lastResult = { dataUrl, width: w, height: h, approxKb };

          if (dataUrl.length <= MAX_DATA_URL_CHARS) {
            resolve(lastResult);
            return;
          }
        }

        if (lastResult && lastResult.dataUrl.length <= 49500) {
          resolve(lastResult);
        } else {
          reject(new Error('Ukuran foto terlalu padat untuk satu sel Google Sheets. Coba foto lain.'));
        }
      };

      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
