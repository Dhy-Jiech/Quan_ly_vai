import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { getDb } from '../../../src/data/db';
import { thongBaoLoi } from '../../../src/data/errors';
import { getDonHang, type DonHangChiTiet } from '../../../src/data/repositories/donHangRepo';
import { saveSnapshot } from '../../../src/data/repositories/lanTinhRepo';
import { soSanhKho, tinhDon } from '../../../src/domain/calculator';
import { buildZaloSlip, formatM2, formatMeters, formatSo, formatTien, parseVietnameseDecimal } from '../../../src/domain/formatters';
import { Banner } from '../../../src/ui/components/Banner';
import { DecimalInput } from '../../../src/ui/components/DecimalInput';
import { PrimaryButton } from '../../../src/ui/components/PrimaryButton';
import { SecondaryButton } from '../../../src/ui/components/SecondaryButton';
import { useTaiDuLieu } from '../../../src/ui/hooks/useTaiDuLieu';
import { colors, fontSize, kichThuoc } from '../../../src/ui/theme';

function taoKhoMacDinh(khoHienTai: number): number[] {
  const base = [140, 145, 150];
  if (khoHienTai > 0 && !base.includes(khoHienTai)) {
    return [...base, khoHienTai].sort((a, b) => a - b);
  }
  return base;
}

export default function KetQuaScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const donId = Number(id);

  const tai = useCallback(
    async (db: Parameters<typeof getDonHang>[0]): Promise<DonHangChiTiet | null> => {
      if (!Number.isInteger(donId) || donId <= 0) return null;
      return getDonHang(db, donId);
    },
    [donId],
  );
  const { data: don, loi } = useTaiDuLieu(tai);

  const [khoSoSanh, setKhoSoSanh] = useState<number[]>([140, 145, 150]);
  const [khoMoiText, setKhoMoiText] = useState('');
  const [loiKhoMoi, setLoiKhoMoi] = useState<string | undefined>(undefined);
  const [dangLuuSnap, setDangLuuSnap] = useState(false);
  const [loiThaoTac, setLoiThaoTac] = useState<string | null>(null);

  const hienToast = (msg: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    }
  };

  useEffect(() => {
    if (don) {
      setKhoSoSanh(taoKhoMacDinh(don.khoCm));
    }
  }, [don?.id, don?.khoCm]);

  const ketQua = useMemo(() => {
    if (!don || don.hangMuc.length === 0) return null;
    return tinhDon({
      hangMuc: don.hangMuc,
      khoCm: don.khoCm,
      kCm: don.kCm,
      haoHutPct: don.haoHutPct,
      duPhongCm: don.duPhongCm,
      donGia: don.donGia,
    });
  }, [don]);

  const bangSoSanh = useMemo(() => {
    if (!don || !ketQua || khoSoSanh.length < 2 || khoSoSanh.length > 5) return [];
    try {
      return soSanhKho(ketQua.tongDienTichCm2, khoSoSanh, don.haoHutPct, don.duPhongCm, don.donGia);
    } catch {
      return [];
    }
  }, [don, ketQua, khoSoSanh]);

  const phieuZalo = useMemo(() => {
    if (!don || !ketQua) return '';
    return buildZaloSlip(don.tenVai, ketQua.metCanMua);
  }, [don, ketQua]);

  const onThemKho = () => {
    if (khoSoSanh.length >= 5) {
      setLoiKhoMoi('Tối đa 5 khổ để so sánh');
      return;
    }
    const v = parseVietnameseDecimal(khoMoiText);
    if (v == null || v <= 0) {
      setLoiKhoMoi('Khổ vải phải lớn hơn 0');
      return;
    }
    if (khoSoSanh.includes(v)) {
      setLoiKhoMoi('Khổ này đã có trong bảng');
      return;
    }
    setKhoSoSanh((prev) => [...prev, v].sort((a, b) => a - b));
    setKhoMoiText('');
    setLoiKhoMoi(undefined);
  };

  const onXoaKho = (k: number) => {
    if (khoSoSanh.length <= 2) return;
    setKhoSoSanh((prev) => prev.filter((x) => x !== k));
  };

  const onLuuLanTinh = async () => {
    if (!don) return;
    setDangLuuSnap(true);
    setLoiThaoTac(null);
    try {
      await saveSnapshot(await getDb(), don.id);
      hienToast('Đã lưu đơn');
      router.replace('/(tabs)/don');
    } catch (e) {
      const msg = thongBaoLoi(e);
      setLoiThaoTac(msg);
      hienToast(msg);
    } finally {
      setDangLuuSnap(false);
    }
  };

  const onSaoChepZalo = async () => {
    if (!phieuZalo) return;
    setLoiThaoTac(null);
    try {
      await Clipboard.setStringAsync(phieuZalo);
      hienToast('Đã sao chép phiếu Zalo');
      router.replace('/(tabs)/don');
    } catch (e) {
      const msg = thongBaoLoi(e);
      setLoiThaoTac(msg);
      hienToast(msg);
    }
  };

  const tieuDeDon = don ? don.tenDon.trim() || don.tenKhach : '';

  return (
    <KeyboardAvoidingView style={styles.nen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: tieuDeDon ? `Kết quả · ${tieuDeDon}` : 'Kết quả tính' }} />

      <ScrollView contentContainerStyle={styles.noiDung} keyboardShouldPersistTaps="handled">
        {loi ? <Banner loai="loi" noiDung={loi} /> : null}

        {!don ? (
          <Text style={styles.chuTrong}>Đang tải dữ liệu đơn hàng...</Text>
        ) : !ketQua ? (
          <Banner loai="canhBao" noiDung="Đơn hàng chưa có hạng mục nào. Quay lại màn hình Hạng mục để nhập." />
        ) : (
          <>
            {/* Khối Hero kết quả chính */}
            <View style={styles.hero}>
              <Text style={styles.heroNhan}>SỐ MÉT CẦN MUA</Text>
              <Text style={styles.heroMet}>{formatMeters(ketQua.metCanMua)}</Text>
              <Text style={styles.heroTien}>{formatTien(ketQua.thanhTien)}</Text>

              <View style={styles.heroChiTiet}>
                <Text style={styles.heroDong}>
                  Tổng diện tích: {formatSo(ketQua.tongDienTichCm2)} cm² ({formatM2(ketQua.tongDienTichCm2)})
                </Text>
                <Text style={styles.heroDong}>Số mét thô: {formatMeters(ketQua.metTho, 4)}</Text>
                <Text style={styles.heroDong}>
                  {don.tenVai} · Khổ {formatSo(don.khoCm)} cm · k = {formatSo(don.kCm)} cm · Hao{' '}
                  {formatSo(don.haoHutPct)}% · DP {formatSo(don.duPhongCm)} cm
                </Text>
              </View>
            </View>

            {/* Cảnh báo mảnh vượt khổ (không chặn) */}
            {ketQua.canhBaoVuotKho.length > 0 ? (
              <View style={styles.canhBaoBox} accessibilityRole="alert">
                <Text style={styles.canhBaoTieuDe}>
                  ⚠ Cảnh báo vượt khổ {formatSo(don.khoCm)} cm (cần ghép hoặc đổi khổ)
                </Text>
                {ketQua.canhBaoVuotKho.map((cb, i) => (
                  <Text key={i} style={styles.canhBaoDong}>
                    • {cb.tenHangMuc} — {cb.mieng}: {formatSo(cb.w)} × {formatSo(cb.h)} cm
                  </Text>
                ))}
              </View>
            ) : null}

            {/* So sánh khổ (FR-TINH-05) */}
            <View style={styles.khoi}>
              <Text style={styles.tieuDeKhoi}>So sánh khổ vải (2–5 khổ)</Text>
              <View style={styles.hangThemKho}>
                <View style={styles.oKhoMoi}>
                  <DecimalInput
                    nhan="Thêm khổ so sánh"
                    donVi="cm"
                    value={khoMoiText}
                    onChangeText={setKhoMoiText}
                    loi={loiKhoMoi}
                  />
                </View>
                <Pressable
                  onPress={onThemKho}
                  disabled={khoSoSanh.length >= 5}
                  style={[styles.nutThemKho, khoSoSanh.length >= 5 && styles.tat]}
                  accessibilityRole="button"
                >
                  <Text style={styles.chuThemKho}>+ Thêm</Text>
                </Pressable>
              </View>

              {bangSoSanh.map((row) => (
                <View key={row.khoCm} style={[styles.dongSoSanh, row.tot && styles.dongTotNhat]}>
                  <View style={styles.cotKho}>
                    <Text style={[styles.chuKho, row.tot && styles.chuTotNhat]}>
                      Khổ {formatSo(row.khoCm)} cm{row.khoCm === don.khoCm ? ' (đơn)' : ''}
                    </Text>
                    {row.tot ? <Text style={styles.nhanTot}>Tốt nhất</Text> : null}
                  </View>
                  <View style={styles.cotSoLieu}>
                    <Text style={[styles.metSoSanh, row.tot && styles.chuTotNhat]}>{formatMeters(row.metCanMua)}</Text>
                    <Text style={styles.tienSoSanh}>{formatTien(row.thanhTien)}</Text>
                  </View>
                  {khoSoSanh.length > 2 ? (
                    <Pressable
                      onPress={() => onXoaKho(row.khoCm)}
                      style={styles.nutXoaKho}
                      accessibilityRole="button"
                      accessibilityLabel={`Bỏ khổ ${row.khoCm}`}
                    >
                      <Text style={styles.chuXoaKho}>✕</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>

            {/* Chi tiết diện tích từng hạng mục (FR-TINH-06) */}
            <View style={styles.khoi}>
              <Text style={styles.tieuDeKhoi}>Chi tiết từng hạng mục</Text>
              {ketQua.hangMuc.map((hm, idx) => (
                <View key={`${hm.ten}_${idx}`} style={styles.dongHangMuc}>
                  <View style={styles.hangTieuDeHm}>
                    <Text style={styles.tenHm}>
                      {hm.ten} {hm.soLuong > 1 ? `× ${hm.soLuong}` : ''}
                    </Text>
                    <Text style={styles.tongHm}>
                      {formatSo(hm.dienTichCm2)} cm² ({formatM2(hm.dienTichCm2)})
                    </Text>
                  </View>
                  <Text style={styles.chiTietMat}>
                    Mặt trên: {formatSo(hm.matTrenCm2)} cm² · Mặt dưới: {formatSo(hm.matDuoiCm2)} cm²
                    {hm.loai !== 'GOI' ? ` · Mặt bên: ${formatSo(hm.matBenCm2)} cm²` : ''}
                    {hm.soLuong > 1 ? ` (1 cái: ${formatSo(hm.dienTich1CaiCm2)} cm²)` : ''}
                  </Text>
                </View>
              ))}
            </View>

            {/* Xem trước phiếu gửi Zalo 2 dòng (FR-PHIEU-01) */}
            <View style={styles.khoi}>
              <Text style={styles.tieuDeKhoi}>Phiếu gửi Zalo (2 dòng)</Text>
              <View style={styles.khungPhieu}>
                <Text style={styles.noiDungPhieu} selectable>
                  {phieuZalo}
                </Text>
              </View>
            </View>

            <SecondaryButton
              nhan="Xem lịch sử các lần tính của đơn này"
              onPress={() => router.push(`/(tabs)/lich-su?donId=${don.id}`)}
            />
          </>
        )}
      </ScrollView>

      {loiThaoTac ? (
        <View style={styles.khungLoiDay}>
          <Banner loai="loi" noiDung={loiThaoTac} />
        </View>
      ) : null}

      {don && ketQua ? (
        <View style={styles.chan}>
          <View style={styles.cot}>
            <SecondaryButton nhan="Lưu" loading={dangLuuSnap} onPress={() => void onLuuLanTinh()} />
          </View>
          <View style={styles.cot}>
            <PrimaryButton nhan="Sao chép Zalo" onPress={() => void onSaoChepZalo()} />
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  nen: { flex: 1, backgroundColor: colors.nenPhu },
  noiDung: { padding: 12, paddingBottom: 28, gap: 12 },
  hero: {
    backgroundColor: colors.nhan,
    borderRadius: kichThuoc.bo,
    padding: 18,
    gap: 6,
  },
  heroNhan: { fontSize: fontSize.toiThieu, fontWeight: '700', color: '#DBEAFE', letterSpacing: 0.5 },
  heroMet: { fontSize: 32, fontWeight: '800', color: '#FFFFFF' },
  heroTien: { fontSize: 22, fontWeight: '700', color: '#FEF08A' },
  heroChiTiet: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.25)',
    gap: 4,
  },
  heroDong: { fontSize: fontSize.toiThieu, color: '#EFF6FF' },
  canhBaoBox: {
    backgroundColor: colors.canhBaoNen,
    borderColor: colors.canhBaoChu,
    borderWidth: 1.5,
    borderRadius: kichThuoc.bo,
    padding: 14,
    gap: 6,
  },
  canhBaoTieuDe: { fontSize: fontSize.toiThieu, fontWeight: '800', color: colors.canhBaoChu },
  canhBaoDong: { fontSize: fontSize.toiThieu, color: colors.canhBaoChu, fontWeight: '600' },
  khoi: {
    backgroundColor: colors.nen,
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    padding: 14,
    gap: 10,
  },
  tieuDeKhoi: { fontSize: fontSize.vua, fontWeight: '800', color: colors.chu },
  hangThemKho: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  oKhoMoi: { flex: 1 },
  nutThemKho: {
    marginTop: 26,
    minHeight: kichThuoc.nutChinh,
    paddingHorizontal: 14,
    borderRadius: kichThuoc.bo,
    backgroundColor: colors.phu,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chuThemKho: { color: '#FFFFFF', fontSize: fontSize.toiThieu, fontWeight: '700' },
  tat: { opacity: 0.45 },
  dongSoSanh: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    backgroundColor: colors.nen,
  },
  dongTotNhat: { backgroundColor: colors.thanhCongNen, borderColor: colors.thanhCongChu, borderWidth: 2 },
  cotKho: { flex: 1, gap: 4 },
  chuKho: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.chu },
  chuTotNhat: { color: colors.thanhCongChu },
  nhanTot: {
    alignSelf: 'flex-start',
    fontSize: fontSize.toiThieu,
    fontWeight: '800',
    color: '#FFFFFF',
    backgroundColor: colors.thanhCongChu,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  cotSoLieu: { alignItems: 'flex-end' },
  metSoSanh: { fontSize: fontSize.vua, fontWeight: '800', color: colors.nhan },
  tienSoSanh: { fontSize: fontSize.toiThieu, color: colors.chuPhu },
  nutXoaKho: {
    width: 44,
    height: 44,
    borderRadius: kichThuoc.bo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chuXoaKho: { fontSize: 18, fontWeight: '800', color: colors.loi },
  dongHangMuc: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.nenPhu,
    gap: 4,
  },
  hangTieuDeHm: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  tenHm: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.chu },
  tongHm: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.nhan },
  chiTietMat: { fontSize: fontSize.toiThieu, color: colors.chuPhu, lineHeight: 22 },
  khungPhieu: {
    backgroundColor: colors.nenPhu,
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    padding: 14,
  },
  noiDungPhieu: { fontSize: fontSize.vua, fontWeight: '700', color: colors.chu, lineHeight: 28 },
  khungLoiDay: { paddingHorizontal: 12, paddingTop: 8, backgroundColor: colors.nen },
  chan: {
    flexDirection: 'row',
    gap: kichThuoc.khoangCach,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.vien,
    backgroundColor: colors.nen,
  },
  cot: { flex: 1 },
  chuTrong: { fontSize: fontSize.vua, color: colors.chuPhu, textAlign: 'center', padding: 24 },
});
