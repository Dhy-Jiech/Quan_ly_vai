/** Kiểu dữ liệu nghiệp vụ thuần. Chiều dài: cm. Diện tích: cm². Tiền: số nguyên đồng. */

export type LoaiVai = 'VAI' | 'DA';
export type LoaiHangMuc = 'HOP' | 'L' | 'GOI';
export type TrangThaiDon = 'CHUA_CAT' | 'DA_CAT';

export interface Vai {
  id: number;
  ten: string;
  mau: string;
  loai: LoaiVai;
  coChieu: boolean;
  khoMacDinhCm: number;
  donGia: number; // đồng, INTEGER
  haoHutPct: number;
  duPhongCm: number;
  an: boolean;
  anhUri: string;
}

export interface KhachHang {
  id: number;
  ten: string;
}

/** HOP: dài, rộng, cao. */
export interface HangMucHop {
  loai: 'HOP';
  ten: string;
  soLuong: number;
  dai: number;
  rong: number;
  cao: number;
}

/** L: A, B, C, F, cao. D, E tự suy ra; nếu `nhapDu6Canh` thì phải cung cấp d, e để đối chiếu. */
export interface HangMucL {
  loai: 'L';
  ten: string;
  soLuong: number;
  a: number;
  b: number;
  c: number;
  f: number;
  cao: number;
  nhapDu6Canh?: boolean;
  d?: number;
  e?: number;
}

/** GOI: kích thước vải cắt, không cộng khớp nối. */
export interface HangMucGoi {
  loai: 'GOI';
  ten: string;
  soLuong: number;
  dai: number;
  rong: number;
}

export type HangMuc = HangMucHop | HangMucL | HangMucGoi;

export interface DauVaoTinh {
  hangMuc: HangMuc[];
  khoCm: number;
  kCm: number;
  haoHutPct: number;
  duPhongCm: number;
  donGia: number;
}

export interface MannhVuotKho {
  tenHangMuc: string;
  mieng: string;
  w: number;
  h: number;
}

export interface LoiHangMuc {
  tenHangMuc: string;
  thongBao: string;
}

export interface KetQuaHangMuc {
  ten: string;
  loai: LoaiHangMuc;
  soLuong: number;
  matTrenCm2: number; // 1 cái
  matDuoiCm2: number; // 1 cái
  matBenCm2: number; // 1 cái
  dienTich1CaiCm2: number;
  dienTichCm2: number; // đã nhân số lượng
}

export interface KetQuaTinh {
  hangMuc: KetQuaHangMuc[];
  loi: LoiHangMuc[];
  canhBaoVuotKho: MannhVuotKho[];
  tongDienTichCm2: number;
  metTho: number;
  metSauHaoHut: number;
  metCanMua: number;
  thanhTien: number;
}

export interface KetQuaKho {
  khoCm: number;
  metTho: number;
  metCanMua: number;
  thanhTien: number;
  tot: boolean;
}
