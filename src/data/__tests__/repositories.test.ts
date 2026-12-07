import { datAnVai, getVai, listVai, suaVai, themVai, xoaVai } from '../repositories/vaiRepo';
import { listKhach, suaKhach, themKhach, xoaKhach } from '../repositories/khachRepo';
import { getCaiDat, setCaiDat } from '../repositories/caiDatRepo';
import type { VaiInput } from '../../domain/validators';
import { taoDbTest } from './testDb';

const vai = (o: Partial<VaiInput> = {}): VaiInput => ({
  ten: 'Nhung',
  loai: 'VAI',
  coChieu: false,
  khoMacDinhCm: 145,
  donGia: 120000,
  anhUri: '',
  ...o,
});

async function taoDon(raw: import('node:sqlite').DatabaseSync, khachId: number, vaiId: number) {
  raw
    .prepare(`INSERT INTO don_hang(khach_hang_id,vai_id,kho_cm,tao_luc,sua_luc) VALUES (?,?,145,'x','x')`)
    .run(khachId, vaiId);
}

describe('vaiRepo', () => {
  it('thêm, sửa, đọc kèm anhUri và giá trị mặc định mau/haoHut/duPhong', async () => {
    const { db } = await taoDbTest();
    const id = await themVai(db, vai({ anhUri: 'file:///vai-1.jpg' }));
    await suaVai(db, id, vai({ donGia: 130000, coChieu: true, anhUri: 'file:///vai-2.jpg' }));
    const v = await getVai(db, id);
    expect(v).toMatchObject({
      ten: 'Nhung',
      mau: '',
      donGia: 130000,
      coChieu: true,
      haoHutPct: 0,
      duPhongCm: 0,
      anhUri: 'file:///vai-2.jpg',
      an: false,
      soDon: 0,
    });
  });

  it('validate: tên trống, khổ ≤ 0, hao hụt > 100, đơn giá âm/không nguyên', async () => {
    const { db } = await taoDbTest();
    await expect(themVai(db, vai({ ten: '  ' }))).rejects.toThrow('Tên vải');
    await expect(themVai(db, vai({ khoMacDinhCm: 0 }))).rejects.toThrow('Khổ vải');
    await expect(themVai(db, vai({ haoHutPct: 101 }))).rejects.toThrow('Hao hụt');
    await expect(themVai(db, vai({ donGia: -1 }))).rejects.toThrow('Đơn giá');
    await expect(themVai(db, vai({ donGia: 1.5 }))).rejects.toThrow('Đơn giá');
    await expect(themVai(db, vai({ duPhongCm: -1 }))).rejects.toThrow('Dự phòng');
    expect(await listVai(db)).toHaveLength(0);
  });

  it('tìm theo tên vải không phân biệt dấu, ẩn/hiện', async () => {
    const { db } = await taoDbTest();
    const a = await themVai(db, vai({ ten: 'Da bò đen', loai: 'DA' }));
    await themVai(db, vai({ ten: 'Nỉ xanh' }));
    expect((await listVai(db, { tuKhoa: 'da bo' })).map((v) => v.ten)).toEqual(['Da bò đen']);
    expect((await listVai(db, { tuKhoa: 'ni' })).map((v) => v.ten)).toEqual(['Nỉ xanh']);
    await datAnVai(db, a, true);
    expect(await listVai(db)).toHaveLength(1);
    expect(await listVai(db, { hienDaAn: true })).toHaveLength(2);
    await datAnVai(db, a, false);
    expect(await listVai(db)).toHaveLength(2);
  });

  it('vải đã dùng trong đơn: không xóa được; chưa dùng: xóa được', async () => {
    const { db, raw } = await taoDbTest();
    const k = await themKhach(db, 'Anh Ba');
    const dung = await themVai(db, vai({ ten: 'A' }));
    const chua = await themVai(db, vai({ ten: 'B' }));
    await taoDon(raw, k, dung);
    expect((await getVai(db, dung))?.soDon).toBe(1);
    await expect(xoaVai(db, dung)).rejects.toThrow('chỉ có thể ẩn');
    await xoaVai(db, chua);
    expect(await getVai(db, chua)).toBeNull();
  });
});

describe('khachRepo', () => {
  it('thêm, sửa, tìm, đếm đơn', async () => {
    const { db, raw } = await taoDbTest();
    const id = await themKhach(db, '  Chị Hoa ');
    await themKhach(db, 'Anh Tùng');
    await suaKhach(db, id, 'Chị Hoa B');
    const v = await themVai(db, vai());
    await taoDon(raw, id, v);
    const ds = await listKhach(db, 'hoa');
    expect(ds).toEqual([{ id, ten: 'Chị Hoa B', soDon: 1 }]);
    expect(await listKhach(db, 'tung')).toHaveLength(1);
  });

  it('tên trống bị từ chối; chỉ xóa khi chưa có đơn', async () => {
    const { db, raw } = await taoDbTest();
    await expect(themKhach(db, ' ')).rejects.toThrow('Tên khách');
    const a = await themKhach(db, 'A');
    const b = await themKhach(db, 'B');
    await taoDon(raw, a, await themVai(db, vai()));
    await expect(xoaKhach(db, a)).rejects.toThrow('có đơn');
    await xoaKhach(db, b);
    expect(await listKhach(db)).toHaveLength(1);
  });
});

describe('caiDatRepo', () => {
  it('đọc/ghi (upsert)', async () => {
    const { db } = await taoDbTest();
    expect(await getCaiDat(db, 'k')).toBeNull();
    await setCaiDat(db, 'k', '1');
    await setCaiDat(db, 'k', '2');
    expect(await getCaiDat(db, 'k')).toBe('2');
  });
});

