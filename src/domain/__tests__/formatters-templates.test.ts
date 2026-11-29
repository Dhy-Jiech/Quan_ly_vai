import { formatMeters, parseVietnameseDecimal } from '../formatters';
import { buildZaloSlip, taoTuMau } from '../templates';

describe('formatters', () => {
  it('parseVietnameseDecimal chấp nhận , và .', () => {
    expect(parseVietnameseDecimal('4,6')).toBe(4.6);
    expect(parseVietnameseDecimal('4.6')).toBe(4.6);
    expect(parseVietnameseDecimal(' 12 ')).toBe(12);
    expect(parseVietnameseDecimal('abc')).toBeNull();
    expect(parseVietnameseDecimal('')).toBeNull();
    expect(parseVietnameseDecimal('1,2,3')).toBeNull();
  });

  it('formatMeters luôn dùng dấu phẩy', () => {
    expect(formatMeters(4.5)).toBe('4,5 m');
    expect(formatMeters(3)).toBe('3,0 m');
    expect(formatMeters(2.12855, 4)).toBe('2,1286 m');
  });
});

describe('templates', () => {
  it('BO_LIEN gồm 5 hạng mục, tựa gợi ý dài = F', () => {
    const m = taoTuMau('BO_LIEN');
    expect(m.map((x) => x.ten)).toEqual(['Văng L', 'Văng chữ nhật dài', 'Tựa', 'Đôn', 'Gối']);
    expect(m.find((x) => x.ten === 'Tựa')?.goiYDaiBangCanhF).toBe(true);
  });

  it('BO_ROI: văng ngắn SL 2, văng dài SL 3', () => {
    const m = taoTuMau('BO_ROI');
    expect(m.find((x) => x.ten === 'Văng chữ nhật ngắn')?.soLuong).toBe(2);
    expect(m.find((x) => x.ten === 'Văng chữ nhật dài')?.soLuong).toBe(3);
    expect(m).toHaveLength(5);
  });

  it('taoTuMau trả bản sao', () => {
    taoTuMau('BO_ROI')[0].soLuong = 99;
    expect(taoTuMau('BO_ROI')[0].soLuong).toBe(2);
  });

  it('phiếu Zalo đúng 2 dòng', () => {
    const s = buildZaloSlip('Vải nhung', 'xám', 4.6);
    expect(s).toBe('Vải: Vải nhung, màu xám\nCần mua: 4,6 m');
    expect(s.split('\n')).toHaveLength(2);
  });
});

