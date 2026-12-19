/**
 * Utility untuk penomoran tampilan box penyimpanan.
 * - Rak 1 - 5: boxNumber 1 s/d 72 ditampilkan sebagai "1" s/d "72".
 * - Lemari 1 - 12 (rackId 6 s/d 17): boxNumber internal 73 s/d 192 ditampilkan sebagai:
 *   Lemari 1  -> "1A" s/d "1J"   (73 - 82)
 *   Lemari 2  -> "2A" s/d "2J"   (83 - 92)
 *   ...
 *   Lemari 12 -> "12A" s/d "12J" (183 - 192)
 *
 * Secara internal boxNumber tetap integer agar 100% kompatibel dengan skema
 * kolom integer box_number pada tabel Supabase (boxes & items).
 */
export const LEMARI_COUNT = 12;
export const BOXES_PER_LEMARI = 10;
export const LEMARI_BOX_START = 73;
export const LEMARI_BOX_END = LEMARI_BOX_START + LEMARI_COUNT * BOXES_PER_LEMARI - 1; // 192

export const RAK_GANTUNG_COUNT = 2;
export const RAK_GANTUNG_BOX_START = 193;
export const RAK_GANTUNG_BOX_END = RAK_GANTUNG_BOX_START + RAK_GANTUNG_COUNT - 1; // 194 (RG1, RG2)

export const MANEKIN_COUNT = 20;
export const MANEKIN_BOX_START = 195;
export const MANEKIN_BOX_END = MANEKIN_BOX_START + MANEKIN_COUNT - 1; // 214 (M1..M20)

export const LEMARI_PUTIH_BOX_NUMBER = 215; // LP1 (Lemari Putih Besar)

export const RAK_DINDING_COUNT = 12;
export const RAK_DINDING_BOX_START = 216;
export const RAK_DINDING_BOX_END = RAK_DINDING_BOX_START + RAK_DINDING_COUNT - 1; // 227 (RAK DINDING 1..12)

const PPIC_NAME_TO_LABEL = {
  royan: 'PPIC 1',
  cynara: 'PPIC 2',
  ami: 'PPIC 3',
  ryan: 'PPIC 4',
  hanami: 'PPIC 5',
};

/**
 * Mengonversi nama personal PIC (Royan, Cynara, Ami, Ryan, Hanami)
 * menjadi label standar PPIC 1 - PPIC 5 untuk ditampilkan pada label box & kartu sampel.
 * Jika kosong (seperti box campur pada Lemari 1 - 12), mengembalikan string kosong.
 */
export function formatPicToPpicLabel(picNameOrBox) {
  let rawName = '';
  let ppicNum = 0;
  if (picNameOrBox && typeof picNameOrBox === 'object') {
    rawName = String(picNameOrBox.picName ?? picNameOrBox.pic_name ?? '').trim();
    ppicNum = Number(picNameOrBox.ppicNumber ?? 0);
  } else {
    rawName = String(picNameOrBox ?? '').trim();
  }
  if (!rawName || rawName === '-' || rawName.toUpperCase() === 'NA') return '';
  const mapped = PPIC_NAME_TO_LABEL[rawName.toLowerCase()];
  if (mapped) return mapped;
  if (/^PPIC\s*\d+$/i.test(rawName)) return rawName.toUpperCase();
  if (ppicNum >= 1 && ppicNum <= 5) return `PPIC ${ppicNum}`;
  return rawName;
}

export function isLemariBoxNumber(num) {
  const n = Number(num);
  return Number.isFinite(n) && n >= LEMARI_BOX_START && n <= LEMARI_BOX_END;
}

export function isRakGantungBoxNumber(num) {
  const n = Number(num);
  return Number.isFinite(n) && n >= RAK_GANTUNG_BOX_START && n <= RAK_GANTUNG_BOX_END;
}

export function isManekinBoxNumber(num) {
  const n = Number(num);
  return Number.isFinite(n) && n >= MANEKIN_BOX_START && n <= MANEKIN_BOX_END;
}

export function isLemariPutihBoxNumber(num) {
  return Number(num) === LEMARI_PUTIH_BOX_NUMBER;
}

export function isRakDindingBoxNumber(num) {
  const n = Number(num);
  return Number.isFinite(n) && n >= RAK_DINDING_BOX_START && n <= RAK_DINDING_BOX_END;
}

export function isSharedStorageBoxNumber(num) {
  return (
    isLemariBoxNumber(num) ||
    isRakGantungBoxNumber(num) ||
    isManekinBoxNumber(num) ||
    isLemariPutihBoxNumber(num) ||
    isRakDindingBoxNumber(num)
  );
}

/**
 * Format label lokasi penyimpanan:
 * - Rak Gantung, Manekin, & Rak Dinding: tanpa kata "BOX" (misal "RAK GANTUNG 1", "M5", "RAK DINDING 1")
 * - Rak 1-5 & Lemari 1-12: dengan kata "BOX" (misal "BOX 7", "BOX 2A")
 */
export function formatStorageLabel(boxOrNumber) {
  const num =
    boxOrNumber && typeof boxOrNumber === 'object'
      ? Number(boxOrNumber.boxNumber ?? boxOrNumber.box_number)
      : Number(boxOrNumber);
  const disp = getBoxDisplayNumber(boxOrNumber);
  if (isRakGantungBoxNumber(num) || isManekinBoxNumber(num) || isRakDindingBoxNumber(num)) {
    return disp;
  }
  return `BOX ${disp}`;
}

/**
 * Mengembalikan { headerTitle, centerCode } untuk cetak label tempelan (A5 Landscape).
 */
export function getBoxLabelHeaderAndCode(box) {
  const num = Number(box?.boxNumber ?? box?.box_number);
  if (isRakDindingBoxNumber(num)) {
    return { headerTitle: 'RAK DINDING', centerCode: String(num - RAK_DINDING_BOX_START + 1) };
  }
  if (isRakGantungBoxNumber(num)) {
    return { headerTitle: 'RAK GANTUNG', centerCode: String(num - RAK_GANTUNG_BOX_START + 1) };
  }
  if (isManekinBoxNumber(num)) {
    return { headerTitle: 'MANEKIN', centerCode: `M${num - MANEKIN_BOX_START + 1}` };
  }
  if (isLemariPutihBoxNumber(num)) {
    return { headerTitle: 'LEMARI PUTIH BESAR', centerCode: 'LP1' };
  }
  const headerTitle = box?.category === 'MATERIAL' ? 'MATERIAL BOX' : 'SAMPLE BOX';
  return { headerTitle, centerCode: getBoxDisplayNumber(box) };
}

export function getBoxDisplayNumber(boxOrNumber) {
  if (boxOrNumber && typeof boxOrNumber === 'object') {
    const num = Number(boxOrNumber.boxNumber ?? boxOrNumber.box_number);
    if (isSharedStorageBoxNumber(num)) {
      return formatNumericBoxNumber(num);
    }
    if (boxOrNumber.displayNumber) {
      return String(boxOrNumber.displayNumber).toUpperCase();
    }
    return formatNumericBoxNumber(num);
  }
  return formatNumericBoxNumber(Number(boxOrNumber));
}

function formatNumericBoxNumber(num) {
  if (!Number.isFinite(num) || num <= 0) return String(num || '');
  // Lemari 1 - 12: 120 box carton coklat (internal 73..192 -> 1A..12J)
  if (num >= LEMARI_BOX_START && num <= LEMARI_BOX_END) {
    const offset = num - LEMARI_BOX_START;
    const lemariIndex = Math.floor(offset / BOXES_PER_LEMARI) + 1; // 1..12
    const boxInLemari = offset % BOXES_PER_LEMARI; // 0..9 -> A..J
    return `${lemariIndex}${String.fromCharCode(65 + boxInLemari)}`;
  }
  // 2 Rak Gantung (internal 193..194 -> RAK GANTUNG 1..RAK GANTUNG 2)
  if (num >= RAK_GANTUNG_BOX_START && num <= RAK_GANTUNG_BOX_END) {
    return `RAK GANTUNG ${num - RAK_GANTUNG_BOX_START + 1}`;
  }
  // 20 Manekin (internal 195..214 -> M1..M20)
  if (num >= MANEKIN_BOX_START && num <= MANEKIN_BOX_END) {
    return `M${num - MANEKIN_BOX_START + 1}`;
  }
  // Lemari Putih Besar (internal 215 -> LP1)
  if (num === LEMARI_PUTIH_BOX_NUMBER) {
    return 'LP1';
  }
  // 12 Rak Dinding (internal 216..227 -> RAK DINDING 1..RAK DINDING 12)
  if (num >= RAK_DINDING_BOX_START && num <= RAK_DINDING_BOX_END) {
    return `RAK DINDING ${num - RAK_DINDING_BOX_START + 1}`;
  }
  return String(num);
}

/**
 * Mengubah input user (seperti "1A", "2b", "12J", "BOX 5C", "16") menjadi internal boxNumber (integer).
 * Mengembalikan null jika tidak ditemukan.
 */
export function parseBoxInputToNumber(rawInput, boxes = []) {
  const clean = String(rawInput || '').trim().toUpperCase().replace(/^BOX\s*#?\s*/i, '').replace(/^#/, '').trim();
  if (!clean) return null;

  // 1. Cocokkan langsung terhadap displayNumber atau code pada daftar boxes
  if (Array.isArray(boxes) && boxes.length > 0) {
    const matched = boxes.find((b) => {
      const disp = getBoxDisplayNumber(b).toUpperCase();
      const code = String(b.code || '').toUpperCase();
      return disp === clean || code === clean || code === `BOX-${clean}`;
    });
    if (matched) return Number(matched.boxNumber);
  }

  // 2. Pola Lemari 1 - 12 langsung (1A - 12J)
  const lemariMatch = clean.match(/^(\d+)([A-J])$/i);
  if (lemariMatch) {
    const lemariIdx = parseInt(lemariMatch[1], 10);
    const letterIdx = lemariMatch[2].toUpperCase().charCodeAt(0) - 65; // A=0..J=9
    if (lemariIdx >= 1 && lemariIdx <= LEMARI_COUNT && letterIdx >= 0 && letterIdx < BOXES_PER_LEMARI) {
      return LEMARI_BOX_START + (lemariIdx - 1) * BOXES_PER_LEMARI + letterIdx;
    }
  }

  // 2b. Pola Rak Gantung (RG1, RG-1, RAK GANTUNG 1..2)
  const rgMatch = clean.match(/^(?:RG|RAK\s*GANTUNG)[\s#-]*(\d+)$/i);
  if (rgMatch) {
    const idx = parseInt(rgMatch[1], 10);
    if (idx >= 1 && idx <= RAK_GANTUNG_COUNT) {
      return RAK_GANTUNG_BOX_START + idx - 1;
    }
  }

  // 2c. Pola Manekin (M1..M20, M-1..M-20, MANEKIN 1..20)
  const manMatch = clean.match(/^(?:M|MANEKIN)[\s#-]*(\d+)$/i);
  if (manMatch) {
    const idx = parseInt(manMatch[1], 10);
    if (idx >= 1 && idx <= MANEKIN_COUNT) {
      return MANEKIN_BOX_START + idx - 1;
    }
  }

  // 2d. Pola Lemari Putih Besar (LP1, LP-1, LEMARI PUTIH, LEMARI PUTIH BESAR)
  if (/^(?:LP[\s#-]*1|LEMARI\s*PUTIH(?:\s*BESAR)?)$/i.test(clean)) {
    return LEMARI_PUTIH_BOX_NUMBER;
  }

  // 2e. Pola Rak Dinding (RD1..RD12, RD-1..RD-12, RAK DINDING 1..12)
  const rdMatch = clean.match(/^(?:RD|RAK\s*DINDING)[\s#-]*(\d+)$/i);
  if (rdMatch) {
    const idx = parseInt(rdMatch[1], 10);
    if (idx >= 1 && idx <= RAK_DINDING_COUNT) {
      return RAK_DINDING_BOX_START + idx - 1;
    }
  }

  // 3. Angka biasa
  if (/^\d+$/.test(clean)) {
    const n = parseInt(clean, 10);
    if (Array.isArray(boxes) && boxes.length > 0) {
      return boxes.some((b) => Number(b.boxNumber) === n) ? n : null;
    }
    return n > 0 ? n : null;
  }

  return null;
}
