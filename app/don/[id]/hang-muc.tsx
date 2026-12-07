import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { getDb } from '../../../src/data/db';
import { thongBaoLoi } from '../../../src/data/errors';
import { getDonHang, luuHangMuc, type DonHangChiTiet } from '../../../src/data/repositories/donHangRepo';
import { tinhDon } from '../../../src/domain/calculator';
import { formatMeters, formatSo, parseVietnameseDecimal } from '../../../src/domain/formatters';
import { taoTuMau, tinhGoiYChieuDai, type GoiYChieuDai, type MaMau } from '../../../src/domain/templates';
import type { HangMuc, LoaiHangMuc } from '../../../src/domain/types';
import { kiemTraHangMuc } from '../../../src/domain/validators';
import { Banner } from '../../../src/ui/components/Banner';
import { ConfirmDialog } from '../../../src/ui/components/ConfirmDialog';
import { DecimalInput } from '../../../src/ui/components/DecimalInput';
import { FormModal } from '../../../src/ui/components/FormModal';
import { GoiDiagram } from '../../../src/ui/components/GoiDiagram';
import { HopDiagram } from '../../../src/ui/components/HopDiagram';
import { PrimaryButton } from '../../../src/ui/components/PrimaryButton';
import { SecondaryButton } from '../../../src/ui/components/SecondaryButton';
import { SwitchRow } from '../../../src/ui/components/SwitchRow';
import { TextField } from '../../../src/ui/components/TextField';
import { VangLDiagram } from '../../../src/ui/components/VangLDiagram';
import { colors, fontSize, kichThuoc } from '../../../src/ui/theme';

interface HangMucNhap {
  key: string;
  loai: LoaiHangMuc;
  ten: string;
  soLuong: number;
  bat: boolean;
  // HOP / GOI
  dai: string;
  rong: string;
  cao: string;
  // L
  a: string;
  b: string;
  c: string;
  f: string;
  nhapDu6Canh: boolean;
  d: string;
  e: string;
  // Gợi ý bộ góc / bộ rời
  goiYDaiBangCanhF?: boolean;
  goiYDaiTheo?: GoiYChieuDai;
  daSuaDaiThuCong?: boolean;
}

const LOAI_LE: { ten: string; loai: LoaiHangMuc }[] = [
  { ten: 'Văng chữ nhật', loai: 'HOP' },
  { ten: 'Văng L', loai: 'L' },
  { ten: 'Đôn', loai: 'HOP' },
  { ten: 'Tựa', loai: 'HOP' },
  { ten: 'Hộp đệm', loai: 'HOP' },
  { ten: 'Gối', loai: 'GOI' },
];

function taoKey(seq: { current: number }): string {
  seq.current += 1;
  return `hm_${seq.current}`;
}

function tuHangMucDb(h: HangMuc, key: string): HangMucNhap {
  if (h.loai === 'HOP') {
    return {
      key,
      loai: 'HOP',
      ten: h.ten,
      soLuong: h.soLuong,
      bat: true,
      dai: formatSo(h.dai),
      rong: formatSo(h.rong),
      cao: formatSo(h.cao),
      a: '',
      b: '',
      c: '',
      f: '',
      nhapDu6Canh: false,
      d: '',
      e: '',
    };
  }
  if (h.loai === 'L') {
    return {
      key,
      loai: 'L',
      ten: h.ten,
      soLuong: h.soLuong,
      bat: true,
      dai: '',
      rong: '',
      cao: formatSo(h.cao),
      a: formatSo(h.a),
      b: formatSo(h.b),
      c: formatSo(h.c),
      f: formatSo(h.f),
      nhapDu6Canh: false,
      d: '',
      e: '',
    };
  }
  return {
    key,
    loai: 'GOI',
    ten: h.ten,
    soLuong: h.soLuong,
    bat: true,
    dai: formatSo(h.dai),
    rong: formatSo(h.rong),
    cao: '',
    a: '',
    b: '',
    c: '',
    f: '',
    nhapDu6Canh: false,
    d: '',
    e: '',
  };
}

function chuyenSangDomain(item: HangMucNhap): { hangMuc: HangMuc | null; loi: string[] } {
  const num = (s: string) => parseVietnameseDecimal(s) ?? NaN;
  if (item.loai === 'HOP') {
    const hm: HangMuc = {
      loai: 'HOP',
      ten: item.ten,
      soLuong: item.soLuong,
      dai: num(item.dai),
      rong: num(item.rong),
      cao: num(item.cao),
    };
    const errs = kiemTraHangMuc(hm);
    return { hangMuc: errs.length === 0 ? hm : null, loi: errs };
  }
  if (item.loai === 'L') {
    const hm: HangMuc = {
      loai: 'L',
      ten: item.ten,
      soLuong: item.soLuong,
      a: num(item.a),
      b: num(item.b),
      c: num(item.c),
      f: num(item.f),
      cao: num(item.cao),
      nhapDu6Canh: item.nhapDu6Canh,
      d: item.nhapDu6Canh ? num(item.d) : undefined,
      e: item.nhapDu6Canh ? num(item.e) : undefined,
    };
    const errs = kiemTraHangMuc(hm);
    return { hangMuc: errs.length === 0 ? hm : null, loi: errs };
  }
  const hm: HangMuc = {
    loai: 'GOI',
    ten: item.ten,
    soLuong: item.soLuong,
    dai: num(item.dai),
    rong: num(item.rong),
  };
  const errs = kiemTraHangMuc(hm);
  return { hangMuc: errs.length === 0 ? hm : null, loi: errs };
}

function laTua(item: HangMucNhap): boolean {
  return item.loai === 'HOP' && item.ten.trim().toLowerCase().startsWith('tựa');
}

function laGoi(item: HangMucNhap): boolean {
  return item.loai === 'GOI';
}

export default function HangMucScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const donId = Number(id);
  const keySeq = useRef(0);

  const [don, setDon] = useState<DonHangChiTiet | null>(null);
  const [items, setItems] = useState<HangMucNhap[]>([]);
  const [loiChung, setLoiChung] = useState<string | null>(null);
  const [hienLoiChiTiet, setHienLoiChiTiet] = useState(false);
  const [dangLuu, setDangLuu] = useState(false);
  const [moThemLe, setMoThemLe] = useState(false);
  const [mauChoXacNhan, setMauChoXacNhan] = useState<MaMau | null>(null);

  const taiDon = useCallback(async () => {
    if (!Number.isInteger(donId) || donId <= 0) {
      setLoiChung('Mã đơn hàng không hợp lệ');
      return;
    }
    try {
      const data = await getDonHang(await getDb(), donId);
      if (!data) {
        setLoiChung('Không tìm thấy đơn hàng');
        return;
      }
      setDon(data);
      setItems(data.hangMuc.map((h) => tuHangMucDb(h, taoKey(keySeq))));
      setLoiChung(null);
    } catch (e) {
      setLoiChung(thongBaoLoi(e));
    }
  }, [donId]);

  useEffect(() => {
    void taiDon();
  }, [taiDon]);

  const apDungMau = (ma: MaMau) => {
    const mau = taoTuMau(ma);
    const moi: HangMucNhap[] = mau.map((m) => ({
      key: taoKey(keySeq),
      loai: m.loai,
      ten: m.ten,
      soLuong: m.soLuong,
      bat: true,
      dai: '',
      rong: '',
      cao: '',
      a: '',
      b: '',
      c: '',
      f: '',
      nhapDu6Canh: false,
      d: '',
      e: '',
      goiYDaiBangCanhF: m.goiYDaiBangCanhF,
      goiYDaiTheo: m.goiYDaiTheo,
      daSuaDaiThuCong: false,
    }));
    setItems(moi);
    setHienLoiChiTiet(false);
    setMauChoXacNhan(null);
  };

  const onChonMau = (ma: MaMau) => {
    if (items.length > 0) {
      setMauChoXacNhan(ma);
    } else {
      apDungMau(ma);
    }
  };

  const themHangMucLe = (ten: string, loai: LoaiHangMuc) => {
    setItems((prev) => [
      ...prev,
      {
        key: taoKey(keySeq),
        loai,
        ten,
        soLuong: 1,
        bat: true,
        dai: '',
        rong: '',
        cao: '',
        a: '',
        b: '',
        c: '',
        f: '',
        nhapDu6Canh: false,
        d: '',
        e: '',
      },
    ]);
    setMoThemLe(false);
  };

  const capNhatItem = (key: string, patch: Partial<HangMucNhap>) => {
    setItems((prev) => {
      const next = prev.map((it) => (it.key === key ? { ...it, ...patch } : it));
      // Nếu đang gõ cạnh F của Góc L → tự động gợi ý chiều dài Tựa góc (chưa sửa thủ công)
      if (patch.f !== undefined) {
        const changed = next.find((it) => it.key === key);
        if (changed?.loai === 'L') {
          const fVal = parseVietnameseDecimal(patch.f);
          if (fVal != null && fVal > 0) {
            return next.map((it) =>
              it.goiYDaiBangCanhF && !it.daSuaDaiThuCong ? { ...it, dai: patch.f ?? '' } : it,
            );
          }
        }
      }
      // Nếu đang gõ chiều dài của Văng nguồn → tự động tính chiều dài Tựa tương ứng (chia 2 hoặc chia 3)
      if (patch.dai !== undefined) {
        const changed = next.find((it) => it.key === key);
        if (changed?.loai === 'HOP') {
          const daiVal = parseVietnameseDecimal(patch.dai);
          if (daiVal != null && daiVal > 0) {
            return next.map((it) =>
              it.goiYDaiTheo && it.goiYDaiTheo.nguonTen.trim() === changed.ten.trim() && !it.daSuaDaiThuCong
                ? { ...it, dai: formatSo(tinhGoiYChieuDai(daiVal, it.goiYDaiTheo.chia)) }
                : it,
            );
          }
        }
      }
      return next;
    });
  };

  const nhanBanItem = (key: string) => {
    setItems((prev) => {
      const idx = prev.findIndex((it) => it.key === key);
      if (idx < 0) return prev;
      const copy: HangMucNhap = { ...prev[idx], key: taoKey(keySeq) };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  };

  const xoaItem = (key: string) => {
    setItems((prev) => prev.filter((it) => it.key !== key));
  };

  const diChuyenItem = (key: string, huong: -1 | 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((it) => it.key === key);
      const target = idx + huong;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  // Bật / tắt nhanh Tựa và Gối
  const coTuaBat = useMemo(() => items.some((it) => laTua(it) && it.bat), [items]);
  const coGoiBat = useMemo(() => items.some((it) => laGoi(it) && it.bat), [items]);

  const toggleNhanh = (nhom: 'TUA' | 'GOI') => {
    const match = nhom === 'TUA' ? laTua : laGoi;
    setItems((prev) => {
      const daCo = prev.some(match);
      if (!daCo) {
        return [
          ...prev,
          {
            key: taoKey(keySeq),
            loai: nhom === 'TUA' ? 'HOP' : 'GOI',
            ten: nhom === 'TUA' ? 'Tựa' : 'Gối',
            soLuong: 1,
            bat: true,
            dai: '',
            rong: '',
            cao: '',
            a: '',
            b: '',
            c: '',
            f: '',
            nhapDu6Canh: false,
            d: '',
            e: '',
          },
        ];
      }
      const dangBat = prev.some((it) => match(it) && it.bat);
      return prev.map((it) => (match(it) ? { ...it, bat: !dangBat } : it));
    });
  };

  const activeItems = useMemo(() => items.filter((it) => it.bat), [items]);

  const ketQuaKiemTra = useMemo(() => {
    const mapLoi = new Map<string, string[]>();
    const hopLe: HangMuc[] = [];
    for (const it of activeItems) {
      const { hangMuc, loi } = chuyenSangDomain(it);
      if (loi.length > 0) mapLoi.set(it.key, loi);
      if (hangMuc) hopLe.push(hangMuc);
    }
    let tamTinhMet: number | null = null;
    if (don && hopLe.length > 0) {
      try {
        const kq = tinhDon({
          hangMuc: hopLe,
          khoCm: don.khoCm,
          kCm: don.kCm,
          haoHutPct: don.haoHutPct,
          duPhongCm: don.duPhongCm,
          donGia: don.donGia,
        });
        tamTinhMet = kq.metCanMua;
      } catch {
        tamTinhMet = null;
      }
    }
    return { mapLoi, hopLe, tatCaHopLe: activeItems.length > 0 && mapLoi.size === 0, tamTinhMet };
  }, [activeItems, don]);

  const onXemKetQua = async () => {
    setHienLoiChiTiet(true);
    if (!don) return;
    if (activeItems.length === 0) {
      setLoiChung('Vui lòng thêm ít nhất 1 hạng mục trước khi tính vải');
      return;
    }
    if (!ketQuaKiemTra.tatCaHopLe) {
      setLoiChung('Vui lòng sửa các số đo chưa hợp lệ (được tô đỏ bên trên)');
      return;
    }

    setDangLuu(true);
    setLoiChung(null);
    try {
      await luuHangMuc(await getDb(), don.id, ketQuaKiemTra.hopLe);
      router.push(`/don/${don.id}/ket-qua`);
    } catch (e) {
      setLoiChung(thongBaoLoi(e));
    } finally {
      setDangLuu(false);
    }
  };

  const nhanNutKetQua =
    ketQuaKiemTra.tamTinhMet != null
      ? `Xem kết quả tính (tạm tính: ${formatMeters(ketQuaKiemTra.tamTinhMet)}) →`
      : 'Xem kết quả tính →';

  const tieuDeDon = don ? don.tenDon.trim() || don.tenKhach : '';

  return (
    <KeyboardAvoidingView style={styles.nen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: tieuDeDon ? `Hạng mục · ${tieuDeDon}` : 'Hạng mục' }} />

      {don ? (
        <View style={styles.thanhDon}>
          <View style={styles.cotThongTinDon}>
            <Text style={styles.tenDon} numberOfLines={1}>
              {don.tenVai} · Khổ {formatSo(don.khoCm)} cm
            </Text>
            <Text style={styles.phuDon}>
              k = {formatSo(don.kCm)} cm · Hao {formatSo(don.haoHutPct)}% · DP {formatSo(don.duPhongCm)} cm
            </Text>
          </View>
          <Pressable
            onPress={() => router.push(`/don/form?id=${don.id}`)}
            style={styles.nutSuaDon}
            accessibilityRole="button"
          >
            <Text style={styles.chuSuaDon}>Sửa đơn</Text>
          </Pressable>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.noiDung} keyboardShouldPersistTaps="handled">
        {/* Thanh chip chọn mẫu / thêm lẻ */}
        <View style={styles.hangChip}>
          <Pressable onPress={() => onChonMau('BO_GOC')} style={styles.chipMau} accessibilityRole="button">
            <Text style={styles.chuChipMau}>Mẫu Bộ góc</Text>
          </Pressable>
          <Pressable onPress={() => onChonMau('BO_ROI')} style={styles.chipMau} accessibilityRole="button">
            <Text style={styles.chuChipMau}>Mẫu Bộ rời</Text>
          </Pressable>
          <Pressable onPress={() => setMoThemLe(true)} style={[styles.chipMau, styles.chipThemLe]} accessibilityRole="button">
            <Text style={styles.chuChipThemLe}>+ Thêm lẻ</Text>
          </Pressable>
        </View>

        {/* Bật / tắt nhanh Tựa và Gối */}
        <View style={styles.hangBatNhanh}>
          <Pressable
            onPress={() => toggleNhanh('TUA')}
            style={[styles.chipBat, coTuaBat && styles.chipBatOn]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: coTuaBat }}
          >
            <Text style={[styles.chuChipBat, coTuaBat && styles.chuChipBatOn]}>
              {coTuaBat ? '✓ Có Tựa' : '+ Bật Tựa'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => toggleNhanh('GOI')}
            style={[styles.chipBat, coGoiBat && styles.chipBatOn]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: coGoiBat }}
          >
            <Text style={[styles.chuChipBat, coGoiBat && styles.chuChipBatOn]}>
              {coGoiBat ? '✓ Có Gối' : '+ Bật Gối'}
            </Text>
          </Pressable>
        </View>

        {loiChung ? <Banner loai="loi" noiDung={loiChung} /> : null}

        {activeItems.length === 0 ? (
          <View style={styles.trong}>
            <Text style={styles.chuTrong}>
              Chưa có hạng mục nào. Chọn "Mẫu Bộ góc", "Mẫu Bộ rời" hoặc "+ Thêm lẻ" ở trên.
            </Text>
          </View>
        ) : (
          activeItems.map((item, idx) => {
            const errs = ketQuaKiemTra.mapLoi.get(item.key) ?? [];
            const aNum = parseVietnameseDecimal(item.a);
            const bNum = parseVietnameseDecimal(item.b);
            const cNum = parseVietnameseDecimal(item.c);
            const fNum = parseVietnameseDecimal(item.f);
            const dSuy = aNum != null && fNum != null ? aNum - fNum : null;
            const eSuy = bNum != null && cNum != null ? bNum - cNum : null;
            const dHienThi = item.nhapDu6Canh
              ? item.d
              : dSuy != null && dSuy > 0
                ? formatSo(dSuy)
                : '';
            const eHienThi = item.nhapDu6Canh
              ? item.e
              : eSuy != null && eSuy > 0
                ? formatSo(eSuy)
                : '';

            return (
              <View key={item.key} style={[styles.the, hienLoiChiTiet && errs.length > 0 && styles.theLoi]}>
                <View style={styles.dauThe}>
                  <Text style={styles.nhanLoai}>
                    #{idx + 1} · {item.loai === 'L' ? 'VĂNG L' : item.loai === 'GOI' ? 'GỐI' : 'HỘP'}
                  </Text>
                  <View style={styles.soLuongWrap}>
                    <Pressable
                      onPress={() => capNhatItem(item.key, { soLuong: Math.max(1, item.soLuong - 1) })}
                      style={styles.nutSoLuong}
                      accessibilityRole="button"
                      accessibilityLabel="Giảm số lượng"
                    >
                      <Text style={styles.chuSoLuong}>−</Text>
                    </Pressable>
                    <Text style={styles.giaTriSoLuong}>{item.soLuong}</Text>
                    <Pressable
                      onPress={() => capNhatItem(item.key, { soLuong: item.soLuong + 1 })}
                      style={styles.nutSoLuong}
                      accessibilityRole="button"
                      accessibilityLabel="Tăng số lượng"
                    >
                      <Text style={styles.chuSoLuong}>+</Text>
                    </Pressable>
                  </View>
                </View>

                <TextField
                  nhan="Tên hạng mục"
                  value={item.ten}
                  onChangeText={(t) => capNhatItem(item.key, { ten: t })}
                />

                {item.loai === 'HOP' ? (
                  <>
                    <HopDiagram dai={item.dai} rong={item.rong} cao={item.cao} />
                    <View style={styles.luoi3}>
                      <View style={styles.cot}>
                        <DecimalInput
                          nhan="Dài"
                          donVi="cm"
                          value={item.dai}
                          onChangeText={(t) => capNhatItem(item.key, { dai: t, daSuaDaiThuCong: true })}
                        />
                      </View>
                      <View style={styles.cot}>
                        <DecimalInput
                          nhan="Rộng"
                          donVi="cm"
                          value={item.rong}
                          onChangeText={(t) => capNhatItem(item.key, { rong: t })}
                        />
                      </View>
                      <View style={styles.cot}>
                        <DecimalInput
                          nhan="Cao"
                          donVi="cm"
                          value={item.cao}
                          onChangeText={(t) => capNhatItem(item.key, { cao: t })}
                        />
                      </View>
                    </View>
                    {item.goiYDaiBangCanhF ? (
                      <Text style={styles.ghiChuNho}>
                        Gợi ý: chiều dài Tựa góc tự lấy bằng cạnh F của Góc L (có thể sửa tự do).
                      </Text>
                    ) : null}
                    {item.goiYDaiTheo ? (
                      <Text style={styles.ghiChuNho}>
                        Gợi ý: chiều dài tự tính = Dài &quot;{item.goiYDaiTheo.nguonTen}&quot; ÷ {item.goiYDaiTheo.chia} (có thể sửa tự do).
                      </Text>
                    ) : null}
                  </>
                ) : null}

                {item.loai === 'L' ? (
                  <>
                    <VangLDiagram
                      a={item.a}
                      b={item.b}
                      c={item.c}
                      d={dHienThi}
                      e={eHienThi}
                      f={item.f}
                    />
                    <View style={styles.luoi2}>
                      <View style={styles.cot}>
                        <DecimalInput nhan="Cạnh A" donVi="cm" value={item.a} onChangeText={(t) => capNhatItem(item.key, { a: t })} />
                      </View>
                      <View style={styles.cot}>
                        <DecimalInput nhan="Cạnh B" donVi="cm" value={item.b} onChangeText={(t) => capNhatItem(item.key, { b: t })} />
                      </View>
                    </View>
                    <View style={styles.luoi2}>
                      <View style={styles.cot}>
                        <DecimalInput nhan="Cạnh C" donVi="cm" value={item.c} onChangeText={(t) => capNhatItem(item.key, { c: t })} />
                      </View>
                      <View style={styles.cot}>
                        <DecimalInput nhan="Cạnh F" donVi="cm" value={item.f} onChangeText={(t) => capNhatItem(item.key, { f: t })} />
                      </View>
                    </View>
                    <DecimalInput nhan="Cao h" donVi="cm" value={item.cao} onChangeText={(t) => capNhatItem(item.key, { cao: t })} />

                    {!item.nhapDu6Canh ? (
                      <View style={styles.hopSuyRa}>
                        <Text style={styles.chuSuyRa}>
                          D = A − F = {dSuy != null ? `${formatSo(dSuy)} cm` : '—'}   ·   E = B − C ={' '}
                          {eSuy != null ? `${formatSo(eSuy)} cm` : '—'}
                        </Text>
                      </View>
                    ) : null}

                    <SwitchRow
                      nhan="Nhập đủ 6 cạnh (đối chiếu)"
                      value={item.nhapDu6Canh}
                      onChange={(v) =>
                        capNhatItem(item.key, {
                          nhapDu6Canh: v,
                          d: v && !item.d && dSuy != null && dSuy > 0 ? formatSo(dSuy) : item.d,
                          e: v && !item.e && eSuy != null && eSuy > 0 ? formatSo(eSuy) : item.e,
                        })
                      }
                    />

                    {item.nhapDu6Canh ? (
                      <View style={styles.luoi2}>
                        <View style={styles.cot}>
                          <DecimalInput nhan="Cạnh D" donVi="cm" value={item.d} onChangeText={(t) => capNhatItem(item.key, { d: t })} />
                        </View>
                        <View style={styles.cot}>
                          <DecimalInput nhan="Cạnh E" donVi="cm" value={item.e} onChangeText={(t) => capNhatItem(item.key, { e: t })} />
                        </View>
                      </View>
                    ) : null}
                  </>
                ) : null}

                {item.loai === 'GOI' ? (
                  <>
                    <GoiDiagram dai={item.dai} rong={item.rong} />
                    <View style={styles.luoi2}>
                      <View style={styles.cot}>
                        <DecimalInput nhan="Dài (vải cắt)" donVi="cm" value={item.dai} onChangeText={(t) => capNhatItem(item.key, { dai: t })} />
                      </View>
                      <View style={styles.cot}>
                        <DecimalInput nhan="Rộng (vải cắt)" donVi="cm" value={item.rong} onChangeText={(t) => capNhatItem(item.key, { rong: t })} />
                      </View>
                    </View>
                    <Text style={styles.ghiChuNho}>
                      Lưu ý: kích thước gối là kích thước vải cắt, không cộng khớp nối k.
                    </Text>
                  </>
                ) : null}

                {errs.length > 0 && (hienLoiChiTiet || item.nhapDu6Canh || (item.loai === 'L' && item.a !== '' && item.f !== '')) ? (
                  <View style={styles.hopLoi}>
                    {errs.map((msg, i) => (
                      <Text key={i} style={styles.chuLoi}>
                        • {msg}
                      </Text>
                    ))}
                  </View>
                ) : null}

                <View style={styles.hangTacVu}>
                  <Pressable onPress={() => diChuyenItem(item.key, -1)} style={styles.nutNho} accessibilityRole="button">
                    <Text style={styles.chuNutNho}>↑ Lên</Text>
                  </Pressable>
                  <Pressable onPress={() => diChuyenItem(item.key, 1)} style={styles.nutNho} accessibilityRole="button">
                    <Text style={styles.chuNutNho}>↓ Xuống</Text>
                  </Pressable>
                  <Pressable onPress={() => nhanBanItem(item.key)} style={styles.nutNho} accessibilityRole="button">
                    <Text style={styles.chuNutNho}>Nhân bản</Text>
                  </Pressable>
                  <Pressable onPress={() => xoaItem(item.key)} style={[styles.nutNho, styles.nutNhoXoa]} accessibilityRole="button">
                    <Text style={styles.chuNutNhoXoa}>Xóa</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <View style={styles.chan}>
        <PrimaryButton
          nhan={nhanNutKetQua}
          loading={dangLuu}
          onPress={() => void onXemKetQua()}
        />
      </View>

      {/* Modal thêm hạng mục lẻ */}
      <FormModal
        visible={moThemLe}
        tieuDe="Thêm hạng mục lẻ"
        onDong={() => setMoThemLe(false)}
        chanTrang={
          <View style={styles.cot}>
            <SecondaryButton nhan="Đóng" onPress={() => setMoThemLe(false)} />
          </View>
        }
      >
        {LOAI_LE.map((l) => (
          <Pressable
            key={l.ten}
            onPress={() => themHangMucLe(l.ten, l.loai)}
            style={styles.dongThemLe}
            accessibilityRole="button"
          >
            <Text style={styles.tenThemLe}>{l.ten}</Text>
            <Text style={styles.loaiThemLe}>
              {l.loai === 'L' ? 'Kiểu Văng L (A..F, h)' : l.loai === 'GOI' ? 'Kiểu Gối (dài, rộng)' : 'Kiểu Hộp (dài, rộng, cao)'}
            </Text>
          </Pressable>
        ))}
      </FormModal>

      <ConfirmDialog
        visible={mauChoXacNhan != null}
        tieuDe="Thay bằng mẫu bộ?"
        noiDung="Danh sách hạng mục hiện tại sẽ được thay thế bằng danh sách hạng mục của mẫu bộ đã chọn."
        nhanXacNhan="Áp dụng mẫu"
        onXacNhan={() => {
          if (mauChoXacNhan) apDungMau(mauChoXacNhan);
        }}
        onHuy={() => setMauChoXacNhan(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  nen: { flex: 1, backgroundColor: colors.nenPhu },
  thanhDon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: colors.nen,
    borderBottomWidth: 1,
    borderBottomColor: colors.vien,
  },
  cotThongTinDon: { flex: 1 },
  tenDon: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.chu },
  phuDon: { fontSize: fontSize.toiThieu, color: colors.chuPhu, marginTop: 2 },
  nutSuaDon: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: kichThuoc.bo,
    borderWidth: 1.5,
    borderColor: colors.nhan,
    justifyContent: 'center',
  },
  chuSuaDon: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.nhan },
  noiDung: { padding: 12, paddingBottom: 28, gap: 12 },
  hangChip: { flexDirection: 'row', gap: 8 },
  chipMau: {
    flex: 1,
    minHeight: kichThuoc.nutCaoToiThieu,
    borderRadius: kichThuoc.bo,
    borderWidth: 2,
    borderColor: colors.nhan,
    backgroundColor: colors.nen,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  chipThemLe: { backgroundColor: colors.phu, borderColor: colors.phu },
  chuChipMau: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.nhan, textAlign: 'center' },
  chuChipThemLe: { fontSize: fontSize.toiThieu, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  hangBatNhanh: { flexDirection: 'row', gap: 8 },
  chipBat: {
    flex: 1,
    minHeight: 44,
    borderRadius: kichThuoc.bo,
    borderWidth: 1.5,
    borderColor: colors.vien,
    backgroundColor: colors.nen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipBatOn: { backgroundColor: '#DCFCE7', borderColor: colors.thanhCongChu },
  chuChipBat: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.chuPhu },
  chuChipBatOn: { color: colors.thanhCongChu },
  the: {
    backgroundColor: colors.nen,
    borderRadius: kichThuoc.bo,
    borderWidth: 1.5,
    borderColor: colors.vien,
    padding: 14,
  },
  theLoi: { borderColor: colors.loi },
  dauThe: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  nhanLoai: { fontSize: fontSize.toiThieu, fontWeight: '800', color: colors.nhan },
  soLuongWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nutSoLuong: {
    width: 48,
    height: 48,
    borderRadius: kichThuoc.bo,
    borderWidth: 2,
    borderColor: colors.nhan,
    backgroundColor: colors.nen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chuSoLuong: { fontSize: 22, fontWeight: '800', color: colors.nhan },
  giaTriSoLuong: { minWidth: 28, textAlign: 'center', fontSize: fontSize.vua, fontWeight: '800', color: colors.chu },
  luoi2: { flexDirection: 'row', gap: 10 },
  luoi3: { flexDirection: 'row', gap: 8 },
  cot: { flex: 1 },
  hopSuyRa: {
    backgroundColor: '#EFF6FF',
    borderRadius: kichThuoc.bo,
    padding: 10,
    marginBottom: 8,
  },
  chuSuyRa: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.nhan },
  ghiChuNho: { fontSize: fontSize.toiThieu, color: colors.chuPhu, marginBottom: 8 },
  hopLoi: {
    backgroundColor: colors.loiNen,
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.loi,
    padding: 10,
    marginBottom: 10,
    gap: 4,
  },
  chuLoi: { fontSize: fontSize.toiThieu, fontWeight: '600', color: colors.loi },
  hangTacVu: {
    flexDirection: 'row',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.nenPhu,
  },
  nutNho: {
    flex: 1,
    minHeight: 44,
    borderRadius: kichThuoc.bo,
    borderWidth: 1.5,
    borderColor: colors.vien,
    backgroundColor: colors.nen,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  nutNhoXoa: { borderColor: colors.loi },
  chuNutNho: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.chu },
  chuNutNhoXoa: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.loi },
  trong: { padding: 28, backgroundColor: colors.nen, borderRadius: kichThuoc.bo, alignItems: 'center' },
  chuTrong: { fontSize: fontSize.vua, color: colors.chuPhu, textAlign: 'center', lineHeight: 26 },
  chan: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.vien,
    backgroundColor: colors.nen,
  },
  dongThemLe: {
    minHeight: 58,
    padding: 14,
    borderRadius: kichThuoc.bo,
    borderWidth: 1.5,
    borderColor: colors.vien,
    backgroundColor: colors.nen,
    marginBottom: 10,
    justifyContent: 'center',
  },
  tenThemLe: { fontSize: fontSize.vua, fontWeight: '700', color: colors.chu },
  loaiThemLe: { fontSize: fontSize.toiThieu, color: colors.chuPhu, marginTop: 2 },
});
