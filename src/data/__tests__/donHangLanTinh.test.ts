import {
  doiTrangThaiDon,
  getDonHang,
  listDonHang,
  luuHangMuc,
  suaDonHang,
  taoDonHang,
  xoaDonHang,
} from '../repositories/donHangRepo';
import { themKhach } from '../repositories/khachRepo';
import { dungLaiLanTinh, getLanTinh, listLanTinh, saveSnapshot } from '../repositories/lanTinhRepo';
import { suaVai, themVai } from '../repositories/vaiRepo';
import { taoDbTest } from './testDb';

describe('donHangRepo & lanTinhRepo', () => {
  it('tạo đơn, lưu hạng mục theo thứ tự, tìm kiếm, lọc trạng thái và đổi trạng thái 1 chạm', async () => {
    const { db } = await taoDbTest();
    const kh1 = await themKhach(db, 'Anh Tùng');
    const kh2 = await themKhach(db, 'Chị Hoa');
    const vaiId = await themVai(db, {
      ten: 'Nhung Ý',
      mau: 'Xám',
      loai: 'VAI',
      coChieu: false,
      khoMacDinhCm: 145,
      donGia: 120000,
      haoHutPct: 0,
      duPhongCm: 0,
    });

    const don1 = await taoDonHang(db, {
      khachHangId: kh1,
      vaiId,
      khoCm: 145,
      kCm: 2,
      haoHutPct: 0,
      duPhongCm: 0,
      ghiChu: 'Giao thứ 6',
    });
    const don2 = await taoDonHang(db, {
      khachHangId: kh2,
      vaiId,
      khoCm: 145,
      kCm: 2,
      haoHutPct: 5,
      duPhongCm: 0,
    });

    // TC-01: Hộp 180x60x15, k=2, K=145, hao=0 => 2,2 m
    await luuHangMuc(db, don1, [
      { loai: 'HOP', ten: 'Văng dài', soLuong: 1, dai: 180, rong: 60, cao: 15 },
    ]);

    const dsAll = await listDonHang(db);
    expect(dsAll).toHaveLength(2);
    const d1 = dsAll.find((d) => d.id === don1)!;
    expect(d1.soHangMuc).toBe(1);
    expect(d1.metCanMua).toBe(2.2);
    expect(d1.trangThai).toBe('CHUA_CAT');

    // Tìm không dấu
    const dsTim = await listDonHang(db, { tuKhoa: 'tung' });
    expect(dsTim.map((d) => d.id)).toEqual([don1]);

    // Đổi trạng thái 1 chạm
    await doiTrangThaiDon(db, don1, 'DA_CAT');
    expect((await listDonHang(db, { trangThai: 'DA_CAT' })).map((d) => d.id)).toEqual([don1]);
    expect((await listDonHang(db, { trangThai: 'CHUA_CAT' })).map((d) => d.id)).toEqual([don2]);

    // Sửa thông tin đơn
    await suaDonHang(db, don1, {
      khachHangId: kh1,
      vaiId,
      khoCm: 150,
      kCm: 2,
      haoHutPct: 0,
      duPhongCm: 0,
      ghiChu: 'Đổi khổ 150',
    });
    const d1After = await getDonHang(db, don1);
    expect(d1After?.khoCm).toBe(150);
    expect(d1After?.ghiChu).toBe('Đổi khổ 150');
  });

  it('luuHangMuc rollback toàn bộ nếu có hạng mục sai', async () => {
    const { db } = await taoDbTest();
    const kh = await themKhach(db, 'Anh Minh');
    const vaiId = await themVai(db, {
      ten: 'Da bò',
      mau: 'Nâu',
      loai: 'DA',
      coChieu: false,
      khoMacDinhCm: 140,
      donGia: 200000,
      haoHutPct: 5,
      duPhongCm: 0,
    });
    const donId = await taoDonHang(db, { khachHangId: kh, vaiId, khoCm: 140, kCm: 2, haoHutPct: 5, duPhongCm: 0 });
    await luuHangMuc(db, donId, [{ loai: 'GOI', ten: 'Gối cũ', soLuong: 2, dai: 50, rong: 40 }]);

    await expect(
      luuHangMuc(db, donId, [
        { loai: 'GOI', ten: 'Gối mới', soLuong: 1, dai: 50, rong: 40 },
        { loai: 'L', ten: 'Văng L lỗi', soLuong: 1, a: 200, b: 200, c: 60, f: 250, cao: 15 },
      ]),
    ).rejects.toThrow();

    const chiTiet = await getDonHang(db, donId);
    expect(chiTiet?.hangMuc).toHaveLength(1);
    expect(chiTiet?.hangMuc[0].ten).toBe('Gối cũ');
  });

  it('saveSnapshot bất biến khi sửa vải/đơn và xóa đơn sẽ cascade xóa hạng mục + lần tính', async () => {
    const { db, raw } = await taoDbTest();
    const kh = await themKhach(db, 'Chị Lan');
    const vaiId = await themVai(db, {
      ten: 'Nỉ Hàn',
      mau: 'Kem',
      loai: 'VAI',
      coChieu: true,
      khoMacDinhCm: 145,
      donGia: 120000,
      haoHutPct: 0,
      duPhongCm: 0,
    });
    const donId = await taoDonHang(db, { khachHangId: kh, vaiId, khoCm: 145, kCm: 2, haoHutPct: 0, duPhongCm: 0 });
    await luuHangMuc(db, donId, [{ loai: 'HOP', ten: 'Đệm chính', soLuong: 1, dai: 180, rong: 60, cao: 15 }]);

    const snapId = await saveSnapshot(db, donId);

    // Sửa giá vải & tên vải sau khi đã chụp
    await suaVai(db, vaiId, {
      ten: 'Nỉ Đổi Tên',
      mau: 'Đen',
      loai: 'VAI',
      coChieu: true,
      khoMacDinhCm: 145,
      donGia: 999000,
      haoHutPct: 0,
      duPhongCm: 0,
    });

    const snap = await getLanTinh(db, snapId);
    expect(snap?.vaiTen).toBe('Nỉ Hàn');
    expect(snap?.vaiMau).toBe('Kem');
    expect(snap?.donGia).toBe(120000);
    expect(snap?.metCanMua).toBe(2.2);
    expect(snap?.thanhTien).toBe(264000);
    expect(snap?.chiTiet.hangMuc).toHaveLength(1);

    expect(await listLanTinh(db, donId)).toHaveLength(1);

    // Xóa đơn => xóa luôn hang_muc & lan_tinh
    await xoaDonHang(db, donId);
    expect((raw.prepare('SELECT COUNT(*) c FROM hang_muc').get() as { c: number }).c).toBe(0);
    expect((raw.prepare('SELECT COUNT(*) c FROM lan_tinh').get() as { c: number }).c).toBe(0);
  });

  it('dungLaiLanTinh nạp lại thông số và hạng mục vào đơn gốc mà không sửa bản chụp cũ (FR-LS-03)', async () => {
    const { db } = await taoDbTest();
    const kh = await themKhach(db, 'Anh Bình');
    const vaiId = await themVai(db, {
      ten: 'Bố thô',
      mau: 'Ghi',
      loai: 'VAI',
      coChieu: false,
      khoMacDinhCm: 145,
      donGia: 100000,
      haoHutPct: 5,
      duPhongCm: 10,
    });
    const donId = await taoDonHang(db, {
      khachHangId: kh,
      vaiId,
      khoCm: 145,
      kCm: 2,
      haoHutPct: 5,
      duPhongCm: 10,
    });
    await luuHangMuc(db, donId, [
      { loai: 'HOP', ten: 'Văng 1', soLuong: 1, dai: 180, rong: 60, cao: 15 },
      { loai: 'GOI', ten: 'Gối tựa', soLuong: 2, dai: 50, rong: 40 },
    ]);

    const snap1Id = await saveSnapshot(db, donId);
    const snap1Truoc = await getLanTinh(db, snap1Id);

    // Chỉnh sửa đơn sang thông số & hạng mục khác
    await suaDonHang(db, donId, {
      khachHangId: kh,
      vaiId,
      khoCm: 160,
      kCm: 3,
      haoHutPct: 8,
      duPhongCm: 0,
    });
    await luuHangMuc(db, donId, [
      { loai: 'L', ten: 'Văng L mới', soLuong: 1, a: 250, b: 200, c: 60, f: 60, cao: 15 },
    ]);

    // Dùng lại bản chụp 1
    const returnedDonId = await dungLaiLanTinh(db, snap1Id);
    expect(returnedDonId).toBe(donId);

    const donSau = await getDonHang(db, donId);
    expect(donSau?.khoCm).toBe(145);
    expect(donSau?.kCm).toBe(2);
    expect(donSau?.haoHutPct).toBe(5);
    expect(donSau?.duPhongCm).toBe(10);
    expect(donSau?.hangMuc).toHaveLength(2);
    expect(donSau?.hangMuc[0].ten).toBe('Văng 1');
    expect(donSau?.hangMuc[1].ten).toBe('Gối tựa');

    // Bản chụp cũ hoàn toàn bất biến
    const snap1Sau = await getLanTinh(db, snap1Id);
    expect(snap1Sau).toEqual(snap1Truoc);
  });
});

