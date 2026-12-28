import type { PlateInfo } from '../types/odol';

/**
 * Daftar resmi kode huruf depan TNKB (plat nomor) seluruh Indonesia
 * beserta nama provinsi dan wilayah registrasi utamanya.
 */
export const PROVINCE_PLATE_CODES: Record<string, { province: string; region: string }> = {
  // Sumatra
  BL: { province: 'Aceh', region: 'Seluruh Aceh' },
  BB: { province: 'Sumatera Utara', region: 'Sumatera Utara Bag. Barat (Tapanuli)' },
  BK: { province: 'Sumatera Utara', region: 'Sumatera Utara Bag. Timur (Medan dsk.)' },
  BA: { province: 'Sumatera Barat', region: 'Seluruh Sumatera Barat' },
  BM: { province: 'Riau', region: 'Seluruh Riau' },
  BP: { province: 'Kepulauan Riau', region: 'Seluruh Kepulauan Riau' },
  BH: { province: 'Jambi', region: 'Seluruh Jambi' },
  BG: { province: 'Sumatera Selatan', region: 'Seluruh Sumatera Selatan' },
  BN: { province: 'Kepulauan Bangka Belitung', region: 'Seluruh Bangka Belitung' },
  BE: { province: 'Lampung', region: 'Seluruh Lampung' },
  BD: { province: 'Bengkulu', region: 'Seluruh Bengkulu' },

  // DKI Jakarta, Banten & Jawa Barat
  A: { province: 'Banten', region: 'Banten (Serang, Cilegon, Pandeglang, Lebak)' },
  B: { province: 'DKI Jakarta', region: 'Jadetabek (DKI Jakarta, Bekasi, Depok, Tangerang)' },
  D: { province: 'Jawa Barat', region: 'Bandung Raya (Kota/Kab. Bandung, Cimahi, KBB)' },
  E: { province: 'Jawa Barat', region: 'Eks-Karesidenan Cirebon (Cirebon, Indramayu, Majalengka, Kuningan)' },
  F: { province: 'Jawa Barat', region: 'Bogor Raya, Sukabumi, Cianjur' },
  T: { province: 'Jawa Barat', region: 'Purwakarta, Karawang, Subang' },
  Z: { province: 'Jawa Barat', region: 'Priangan Timur (Garut, Tasikmalaya, Ciamis, Banjar, Pangandaran)' },

  // Jawa Tengah & DIY
  G: { province: 'Jawa Tengah', region: 'Eks-Karesidenan Pekalongan (Tegal, Brebes, Pekalongan, Batang)' },
  H: { province: 'Jawa Tengah', region: 'Eks-Karesidenan Semarang (Semarang, Salatiga, Kendal, Demak)' },
  K: { province: 'Jawa Tengah', region: 'Eks-Karesidenan Pati (Pati, Kudus, Jepara, Rembang, Blora, Grobogan)' },
  R: { province: 'Jawa Tengah', region: 'Eks-Karesidenan Banyumas (Purwokerto, Cilacap, Purbalingga, Banjarnegara)' },
  AA: { province: 'Jawa Tengah', region: 'Eks-Karesidenan Kedu (Magelang, Purworejo, Kebumen, Temanggung, Wonosobo)' },
  AD: { province: 'Jawa Tengah', region: 'Solo Raya (Surakarta, Sukoharjo, Karanganyar, Boyolali, Sragen, Klaten, Wonogiri)' },
  AB: { province: 'DI Yogyakarta', region: 'Seluruh Daerah Istimewa Yogyakarta' },

  // Jawa Timur
  L: { province: 'Jawa Timur', region: 'Kota Surabaya' },
  W: { province: 'Jawa Timur', region: 'Sidoarjo & Gresik' },
  N: { province: 'Jawa Timur', region: 'Malang Raya, Pasuruan, Probolinggo, Lumajang' },
  P: { province: 'Jawa Timur', region: 'Eks-Karesidenan Besuki (Jember, Banyuwangi, Bondowoso, Situbondo)' },
  S: { province: 'Jawa Timur', region: 'Bojonegoro, Tuban, Lamongan, Mojokerto, Jombang' },
  AE: { province: 'Jawa Timur', region: 'Madiun, Ngawi, Magetan, Ponorogo, Pacitan' },
  AG: { province: 'Jawa Timur', region: 'Kediri, Blitar, Tulungagung, Nganjuk, Trenggalek' },
  M: { province: 'Jawa Timur', region: 'Madura (Bangkalan, Sampang, Pamekasan, Sumenep)' },

  // Bali & Nusa Tenggara
  DK: { province: 'Bali', region: 'Seluruh Bali' },
  DR: { province: 'Nusa Tenggara Barat', region: 'Pulau Lombok (Mataram dsk.)' },
  EA: { province: 'Nusa Tenggara Barat', region: 'Pulau Sumbawa (Bima, Dompu, Sumbawa)' },
  DH: { province: 'Nusa Tenggara Timur', region: 'Pulau Timor (Kupang dsk.)' },
  EB: { province: 'Nusa Tenggara Timur', region: 'Pulau Flores & Kepulauan' },
  ED: { province: 'Nusa Tenggara Timur', region: 'Pulau Sumba' },

  // Kalimantan
  KB: { province: 'Kalimantan Barat', region: 'Seluruh Kalimantan Barat' },
  KH: { province: 'Kalimantan Tengah', region: 'Seluruh Kalimantan Tengah' },
  DA: { province: 'Kalimantan Selatan', region: 'Seluruh Kalimantan Selatan' },
  KT: { province: 'Kalimantan Timur', region: 'Seluruh Kalimantan Timur' },
  KU: { province: 'Kalimantan Utara', region: 'Seluruh Kalimantan Utara' },

  // Sulawesi
  DB: { province: 'Sulawesi Utara', region: 'Sulut Daratan (Manado, Minahasa, Bitung, dsk.)' },
  DL: { province: 'Sulawesi Utara', region: 'Kepulauan Sangihe, Talaud & Sitaro' },
  DM: { province: 'Gorontalo', region: 'Seluruh Gorontalo' },
  DN: { province: 'Sulawesi Tengah', region: 'Seluruh Sulawesi Tengah' },
  DC: { province: 'Sulawesi Barat', region: 'Seluruh Sulawesi Barat' },
  DD: { province: 'Sulawesi Selatan', region: 'Makassar, Gowa, Maros, Takalar, Jeneponto, Bantaeng, Bulukumba, Selayar' },
  DP: { province: 'Sulawesi Selatan', region: 'Parepare, Barru, Pinrang, Sidrap, Enrekang, Tana Toraja, Toraja Utara, Luwu Raya' },
  DW: { province: 'Sulawesi Selatan', region: 'Bone, Soppeng, Wajo, Sinjai' },
  DT: { province: 'Sulawesi Tenggara', region: 'Seluruh Sulawesi Tenggara' },

  // Maluku & Papua
  DE: { province: 'Maluku', region: 'Seluruh Maluku' },
  DG: { province: 'Maluku Utara', region: 'Seluruh Maluku Utara' },
  PA: { province: 'Papua', region: 'Papua / Papua Tengah / Papua Pegunungan / Papua Selatan' },
  PB: { province: 'Papua Barat', region: 'Papua Barat & Papua Barat Daya' },
};

/**
 * Rincian seri huruf belakang untuk plat KT (Provinsi Kalimantan Timur).
 * Berdasarkan pembagian wilayah Samsat Polda Kaltim.
 * Beberapa huruf (H, J, K, L, S) digunakan bersama lintas kabupaten/kota.
 */
export const KT_SUFFIX_MAP: Record<string, { primary: string; sharedNote: string | null }> = {
  // Kota Balikpapan
  A: { primary: 'Kota Balikpapan', sharedNote: null },
  Y: { primary: 'Kota Balikpapan', sharedNote: null },
  Z: { primary: 'Kota Balikpapan', sharedNote: null },
  H: { primary: 'Kota Balikpapan', sharedNote: 'Seri H juga sebagian digunakan di Kab. Penajam Paser Utara' },
  K: { primary: 'Kota Balikpapan', sharedNote: 'Seri K juga sebagian digunakan di Kab. Kutai Barat' },
  L: { primary: 'Kota Balikpapan', sharedNote: 'Seri L juga sebagian digunakan di Kab. Kutai Barat' },

  // Kota Samarinda
  B: { primary: 'Kota Samarinda', sharedNote: null },
  F: { primary: 'Kota Samarinda', sharedNote: null },
  I: { primary: 'Kota Samarinda', sharedNote: null },
  M: { primary: 'Kota Samarinda', sharedNote: null },
  N: { primary: 'Kota Samarinda', sharedNote: null },
  W: { primary: 'Kota Samarinda', sharedNote: null },
  X: { primary: 'Kota Samarinda', sharedNote: null },

  // Kab. Kutai Kartanegara
  C: { primary: 'Kab. Kutai Kartanegara', sharedNote: null },
  O: { primary: 'Kab. Kutai Kartanegara', sharedNote: null },
  U: { primary: 'Kab. Kutai Kartanegara', sharedNote: null },

  // Kota Bontang
  D: { primary: 'Kota Bontang', sharedNote: null },
  Q: { primary: 'Kota Bontang', sharedNote: null },

  // Kab. Paser
  E: { primary: 'Kab. Paser', sharedNote: null },

  // Kab. Berau
  G: { primary: 'Kab. Berau', sharedNote: null },

  // Kab. Kutai Barat & irisan Mahakam Ulu
  P: { primary: 'Kab. Kutai Barat', sharedNote: 'Mencakup sebagian wilayah pemekaran Kab. Mahakam Ulu' },

  // Kab. Kutai Timur
  R: { primary: 'Kab. Kutai Timur', sharedNote: null },

  // Kab. Penajam Paser Utara (PPU)
  V: { primary: 'Kab. Penajam Paser Utara', sharedNote: null },

  // Kab. Mahakam Ulu & seri irisan
  T: { primary: 'Kab. Mahakam Ulu', sharedNote: 'Wilayah pemekaran Kab. Kutai Barat' },
  J: {
    primary: 'Kab. Kutai Kartanegara',
    sharedNote: 'Seri J digunakan bersama: Kukar, Kutai Timur, Paser, dan PPU',
  },
  S: {
    primary: 'Kota Samarinda',
    sharedNote: 'Seri S digunakan bersama: Samarinda, Kukar, Kutai Timur, Paser, dan Mahakam Ulu',
  },
};

export const KT_REGENCIES = [
  'Kab. Kutai Kartanegara',
  'Kota Samarinda',
  'Kota Balikpapan',
  'Kota Bontang',
  'Kab. Kutai Timur',
  'Kab. Kutai Barat',
  'Kab. Paser',
  'Kab. Penajam Paser Utara',
  'Kab. Berau',
  'Kab. Mahakam Ulu',
] as const;

/**
 * Mengurai plat nomor Indonesia (dengan atau tanpa spasi/tanda hubung)
 * untuk mendeteksi provinsi dan wilayah kabupaten/kota khusus Kalimantan Timur (KT).
 */
export function parseLicensePlate(raw: string): PlateInfo {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) {
    return {
      raw,
      normalized: '',
      prefix: '',
      number: '',
      suffix: '',
      suffixFirstLetter: '',
      province: '',
      regency: '',
      sharedRegenciesNote: null,
      isKT: false,
      isKnownPrefix: false,
      isValidFormat: false,
    };
  }

  // Standard Indonesian TNKB: 1-2 letters + 1-4 digits + 0-3 letters
  const fullMatch = /^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/.exec(cleaned);
  let prefix = '';
  let number = '';
  let suffix = '';
  let isValidFormat = false;

  if (fullMatch) {
    prefix = fullMatch[1];
    number = fullMatch[2];
    suffix = fullMatch[3];
    isValidFormat = Boolean(prefix && number);
  } else {
    // Partial typing support: extract leading letters so province preview shows immediately
    const prefixMatch = /^([A-Z]{1,2})/.exec(cleaned);
    prefix = prefixMatch ? prefixMatch[1] : '';
    const rest = cleaned.slice(prefix.length);
    const numMatch = /^(\d{1,4})/.exec(rest);
    number = numMatch ? numMatch[1] : '';
    const suffixMatch = /^([A-Z]{1,3})/.exec(rest.slice(number.length));
    suffix = suffixMatch ? suffixMatch[1] : '';
  }

  // Fallback check: if user typed 2 letters where 2-letter code isn't known, don't wrongly match 1-letter
  const provinceMeta = PROVINCE_PLATE_CODES[prefix];
  const isKnownPrefix = Boolean(provinceMeta);
  const isKT = prefix === 'KT';
  const suffixFirstLetter = suffix ? suffix[0] : '';

  let province = provinceMeta ? provinceMeta.province : '';
  let regency = provinceMeta ? provinceMeta.region : '';
  let sharedRegenciesNote: string | null = null;

  if (isKT) {
    province = 'Kalimantan Timur';
    if (suffixFirstLetter && KT_SUFFIX_MAP[suffixFirstLetter]) {
      regency = KT_SUFFIX_MAP[suffixFirstLetter].primary;
      sharedRegenciesNote = KT_SUFFIX_MAP[suffixFirstLetter].sharedNote;
    } else {
      regency = 'Kalimantan Timur (ketik seri huruf belakang)';
    }
  }

  const normalizedParts = [prefix, number, suffix].filter(Boolean);

  return {
    raw,
    normalized: normalizedParts.join(' '),
    prefix,
    number,
    suffix,
    suffixFirstLetter,
    province,
    regency,
    sharedRegenciesNote,
    isKT,
    isKnownPrefix,
    isValidFormat,
  };
}

export function getAllProvinceNames(): string[] {
  const unique = new Set<string>();
  Object.values(PROVINCE_PLATE_CODES).forEach((v) => unique.add(v.province));
  return Array.from(unique).sort((a, b) => a.localeCompare(b, 'id'));
}
