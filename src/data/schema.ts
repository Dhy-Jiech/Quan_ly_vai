/** Lược đồ SQLite v3 theo SRS + ten_don, anh_uri và đảm bảo đủ cột lan_tinh. */
export const SCHEMA_VERSION = 3;

/** Thứ tự cha → con (an toàn cho khoá ngoại khi nhập); xóa theo thứ tự ngược. */
export const BACKUP_TABLES: { ten: string; cot: string[] }[] = [
  { ten: 'khach_hang', cot: ['id', 'ten', 'tao_luc'] },
  {
    ten: 'vai',
    cot: [
      'id',
      'ten',
      'mau',
      'loai',
      'co_chieu',
      'kho_mac_dinh_cm',
      'don_gia',
      'hao_hut_pct',
      'du_phong_cm',
      'an',
      'anh_uri',
      'tao_luc',
      'sua_luc',
    ],
  },
  {
    ten: 'don_hang',
    cot: [
      'id',
      'khach_hang_id',
      'vai_id',
      'ten_don',
      'kho_cm',
      'k_cm',
      'hao_hut_pct',
      'du_phong_cm',
      'trang_thai',
      'ghi_chu',
      'tao_luc',
      'sua_luc',
    ],
  },
  {
    ten: 'hang_muc',
    cot: ['id', 'don_hang_id', 'loai', 'ten', 'so_luong', 'dai', 'rong', 'cao', 'l_a', 'l_b', 'l_c', 'l_f', 'thu_tu'],
  },
  {
    ten: 'lan_tinh',
    cot: [
      'id',
      'don_hang_id',
      'tinh_luc',
      'vai_ten',
      'vai_mau',
      'don_gia',
      'kho_cm',
      'k_cm',
      'hao_hut_pct',
      'du_phong_cm',
      'tong_dien_tich_cm2',
      'met_tho',
      'met_can_mua',
      'thanh_tien',
      'chi_tiet_json',
    ],
  },
  { ten: 'cai_dat', cot: ['khoa', 'gia_tri'] },
];

export const SCHEMA_V1: string[] = [
  `CREATE TABLE IF NOT EXISTS vai (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ten TEXT NOT NULL CHECK (length(trim(ten)) > 0),
    mau TEXT NOT NULL DEFAULT '',
    loai TEXT NOT NULL CHECK (loai IN ('VAI','DA')),
    co_chieu INTEGER NOT NULL DEFAULT 0 CHECK (co_chieu IN (0,1)),
    kho_mac_dinh_cm REAL NOT NULL CHECK (kho_mac_dinh_cm > 0),
    don_gia INTEGER NOT NULL DEFAULT 0 CHECK (don_gia >= 0),
    hao_hut_pct REAL NOT NULL DEFAULT 5.0 CHECK (hao_hut_pct >= 0 AND hao_hut_pct <= 100),
    du_phong_cm REAL NOT NULL DEFAULT 0.0 CHECK (du_phong_cm >= 0),
    an INTEGER NOT NULL DEFAULT 0 CHECK (an IN (0,1)),
    tao_luc TEXT NOT NULL,
    sua_luc TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS khach_hang (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ten TEXT NOT NULL CHECK (length(trim(ten)) > 0),
    tao_luc TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS don_hang (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    khach_hang_id INTEGER NOT NULL REFERENCES khach_hang(id) ON DELETE RESTRICT,
    vai_id INTEGER NOT NULL REFERENCES vai(id) ON DELETE RESTRICT,
    kho_cm REAL NOT NULL CHECK (kho_cm > 0),
    k_cm REAL NOT NULL DEFAULT 0.0 CHECK (k_cm >= 0),
    hao_hut_pct REAL NOT NULL DEFAULT 5.0 CHECK (hao_hut_pct >= 0 AND hao_hut_pct <= 100),
    du_phong_cm REAL NOT NULL DEFAULT 0.0 CHECK (du_phong_cm >= 0),
    trang_thai TEXT NOT NULL DEFAULT 'CHUA_CAT' CHECK (trang_thai IN ('CHUA_CAT','DA_CAT')),
    ghi_chu TEXT NOT NULL DEFAULT '',
    tao_luc TEXT NOT NULL,
    sua_luc TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS hang_muc (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    don_hang_id INTEGER NOT NULL REFERENCES don_hang(id) ON DELETE CASCADE,
    loai TEXT NOT NULL CHECK (loai IN ('HOP','L','GOI')),
    ten TEXT NOT NULL CHECK (length(trim(ten)) > 0),
    so_luong INTEGER NOT NULL DEFAULT 1 CHECK (so_luong >= 1),
    dai REAL CHECK (dai IS NULL OR dai > 0),
    rong REAL CHECK (rong IS NULL OR rong > 0),
    cao REAL CHECK (cao IS NULL OR cao > 0),
    l_a REAL CHECK (l_a IS NULL OR l_a > 0),
    l_b REAL CHECK (l_b IS NULL OR l_b > 0),
    l_c REAL CHECK (l_c IS NULL OR l_c > 0),
    l_f REAL CHECK (l_f IS NULL OR l_f > 0),
    thu_tu INTEGER NOT NULL DEFAULT 0,
    CHECK (
      (loai = 'HOP' AND dai > 0 AND rong > 0 AND cao > 0)
      OR (loai = 'GOI' AND dai > 0 AND rong > 0)
      OR (loai = 'L' AND l_a > 0 AND l_b > 0 AND l_c > 0 AND l_f > 0 AND cao > 0
          AND l_f < l_a AND l_c < l_b)
    )
  )`,
  `CREATE TABLE IF NOT EXISTS lan_tinh (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    don_hang_id INTEGER NOT NULL REFERENCES don_hang(id) ON DELETE CASCADE,
    tinh_luc TEXT NOT NULL,
    vai_ten TEXT NOT NULL,
    vai_mau TEXT NOT NULL DEFAULT '',
    don_gia INTEGER NOT NULL DEFAULT 0 CHECK (don_gia >= 0),
    kho_cm REAL NOT NULL CHECK (kho_cm > 0),
    k_cm REAL NOT NULL DEFAULT 0.0 CHECK (k_cm >= 0),
    hao_hut_pct REAL NOT NULL DEFAULT 5.0 CHECK (hao_hut_pct >= 0 AND hao_hut_pct <= 100),
    du_phong_cm REAL NOT NULL DEFAULT 0.0 CHECK (du_phong_cm >= 0),
    tong_dien_tich_cm2 REAL NOT NULL CHECK (tong_dien_tich_cm2 >= 0),
    met_tho REAL NOT NULL CHECK (met_tho >= 0),
    met_can_mua REAL NOT NULL CHECK (met_can_mua >= 0),
    thanh_tien INTEGER NOT NULL DEFAULT 0 CHECK (thanh_tien >= 0),
    chi_tiet_json TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS cai_dat (
    khoa TEXT PRIMARY KEY,
    gia_tri TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_don_hang_trang_thai_tao_luc ON don_hang(trang_thai, tao_luc DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_don_hang_khach_hang_id ON don_hang(khach_hang_id)`,
  `CREATE INDEX IF NOT EXISTS idx_don_hang_vai_id ON don_hang(vai_id)`,
  `CREATE INDEX IF NOT EXISTS idx_hang_muc_don_hang_thu_tu ON hang_muc(don_hang_id, thu_tu ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_lan_tinh_don_hang_tinh_luc ON lan_tinh(don_hang_id, tinh_luc DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_lan_tinh_tinh_luc ON lan_tinh(tinh_luc DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_khach_hang_ten ON khach_hang(ten COLLATE NOCASE)`,
  `CREATE INDEX IF NOT EXISTS idx_vai_an_ten_mau ON vai(an, ten COLLATE NOCASE, mau COLLATE NOCASE)`,
];

/** Migration v1 → v2: thêm tên đơn hàng và đường dẫn ảnh vải, giữ nguyên dữ liệu cũ. */
export const MIGRATION_V2: string[] = [
  `ALTER TABLE don_hang ADD COLUMN ten_don TEXT NOT NULL DEFAULT ''`,
  `CREATE INDEX IF NOT EXISTS idx_don_hang_ten_don ON don_hang(ten_don COLLATE NOCASE)`,
  `ALTER TABLE vai ADD COLUMN anh_uri TEXT NOT NULL DEFAULT ''`,
];

/** Các cột bắt buộc của bảng lan_tinh (vá cho máy đã cài bản v1 cũ chỉ có 4 cột). */
export const LAN_TINH_EXTRA_COLUMNS: { name: string; ddl: string }[] = [
  { name: 'vai_ten', ddl: `ALTER TABLE lan_tinh ADD COLUMN vai_ten TEXT NOT NULL DEFAULT ''` },
  { name: 'vai_mau', ddl: `ALTER TABLE lan_tinh ADD COLUMN vai_mau TEXT NOT NULL DEFAULT ''` },
  { name: 'don_gia', ddl: `ALTER TABLE lan_tinh ADD COLUMN don_gia INTEGER NOT NULL DEFAULT 0` },
  { name: 'kho_cm', ddl: `ALTER TABLE lan_tinh ADD COLUMN kho_cm REAL NOT NULL DEFAULT 145` },
  { name: 'k_cm', ddl: `ALTER TABLE lan_tinh ADD COLUMN k_cm REAL NOT NULL DEFAULT 0` },
  { name: 'hao_hut_pct', ddl: `ALTER TABLE lan_tinh ADD COLUMN hao_hut_pct REAL NOT NULL DEFAULT 0` },
  { name: 'du_phong_cm', ddl: `ALTER TABLE lan_tinh ADD COLUMN du_phong_cm REAL NOT NULL DEFAULT 0` },
  { name: 'tong_dien_tich_cm2', ddl: `ALTER TABLE lan_tinh ADD COLUMN tong_dien_tich_cm2 REAL NOT NULL DEFAULT 0` },
  { name: 'met_tho', ddl: `ALTER TABLE lan_tinh ADD COLUMN met_tho REAL NOT NULL DEFAULT 0` },
  { name: 'met_can_mua', ddl: `ALTER TABLE lan_tinh ADD COLUMN met_can_mua REAL NOT NULL DEFAULT 0` },
  { name: 'thanh_tien', ddl: `ALTER TABLE lan_tinh ADD COLUMN thanh_tien INTEGER NOT NULL DEFAULT 0` },
];

