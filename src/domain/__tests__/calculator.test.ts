import { soSanhKho, tinhDon, lamTronLenBoi01 } from '../calculator';
import type { DauVaoTinh, HangMuc } from '../types';

const hop: HangMuc = { loai: 'HOP', ten: 'Văng', soLuong: 1, dai: 180, rong: 60, cao: 15 };
const goi = (soLuong: number): HangMuc => ({ loai: 'GOI', ten: 'Gối', soLuong, dai: 50, rong: 40 });
const vangL = (o: Partial<Extract<HangMuc, { loai: 'L' }>> = {}): HangMuc => ({
  loai: 'L', ten: 'Văng L', soLuong: 1, a: 250, b: 200, c: 60, f: 60, cao: 15, ...o,
});

function dau(hangMuc: HangMuc[], o: Partial<DauVaoTinh> = {}): DauVaoTinh {
  return { hangMuc, khoCm: 145, kCm: 2, haoHutPct: 0, duPhongCm: 0, donGia: 120000, ...o };
}

describe('SRS 4.9 – bộ ca kiểm thử', () => {
  it('TC-01: hộp 180×60×15', () => {
    const r = tinhDon(dau([hop]));
    expect(r.tongDienTichCm2).toBe(30864);
    expect(r.metTho).toBeCloseTo(2.1286, 4);
    expect(r.metCanMua).toBe(2.2);
    expect(r.thanhTien).toBe(264000);
    expect(r.loi).toEqual([]);
  });

  it('TC-02: hao hụt 5%', () => {
    const r = tinhDon(dau([hop], { haoHutPct: 5 }));
    expect(r.metSauHaoHut).toBeCloseTo(2.235, 4);
    expect(r.metCanMua).toBe(2.3);
  });

  it('TC-03: Văng L', () => {
    const r = tinhDon(dau([vangL()]));
    // D = 190, E = 140; mặt trên = 252*202 - 190*140; mặt bên = 2*(252+202)*17
    expect(250 - 60).toBe(190);
    expect(200 - 60).toBe(140);
    expect(252 * 202 - 190 * 140).toBe(24304);
    expect(2 * (252 + 202) * 17).toBe(15436);
    expect(r.tongDienTichCm2).toBe(64044);
    expect(r.metTho).toBeCloseTo(4.4168, 4);
    expect(r.metCanMua).toBe(4.5);
    expect(r.canhBaoVuotKho).toContainEqual(
      expect.objectContaining({ tenHangMuc: 'Văng L', w: 252, h: 202 }),
    );
  });

  it('TC-04: gối 50×40, SL 2 (không cộng k)', () => {
    const r = tinhDon(dau([goi(2)]));
    expect(r.tongDienTichCm2).toBe(8000);
    expect(r.metTho).toBeCloseTo(0.5517, 4);
    expect(r.metCanMua).toBe(0.6);
  });

  it('TC-05: văng + 2 gối, hao 5%', () => {
    const r = tinhDon(dau([hop, goi(2)], { haoHutPct: 5 }));
    expect(r.tongDienTichCm2).toBe(38864);
    expect(r.metTho).toBeCloseTo(2.6803, 4);
    expect(r.metSauHaoHut).toBeCloseTo(2.8143, 4);
    expect(r.metCanMua).toBe(2.9);
  });

  it('TC-06: nhập đủ 6 cạnh sai A ≠ F + D → báo lỗi, không tính hạng mục', () => {
    const r = tinhDon(dau([vangL({ nhapDu6Canh: true, d: 180, e: 140 })]));
    expect(r.loi).toContainEqual({ tenHangMuc: 'Văng L', thongBao: 'A phải bằng F + D' });
    expect(r.hangMuc).toEqual([]);
    expect(r.tongDienTichCm2).toBe(0);
  });

  it('TC-06b: nhập đủ 6 cạnh đúng thì tính bình thường', () => {
    const r = tinhDon(dau([vangL({ nhapDu6Canh: true, d: 190, e: 140 })]));
    expect(r.loi).toEqual([]);
    expect(r.tongDienTichCm2).toBe(64044);
  });

  it('TC-07: F ≥ A → lỗi', () => {
    const r = tinhDon(dau([vangL({ f: 250 })]));
    expect(r.loi).toContainEqual({ tenHangMuc: 'Văng L', thongBao: 'F phải nhỏ hơn A' });
    expect(r.hangMuc).toEqual([]);
  });

  it('TC-08: 33350 cm² → đúng 2.3 m, không nhảy 2.4', () => {
    // Gối 1 cái: 2 * a * b; chọn a*b = 16675 → 2*a*b = 33350
    const r = tinhDon(
      dau([{ loai: 'GOI', ten: 'Gối', soLuong: 1, dai: 667, rong: 25 }], { donGia: 0 }),
    );
    expect(r.tongDienTichCm2).toBe(33350);
    expect(r.metTho).toBeCloseTo(2.3, 10);
    expect(r.metCanMua).toBe(2.3);
    expect(lamTronLenBoi01(33350 / 145 / 100)).toBe(2.3);
  });

  it('TC-09: dự phòng 10 cm', () => {
    const r = tinhDon(dau([hop], { duPhongCm: 10 }));
    expect(r.metSauHaoHut).toBeCloseTo(2.2286, 4);
    expect(r.metCanMua).toBe(2.3);
  });

  it('TC-10: so sánh khổ 140/145/150', () => {
    const r = soSanhKho(30864, [140, 145, 150], 0, 0);
    expect(r.map((x) => x.metCanMua)).toEqual([2.3, 2.2, 2.1]);
    expect(r.filter((x) => x.tot).map((x) => x.khoCm)).toEqual([150]);
  });
});

describe('bổ sung', () => {
  it('soSanhKho: hoà mét → ưu tiên khổ nhỏ hơn', () => {
    const r = soSanhKho(30864, [150, 146], 0, 0); // đều ≥ ... 2.1 vs 2.2? kiểm tra hoà bằng khổ gần nhau
    expect(r.filter((x) => x.tot)).toHaveLength(1);
    const hoa = soSanhKho(100000, [200, 199], 0, 0); // 5.0 vs 5.03→5.1
    expect(hoa.find((x) => x.tot)?.khoCm).toBe(200);
    const bang = soSanhKho(10000, [100, 99.9], 0, 0); // 1.0 vs 1.0011→1.1
    expect(bang.find((x) => x.tot)?.khoCm).toBe(100);
    const hoaThat = soSanhKho(1000, [145, 140], 0, 0); // 0.0690→0.1 và 0.0714→0.1
    expect(hoaThat.map((x) => x.metCanMua)).toEqual([0.1, 0.1]);
    expect(hoaThat.find((x) => x.tot)?.khoCm).toBe(140);
  });

  it('soSanhKho: chỉ nhận 2–5 khổ', () => {
    expect(() => soSanhKho(1000, [145], 0, 0)).toThrow();
    expect(() => soSanhKho(1000, [1, 2, 3, 4, 5, 6].map((x) => x * 50), 0, 0)).toThrow();
  });

  it('không có hạng mục hợp lệ → 0 m', () => {
    expect(tinhDon(dau([])).metCanMua).toBe(0);
  });

  it('hộp: nhân số lượng', () => {
    expect(tinhDon(dau([{ ...hop, soLuong: 3 }])).tongDienTichCm2).toBe(30864 * 3);
  });
});

