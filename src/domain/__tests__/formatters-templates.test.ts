import { buildZaloSlip, formatMeters, parseVietnameseDecimal } from '../formatters';
import { MO_TA_MAU, taoTuMau, TEN_MAU, tinhGoiYChieuDai } from '../templates';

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

  it('phiếu Zalo đúng 2 dòng (không còn trường màu vải)', () => {
    const s = buildZaloSlip('Vải nhung', 4.6);
    expect(s).toBe('Vải: Vải nhung\nCần mua: 4,6 m');
    expect(s.split('\n')).toHaveLength(2);
  });
});

describe('templates', () => {
  it('BO_GOC ("Bộ góc") gồm 6 hạng mục; Tựa góc = cạnh F', () => {
    expect(TEN_MAU.BO_GOC).toBe('Bộ góc');
    expect(MO_TA_MAU.BO_GOC).toContain('Bộ góc');
    expect(MO_TA_MAU.BO_GOC).toContain('cạnh F');
    const m = taoTuMau('BO_GOC');
    expect(m.map((x) => x.ten)).toEqual(['Góc L', 'Văng chữ nhật', 'Tựa góc', 'Tựa văng', 'Đôn', 'Gối']);
    expect(m.find((x) => x.ten === 'Tựa góc')?.goiYDaiBangCanhF).toBe(true);
  });

  it('BO_ROI gồm 6 hạng mục; Tựa ngắn và Tựa dài tự gợi ý theo văng tương ứng', () => {
    const m = taoTuMau('BO_ROI');
    expect(m.find((x) => x.ten === 'Văng chữ nhật ngắn')?.soLuong).toBe(2);
    expect(m.find((x) => x.ten === 'Văng chữ nhật dài')?.soLuong).toBe(3);
    expect(m.find((x) => x.ten === 'Tựa ngắn')?.goiYDaiTheo).toEqual({ nguonTen: 'Văng chữ nhật ngắn', chia: 1 });
    expect(m.find((x) => x.ten === 'Tựa dài')?.goiYDaiTheo).toEqual({ nguonTen: 'Văng chữ nhật dài', chia: 1 });
    expect(m).toHaveLength(6);
  });

  it('tinhGoiYChieuDai chia và làm tròn 1 chữ số thập phân', () => {
    expect(tinhGoiYChieuDai(180, 3)).toBe(60);
    expect(tinhGoiYChieuDai(200, 3)).toBe(66.7);
    expect(tinhGoiYChieuDai(150, 2)).toBe(75);
  });

  it('taoTuMau trả bản sao', () => {
    taoTuMau('BO_ROI')[0].soLuong = 99;
    expect(taoTuMau('BO_ROI')[0].soLuong).toBe(2);
  });
});
