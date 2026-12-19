import { createClient } from '@supabase/supabase-js';
import { formatToDDMMYYYY } from '../utils/dateUtils';

// Retrieve credentials from .env or localStorage
export function getSupabaseConfig() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  
  const localUrl = typeof window !== 'undefined' ? localStorage.getItem('gagaclo_supabase_url') || '' : '';
  const localKey = typeof window !== 'undefined' ? localStorage.getItem('gagaclo_supabase_anon_key') || '' : '';

  const url = (envUrl || localUrl).trim();
  const anonKey = (envKey || localKey).trim();
  const isConfigured = Boolean(url && anonKey && url.includes('supabase.co'));

  return { url, anonKey, isConfigured, source: envUrl ? 'env' : (localUrl ? 'localStorage' : 'none') };
}

const config = getSupabaseConfig();
export let supabase = config.isConfigured
  ? createClient(config.url, config.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;

/**
 * Initializes or switches Supabase client dynamically
 */
export function initSupabase(url, anonKey) {
  const cleanUrl = (url || '').trim();
  const cleanKey = (anonKey || '').trim();

  if (cleanUrl && cleanKey && cleanUrl.includes('supabase.co')) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('gagaclo_supabase_url', cleanUrl);
      localStorage.setItem('gagaclo_supabase_anon_key', cleanKey);
    }
    supabase = createClient(cleanUrl, cleanKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
    return supabase;
  } else {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('gagaclo_supabase_url');
      localStorage.removeItem('gagaclo_supabase_anon_key');
    }
    supabase = null;
    return null;
  }
}

/**
 * Tests connection with specific or current credentials
 */
export async function testSupabaseConnection(url, anonKey) {
  try {
    const testClient = (url && anonKey) 
      ? createClient(url.trim(), anonKey.trim()) 
      : supabase;

    if (!testClient) {
      return { success: false, message: 'URL atau Anon Key Supabase belum diisi.' };
    }

    const { data, error } = await testClient.from('items').select('id').limit(1);

    if (error) {
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return {
          success: false,
          code: 'TABLE_NOT_FOUND',
          message: 'Tersambung ke Supabase, namun tabel "items" belum dibuat. Jalankan supabase_schema.sql di SQL Editor Supabase Anda.',
        };
      }
      return { success: false, message: error.message };
    }

    return { success: true, message: 'Koneksi ke Supabase Corporate Gagaclo Berhasil!' };
  } catch (err) {
    return { success: false, message: err.message || 'Gagal menghubungi server Supabase.' };
  }
}

// -------------------------------------------------------------
// Data Converters between Frontend (camelCase) and Supabase DB
// -------------------------------------------------------------

const upStr = (str, fallback = '') => {
  const val = str !== undefined && str !== null ? str : fallback;
  return typeof val === 'string' ? val.trim().toUpperCase() : val;
};

export function localItemToDb(item) {
  return {
    id: String(item.id),
    sku: upStr(item.sku || item.kode),
    kode: upStr(item.kode || item.sku),
    buyer_no: upStr(item.buyerNo || item.buyer_no, '-'),
    jenis_sample: upStr(item.jenisSample || item.jenis_sample, 'DEVELOP'),
    style: upStr(item.style),
    sample_no: upStr(item.sampleNo ?? item.sample_no),
    size: upStr(item.size),
    name: upStr(item.name || item.deskripsi),
    description: upStr(item.description || item.deskripsi),
    deskripsi: upStr(item.deskripsi || item.description),
    color: upStr(item.color),
    qty: Number(item.qty || item.jumlah || 1),
    jumlah: Number(item.jumlah || item.qty || 1),
    unit: 'PCE',
    satuan: 'PCE',
    box_number: Number(item.boxNumber ?? item.box_number ?? 1),
    rack_id: Number(item.rackId ?? item.rack_id ?? 0),
    rack_name: item.rackName || item.rack_name || 'RACK 1',
    pic_name: (() => {
      const bNum = Number(item.boxNumber ?? item.box_number ?? 1);
      if (bNum >= 73 && bNum <= 227) return '';
      return item.picName !== undefined ? item.picName : (item.pic_name !== undefined ? item.pic_name : 'Royan');
    })(),
    category: upStr(item.category, 'SAMPLE'),
    status: item.status || 'In Storage',
    track: upStr(item.track, '-'),
    place: upStr(item.place),
    date_in: formatToDDMMYYYY(item.tanggal || item.dateIn || item.date_in) || item.dateIn || item.date_in || new Date().toISOString().split('T')[0],
    tanggal: formatToDDMMYYYY(item.tanggal || item.dateIn) || item.tanggal || item.dateIn || '',
    tags: Array.isArray(item.tags) ? item.tags : [],
    created_at: item.createdAt || item.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function dbItemToLocal(db) {
  return {
    id: db.id,
    sku: upStr(db.sku || db.kode),
    kode: upStr(db.kode || db.sku),
    buyerNo: upStr(db.buyer_no || db.buyerNo, '-'),
    jenisSample: upStr(db.jenis_sample || db.jenisSample, 'DEVELOP'),
    style: upStr(db.style),
    sampleNo: upStr(db.sample_no ?? db.sampleNo),
    size: upStr(db.size),
    name: upStr(db.name || db.deskripsi),
    description: upStr(db.description || db.deskripsi),
    deskripsi: upStr(db.deskripsi || db.description),
    color: upStr(db.color),
    qty: Number(db.qty ?? db.jumlah ?? 1),
    jumlah: Number(db.jumlah ?? db.qty ?? 1),
    unit: 'PCE',
    satuan: 'PCE',
    boxNumber: Number(db.box_number ?? db.boxNumber ?? 1),
    rackId: Number(db.rack_id ?? db.rackId ?? (db.rack_name === 'LANTAI' ? 0 : 1)),
    rackName: db.rack_name || db.rackName || 'RACK 1',
    picName: (() => {
      const bNum = Number(db.box_number ?? db.boxNumber ?? 1);
      if (bNum >= 73 && bNum <= 227) return '';
      return db.pic_name !== undefined && db.pic_name !== null ? db.pic_name : (db.picName ?? 'Royan');
    })(),
    category: upStr(db.category, 'SAMPLE'),
    status: db.status || 'In Storage',
    track: upStr(db.track, '-'),
    place: upStr(db.place),
    dateIn: formatToDDMMYYYY(db.tanggal || db.date_in) || db.date_in || db.tanggal || '',
    tanggal: formatToDDMMYYYY(db.tanggal || db.date_in) || db.tanggal || db.date_in || '',
    tags: Array.isArray(db.tags) ? db.tags : [],
    helperName: (() => {
      if (db.helper_name) return db.helper_name;
      const tags = Array.isArray(db.tags) ? db.tags : [];
      const tag = tags.find(t => typeof t === 'string' && t.startsWith('helper:'));
      return tag ? decodeURIComponent(tag.slice(7)) : null;
    })(),
    inputtedBy: (() => {
      if (db.inputted_by) return db.inputted_by;
      const tags = Array.isArray(db.tags) ? db.tags : [];
      const tag = tags.find(t => typeof t === 'string' && t.startsWith('inputted_by:'));
      if (tag) return decodeURIComponent(tag.slice(12));
      const hTag = tags.find(t => typeof t === 'string' && t.startsWith('helper:'));
      return hTag ? decodeURIComponent(hTag.slice(7)) : null;
    })(),
    createdAt: db.created_at || db.createdAt || null,
    updatedAt: db.updated_at || db.updatedAt || null,
  };
}

export function localBoxToDb(box) {
  const bNum = Number(box.boxNumber ?? box.box_number ?? 1);
  const rId = Number(box.rackId ?? box.rack_id ?? 0);
  const isShared = (rId >= 6 && rId <= 22) || (bNum >= 73 && bNum <= 227);
  const resolvedPic = box.picName !== undefined ? box.picName : (box.pic_name !== undefined ? box.pic_name : (isShared ? '' : 'Royan'));
  return {
    box_number: bNum,
    code: box.code || `BOX-${String(bNum).padStart(2, '0')}`,
    rack_id: rId,
    rack_name: box.rackName || box.rack_name || (rId === 0 ? 'LANTAI' : 'RACK 1'),
    category: box.category || 'SAMPLE',
    pic_name: resolvedPic ?? '',
    notes: box.notes ?? '',
    is_full: box.isFull === true || box.is_full === true,
    updated_at: new Date().toISOString(),
  };
}

export function dbBoxToLocal(db, defaultBoxes = []) {
  const bNum = Number(db.box_number);
  const defaultBox = defaultBoxes.find(b => Number(b.boxNumber) === bNum) || {};
  const isLemariNum = bNum >= 73 && bNum <= 192;
  const isRakGantungNum = bNum >= 193 && bNum <= 194;
  const isManekinNum = bNum >= 195 && bNum <= 214;
  const isLemariPutihNum = bNum === 215;
  const isRakDindingNum = bNum >= 216 && bNum <= 227;
  const lemariNum = isLemariNum ? Math.floor((bNum - 73) / 10) + 1 : 0;
  const rgNum = isRakGantungNum ? bNum - 192 : 0;
  const manNum = isManekinNum ? bNum - 194 : 0;
  const rdNum = isRakDindingNum ? bNum - 215 : 0;
  const resolvedRackId = Number(
    db.rack_id ??
      defaultBox.rackId ??
      (isLemariNum ? 5 + lemariNum : isRakGantungNum ? 17 + rgNum : isManekinNum ? 20 : isLemariPutihNum ? 21 : isRakDindingNum ? 22 : (db.rack_name === 'LANTAI' ? 0 : 1))
  );
  const resolvedRackName =
    db.rack_name ||
    defaultBox.rackName ||
    (isLemariNum ? `LEMARI ${lemariNum}` : isRakGantungNum ? `RAK GANTUNG ${rgNum}` : isManekinNum ? 'MANEKIN' : isLemariPutihNum ? 'LEMARI PUTIH BESAR' : isRakDindingNum ? 'RAK DINDING' : 'LANTAI');
  const isWhiteCabinet = defaultBox.boxType === 'WHITE_CABINET' || isLemariPutihNum || resolvedRackId === 21;
  const isWallRack = defaultBox.boxType === 'WALL_RACK' || isRakDindingNum || resolvedRackId === 22;
  const isCarton =
    !isWhiteCabinet &&
    !isWallRack &&
    (defaultBox.boxType === 'CARTON' ||
      isLemariNum ||
      (resolvedRackId >= 6 && resolvedRackId <= 17) ||
      String(db.code || '').toUpperCase().startsWith('CARTON'));
  const isHanger = defaultBox.boxType === 'HANGER' || isRakGantungNum || resolvedRackId === 18 || resolvedRackId === 19;
  const isMannequin = defaultBox.boxType === 'MANNEQUIN' || isManekinNum || resolvedRackId === 20;
  const isShared = isCarton || isHanger || isMannequin || isWhiteCabinet || isWallRack;
  const displayNumber = isLemariNum
    ? `${lemariNum}${String.fromCharCode(65 + ((bNum - 73) % 10))}`
    : isRakGantungNum
      ? `RAK GANTUNG ${rgNum}`
      : isManekinNum
        ? `M${manNum}`
        : isLemariPutihNum
          ? 'LP1'
          : isRakDindingNum
            ? `RAK DINDING ${rdNum}`
            : (defaultBox.displayNumber || String(bNum));
  const normalizedCode = isLemariNum
    ? `BOX-${displayNumber}`
    : isRakGantungNum
      ? `RAK GANTUNG ${rgNum}`
      : isManekinNum
        ? `M-${manNum}`
        : isLemariPutihNum
          ? 'LP-1'
          : isRakDindingNum
            ? `RAK DINDING ${rdNum}`
            : (db.code || defaultBox.code);
  return {
    ...defaultBox,
    boxNumber: bNum,
    displayNumber,
    code: normalizedCode,
    // Use ?? so rackId 0 (LANTAI / floor) is preserved instead of falling back to 1
    rackId: resolvedRackId,
    rackName: resolvedRackName,
    rackDescription: defaultBox.rackDescription || (
      resolvedRackName === 'LANTAI'
        ? 'Lantai (tanpa rak)'
        : isWallRack
          ? `Rak Dinding #${rdNum || 1}, rak tempel dinding (Campur)`
          : isWhiteCabinet
            ? 'Lemari Putih Besar untuk penyimpanan sample (Campur)'
            : isHanger
              ? `Rak Gantung ${rgNum || 1}, tempat simpan barang digantung`
              : isMannequin
                ? `Manekin #${manNum || 1}, display sample`
                : isCarton
                  ? `Lemari ${lemariNum || 1}, 10 box carton coklat`
                  : ''
    ),
    location: defaultBox.location || (
      resolvedRackName === 'LANTAI'
        ? 'Lantai (tanpa rak)'
        : isWallRack
          ? 'Sample warehouse (Area Dinding)'
          : isWhiteCabinet
            ? 'Sample warehouse (Lemari Putih Besar)'
            : isHanger
              ? 'Sample warehouse (Area Gantung)'
              : isMannequin
                ? 'Sample warehouse (Area Display Manekin)'
                : isCarton
                  ? 'Sample warehouse (Lemari Carton)'
                  : ''
    ),
    category: db.category || defaultBox.category || 'SAMPLE',
    boxType: isWallRack ? 'WALL_RACK' : isWhiteCabinet ? 'WHITE_CABINET' : isHanger ? 'HANGER' : isMannequin ? 'MANNEQUIN' : isCarton ? 'CARTON' : (defaultBox.boxType || 'CONTAINER'),
    picName: isShared ? '' : (db.pic_name !== undefined && db.pic_name !== null ? db.pic_name : (defaultBox.picName ?? 'Royan')),
    // Leave ppicId empty when unknown: guessing 'royan' here would make a
    // rename of that person incorrectly reassign unrelated remote boxes.
    ppicId: isShared ? '' : (defaultBox.ppicId || ''),
    ppicNumber: isShared ? 0 : (defaultBox.ppicNumber ?? 0),
    capacityLimit: defaultBox.capacityLimit ?? (isWhiteCabinet ? 100 : isHanger ? 50 : isMannequin ? 5 : 20),
    notes: db.notes ?? defaultBox.notes ?? '',
    isFull: db.is_full === true,
  };
}

export function localTrxToDb(trx) {
  return {
    id: String(trx.id),
    item_id: trx.itemId ? String(trx.itemId) : null,
    item_name: trx.itemName || '',
    sku: trx.sku || trx.kode || '',
    box_number: trx.boxNumber ? Number(trx.boxNumber) : null,
    type: trx.type || 'IN',
    qty: Number(trx.qty) || 1,
    unit: trx.unit || 'PCS',
    pic_name: trx.picName || '',
    date: trx.date || new Date().toISOString(),
    notes: trx.notes || '',
  };
}

export function dbTrxToLocal(db) {
  return {
    id: db.id,
    itemId: db.item_id,
    itemName: db.item_name,
    sku: db.sku,
    boxNumber: db.box_number,
    type: db.type,
    qty: Number(db.qty) || 1,
    unit: db.unit,
    picName: db.pic_name,
    date: db.date,
    notes: db.notes,
  };
}

export function localIssueToDb(iss) {
  return {
    id: String(iss.id),
    title: iss.title || '',
    description: iss.description || '',
    type: iss.type || 'BUG',
    priority: iss.priority || 'MEDIUM',
    status: iss.status || 'OPEN',
    reporter_name: iss.reporterName || iss.reporter_name || 'Tim R&D',
    location: iss.location || 'Umum',
    notes: iss.notes || '',
    created_at: iss.createdAt || iss.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function dbIssueToLocal(db) {
  return {
    id: String(db.id),
    title: db.title || '',
    description: db.description || '',
    type: db.type || 'BUG',
    priority: db.priority || 'MEDIUM',
    status: db.status || 'OPEN',
    reporterName: db.reporter_name || db.reporterName || 'Tim R&D',
    location: db.location || 'Umum',
    notes: db.notes || '',
    createdAt: db.created_at || db.createdAt || new Date().toISOString(),
    updatedAt: db.updated_at || db.updatedAt || new Date().toISOString(),
  };
}
