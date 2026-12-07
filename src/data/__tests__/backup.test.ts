import { exportBackupJson, parseBackup, restoreBackup } from '../backup';
import { getCaiDat, KHOA_LAST_BACKUP, setCaiDat } from '../repositories/caiDatRepo';
import { taoDbTest } from './testDb';

async function seed(raw: import('node:sqlite').DatabaseSync) {
  raw.exec(`
    INSERT INTO khach_hang(id,ten,tao_luc) VALUES (1,'Anh Ba','t');
    INSERT INTO vai(id,ten,mau,loai,kho_mac_dinh_cm,don_gia,anh_uri,tao_luc,sua_luc) VALUES (1,'Nhung','','VAI',145,120000,'file:///a.jpg','t','t');
    INSERT INTO don_hang(id,khach_hang_id,vai_id,ten_don,kho_cm,tao_luc,sua_luc) VALUES (1,1,1,'Bộ góc phòng khách',145,'t','t');
    INSERT INTO hang_muc(id,don_hang_id,loai,ten,so_luong,dai,rong,cao) VALUES (1,1,'HOP','Văng',1,180,60,15);
    INSERT INTO lan_tinh(id,don_hang_id,tinh_luc,vai_ten,vai_mau,don_gia,kho_cm,k_cm,hao_hut_pct,du_phong_cm,tong_dien_tich_cm2,met_tho,met_can_mua,thanh_tien,chi_tiet_json)
      VALUES (1,1,'t','Nhung','',120000,145,2,5,0,30864,2.1286,2.3,276000,'{}');
    INSERT INTO cai_dat(khoa,gia_tri) VALUES ('khac','x');
  `);
}

const dem = (raw: import('node:sqlite').DatabaseSync, b: string) =>
  (raw.prepare(`SELECT COUNT(*) c FROM ${b}`).get() as { c: number }).c;

describe('backup', () => {
  it('xuất → nhập sang DB mới giữ nguyên dữ liệu; ghi last_backup_at', async () => {
    const src = await taoDbTest();
    await seed(src.raw);
    const { json, fileName, exportedAt } = await exportBackupJson(src.db, new Date(2026, 10, 30, 6, 5));
    expect(fileName).toBe('sao-luu-vai-20261130-0605.json');
    expect(await getCaiDat(src.db, KHOA_LAST_BACKUP)).toBe(exportedAt);
    expect(JSON.parse(json).tables.cai_dat).toEqual([{ khoa: 'khac', gia_tri: 'x' }]); // không chứa last_backup_at

    const parsed = parseBackup(json);
    expect(parsed.tomTat).toMatchObject({ soDon: 1, soVai: 1, soKhach: 1 });

    const dst = await taoDbTest();
    await dst.db.runAsync('INSERT INTO khach_hang(ten,tao_luc) VALUES (?,?)', ['Cũ', 't']);
    await setCaiDat(dst.db, KHOA_LAST_BACKUP, 'giu-lai');
    await restoreBackup(dst.db, parsed);
    expect(dem(dst.raw, 'khach_hang')).toBe(1);
    expect(dem(dst.raw, 'hang_muc')).toBe(1);
    expect(dem(dst.raw, 'lan_tinh')).toBe(1);
    expect(dst.raw.prepare('SELECT ten FROM khach_hang').get()).toEqual({ ten: 'Anh Ba' });
    expect(await getCaiDat(dst.db, KHOA_LAST_BACKUP)).toBe('giu-lai');
    expect(await getCaiDat(dst.db, 'khac')).toBe('x');
  });

  it('lỗi giữa chừng → rollback, dữ liệu cũ nguyên vẹn', async () => {
    const src = await taoDbTest();
    await seed(src.raw);
    const { json } = await exportBackupJson(src.db);
    const hong = JSON.parse(json);
    hong.tables.hang_muc[0].dai = -5; // vi phạm CHECK, xảy ra sau khi đã xóa & nhập các bảng trước
    const parsed = parseBackup(JSON.stringify(hong));

    const dst = await taoDbTest();
    await dst.db.runAsync('INSERT INTO khach_hang(ten,tao_luc) VALUES (?,?)', ['Giữ lại', 't']);
    await expect(restoreBackup(dst.db, parsed)).rejects.toThrow('dữ liệu cũ được giữ nguyên');
    expect(dst.raw.prepare('SELECT ten FROM khach_hang').all()).toEqual([{ ten: 'Giữ lại' }]);
    expect(dem(dst.raw, 'don_hang')).toBe(0);
  });

  it('khoá ngoại sai → rollback', async () => {
    const src = await taoDbTest();
    await seed(src.raw);
    const hong = JSON.parse((await exportBackupJson(src.db)).json);
    hong.tables.don_hang[0].vai_id = 999;
    const dst = await taoDbTest();
    await dst.db.runAsync('INSERT INTO khach_hang(ten,tao_luc) VALUES (?,?)', ['Giữ lại', 't']);
    await expect(restoreBackup(dst.db, parseBackup(JSON.stringify(hong)))).rejects.toThrow();
    expect(dem(dst.raw, 'khach_hang')).toBe(1);
  });

  it('parseBackup từ chối file sai', () => {
    expect(() => parseBackup('không phải json')).toThrow('JSON');
    expect(() => parseBackup('{"a":1}')).toThrow('không phải file sao lưu');
    expect(() => parseBackup(JSON.stringify({ app: 'quan-ly-vai', formatVersion: 99, schemaVersion: 1, tables: {} }))).toThrow('mới hơn');
    expect(() => parseBackup(JSON.stringify({ app: 'quan-ly-vai', formatVersion: 1, schemaVersion: 99, tables: {} }))).toThrow('mới hơn');
    expect(() => parseBackup(JSON.stringify({ app: 'quan-ly-vai', formatVersion: 1, schemaVersion: 1, tables: {} }))).toThrow('thiếu bảng');
  });

  it('parseBackup phát hiện thiếu cột', async () => {
    const src = await taoDbTest();
    await seed(src.raw);
    const hong = JSON.parse((await exportBackupJson(src.db)).json);
    delete hong.tables.vai[0].don_gia;
    expect(() => parseBackup(JSON.stringify(hong))).toThrow('thiếu cột "don_gia"');
  });

  it('nhập file sao lưu schemaVersion 1 tự gán ten_don="" và anh_uri=""', async () => {
    const src = await taoDbTest();
    await seed(src.raw);
    const v2 = JSON.parse((await exportBackupJson(src.db)).json);
    expect(v2.schemaVersion).toBe(3);
    expect(v2.tables.don_hang[0].ten_don).toBe('Bộ góc phòng khách');
    expect(v2.tables.vai[0].anh_uri).toBe('file:///a.jpg');

    // Giả lập file sao lưu v1 không có ten_don và anh_uri
    v2.schemaVersion = 1;
    delete v2.tables.don_hang[0].ten_don;
    delete v2.tables.vai[0].anh_uri;

    const dst = await taoDbTest();
    await restoreBackup(dst.db, parseBackup(JSON.stringify(v2)));
    const don = { ...(dst.raw.prepare('SELECT ten_don FROM don_hang WHERE id = 1').get() as Record<string, unknown>) };
    const vai = { ...(dst.raw.prepare('SELECT anh_uri FROM vai WHERE id = 1').get() as Record<string, unknown>) };
    expect(don).toEqual({ ten_don: '' });
    expect(vai).toEqual({ anh_uri: '' });
  });
});

