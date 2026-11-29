import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getDb } from '../../src/data/db';
import { thongBaoLoi } from '../../src/data/errors';
import {
  dungLaiLanTinh,
  listLanTinh,
  type LanTinhRecord,
} from '../../src/data/repositories/lanTinhRepo';
import {
  formatM2,
  formatMeters,
  formatNgayGio,
  formatSo,
  formatTien,
} from '../../src/domain/formatters';
import { buildZaloSlip } from '../../src/domain/templates';
import type { HangMuc } from '../../src/domain/types';
import { Banner } from '../../src/ui/components/Banner';
import { ConfirmDialog } from '../../src/ui/components/ConfirmDialog';
import { FormModal } from '../../src/ui/components/FormModal';
import { PrimaryButton } from '../../src/ui/components/PrimaryButton';
import { SecondaryButton } from '../../src/ui/components/SecondaryButton';
import { useTaiDuLieu } from '../../src/ui/hooks/useTaiDuLieu';
import { colors, fontSize, kichThuoc } from '../../src/ui/theme';

function moTaKichThuoc(h: HangMuc): string {
  if (h.loai === 'HOP') {
    return `Hộp: ${formatSo(h.dai)} × ${formatSo(h.rong)} × ${formatSo(h.cao)} cm`;
  }
  if (h.loai === 'L') {
    const d = h.a - h.f;
    const e = h.b - h.c;
    return `Văng L: A=${formatSo(h.a)}, B=${formatSo(h.b)}, C=${formatSo(h.c)}, F=${formatSo(h.f)} (D=${formatSo(d)}, E=${formatSo(e)}), Cao=${formatSo(h.cao)} cm`;
  }
  return `Gối (vải cắt): ${formatSo(h.dai)} × ${formatSo(h.rong)} cm`;
}

export default function LichSuScreen() {
  const router = useRouter();
  const { donId: donIdParam } = useLocalSearchParams<{ donId?: string }>();
  const parsedParam = donIdParam ? Number(donIdParam) : null;
  const [locDonId, setLocDonId] = useState<number | null>(
    parsedParam != null && Number.isInteger(parsedParam) && parsedParam > 0 ? parsedParam : null,
  );

  useEffect(() => {
    if (parsedParam != null && Number.isInteger(parsedParam) && parsedParam > 0) {
      setLocDonId(parsedParam);
    }
  }, [parsedParam]);

  const [chiTiet, setChiTiet] = useState<LanTinhRecord | null>(null);
  const [snapDungLai, setSnapDungLai] = useState<LanTinhRecord | null>(null);
  const [dangDungLai, setDangDungLai] = useState(false);
  const [thongBao, setThongBao] = useState<{ loai: 'ok' | 'loi'; text: string } | null>(null);
  const [thongBaoModal, setThongBaoModal] = useState<{ loai: 'ok' | 'loi'; text: string } | null>(null);

  const tai = useCallback(
    (db: Parameters<typeof listLanTinh>[0]) => listLanTinh(db, locDonId ?? undefined),
    [locDonId],
  );
  const { data: dsLanTinh, loi } = useTaiDuLieu(tai);

  const onBoLoc = () => {
    setLocDonId(null);
    router.setParams({ donId: undefined });
  };

  const onSaoChepZalo = async (snap: LanTinhRecord) => {
    const phieu = buildZaloSlip(snap.vaiTen, snap.vaiMau, snap.metCanMua);
    try {
      await Clipboard.setStringAsync(phieu);
      setThongBaoModal({ loai: 'ok', text: 'Đã sao chép phiếu gửi Zalo' });
    } catch (e) {
      setThongBaoModal({ loai: 'loi', text: thongBaoLoi(e) });
    }
  };

  const onXacNhanDungLai = async () => {
    if (!snapDungLai) return;
    setDangDungLai(true);
    setThongBao(null);
    try {
      const targetDonId = await dungLaiLanTinh(await getDb(), snapDungLai.id);
      setSnapDungLai(null);
      setChiTiet(null);
      router.push(`/don/${targetDonId}/hang-muc`);
    } catch (e) {
      setThongBao({ loai: 'loi', text: thongBaoLoi(e) });
      setSnapDungLai(null);
    } finally {
      setDangDungLai(false);
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: LanTinhRecord }) => {
      const vaiMoTa = [item.vaiTen, item.vaiMau].filter(Boolean).join(' · ');
      return (
        <View style={styles.the}>
          <View style={styles.hangTren}>
            <View style={styles.cotTrai}>
              <Text style={styles.tenKhach} numberOfLines={1}>
                {item.tenKhach}
              </Text>
              <Text style={styles.thoiDiem}>{formatNgayGio(item.tinhLuc)}</Text>
            </View>
            <View style={styles.cotPhai}>
              <Text style={styles.metMua}>{formatMeters(item.metCanMua)}</Text>
              <Text style={styles.thanhTien}>{formatTien(item.thanhTien)}</Text>
            </View>
          </View>

          <Text style={styles.moTaVai}>
            {vaiMoTa} · Khổ {formatSo(item.khoCm)} cm · k = {formatSo(item.kCm)} cm · Hao {formatSo(item.haoHutPct)}%
            {item.duPhongCm > 0 ? ` · DP ${formatSo(item.duPhongCm)} cm` : ''}
          </Text>

          <View style={styles.hangTacVu}>
            <Pressable
              onPress={() => {
                setThongBaoModal(null);
                setChiTiet(item);
              }}
              style={styles.nutPhu}
              accessibilityRole="button"
            >
              <Text style={styles.chuNutPhu}>Xem chi tiết</Text>
            </Pressable>
            <Pressable
              onPress={() => setSnapDungLai(item)}
              style={[styles.nutPhu, styles.nutDungLai]}
              accessibilityRole="button"
            >
              <Text style={styles.chuNutDungLai}>Dùng lại</Text>
            </Pressable>
          </View>
        </View>
      );
    },
    [],
  );

  const phieuChiTiet = chiTiet ? buildZaloSlip(chiTiet.vaiTen, chiTiet.vaiMau, chiTiet.metCanMua) : '';
  const tenKhachDangLoc = dsLanTinh && dsLanTinh.length > 0 ? dsLanTinh[0].tenKhach : null;

  return (
    <View style={styles.nen}>
      {locDonId != null ? (
        <View style={styles.thanhLoc}>
          <Text style={styles.chuLoc} numberOfLines={1}>
            Đang lọc theo đơn #{locDonId}
            {tenKhachDangLoc ? ` (${tenKhachDangLoc})` : ''}
          </Text>
          <Pressable onPress={onBoLoc} style={styles.nutBoLoc} accessibilityRole="button">
            <Text style={styles.chuBoLoc}>Xem tất cả</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.khungBanner}>
        {loi ? <Banner loai="loi" noiDung={loi} /> : null}
        {thongBao ? <Banner loai={thongBao.loai} noiDung={thongBao.text} /> : null}
      </View>

      <FlatList
        data={dsLanTinh ?? []}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
        contentContainerStyle={styles.danhSach}
        ListEmptyComponent={
          dsLanTinh ? (
            <View style={styles.trong}>
              <Text style={styles.chuTrong}>
                {locDonId != null
                  ? 'Đơn hàng này chưa có lần tính nào được lưu.'
                  : 'Chưa có lịch sử tính nào. Vào một đơn hàng và bấm "Lưu lần tính" ở màn hình Kết quả.'}
              </Text>
            </View>
          ) : undefined
        }
      />

      {/* Modal xem chi tiết bản chụp (chỉ đọc) */}
      <FormModal
        visible={!!chiTiet}
        tieuDe={chiTiet ? `Bản chụp · ${chiTiet.tenKhach}` : 'Chi tiết bản chụp'}
        onDong={() => setChiTiet(null)}
        chanTrang={
          chiTiet ? (
            <>
              <View style={styles.cot}>
                <SecondaryButton nhan="Đóng" onPress={() => setChiTiet(null)} />
              </View>
              <View style={styles.cot}>
                <PrimaryButton nhan="Sao chép Zalo" onPress={() => void onSaoChepZalo(chiTiet)} />
              </View>
            </>
          ) : null
        }
      >
        {chiTiet ? (
          <View style={styles.chiTietWrap}>
            {thongBaoModal ? <Banner loai={thongBaoModal.loai} noiDung={thongBaoModal.text} /> : null}

            <View style={styles.hero}>
              <Text style={styles.heroPhu}>Chụp lúc {formatNgayGio(chiTiet.tinhLuc)}</Text>
              <Text style={styles.heroMet}>{formatMeters(chiTiet.metCanMua)}</Text>
              <Text style={styles.heroTien}>{formatTien(chiTiet.thanhTien)}</Text>
              <Text style={styles.heroPhu}>
                Tổng diện tích: {formatSo(chiTiet.tongDienTichCm2)} cm² ({formatM2(chiTiet.tongDienTichCm2)})
              </Text>
              <Text style={styles.heroPhu}>Số mét thô: {formatMeters(chiTiet.metTho, 4)}</Text>
            </View>

            <View style={styles.khoiChiTiet}>
              <Text style={styles.tieuDeKhoi}>Thông số tại thời điểm tính</Text>
              <Text style={styles.dongThongSo}>
                Vải: {chiTiet.vaiTen}
                {chiTiet.vaiMau ? ` · ${chiTiet.vaiMau}` : ''}
              </Text>
              <Text style={styles.dongThongSo}>Đơn giá: {formatTien(chiTiet.donGia)}/m</Text>
              <Text style={styles.dongThongSo}>
                Khổ {formatSo(chiTiet.khoCm)} cm · k = {formatSo(chiTiet.kCm)} cm · Hao {formatSo(chiTiet.haoHutPct)}% · DP{' '}
                {formatSo(chiTiet.duPhongCm)} cm
              </Text>
            </View>

            {chiTiet.chiTiet.ketQua.canhBaoVuotKho.length > 0 ? (
              <View style={styles.canhBaoBox}>
                <Text style={styles.canhBaoTieuDe}>⚠ Cảnh báo vượt khổ {formatSo(chiTiet.khoCm)} cm</Text>
                {chiTiet.chiTiet.ketQua.canhBaoVuotKho.map((cb, i) => (
                  <Text key={i} style={styles.canhBaoDong}>
                    • {cb.tenHangMuc} — {cb.mieng}: {formatSo(cb.w)} × {formatSo(cb.h)} cm
                  </Text>
                ))}
              </View>
            ) : null}

            <View style={styles.khoiChiTiet}>
              <Text style={styles.tieuDeKhoi}>
                Hạng mục & diện tích ({chiTiet.chiTiet.hangMuc.length})
              </Text>
              {chiTiet.chiTiet.hangMuc.map((hm, idx) => {
                const kqHm = chiTiet.chiTiet.ketQua.hangMuc[idx];
                return (
                  <View key={`${hm.ten}_${idx}`} style={styles.dongHm}>
                    <Text style={styles.tenHm}>
                      {hm.ten} {hm.soLuong > 1 ? `× ${hm.soLuong}` : ''}
                    </Text>
                    <Text style={styles.kichThuocHm}>{moTaKichThuoc(hm)}</Text>
                    {kqHm ? (
                      <>
                        <Text style={styles.dienTichHm}>
                          Tổng: {formatSo(kqHm.dienTichCm2)} cm² ({formatM2(kqHm.dienTichCm2)})
                        </Text>
                        <Text style={styles.chiTietMat}>
                          Mặt trên: {formatSo(kqHm.matTrenCm2)} cm² · Mặt dưới: {formatSo(kqHm.matDuoiCm2)} cm²
                          {kqHm.loai !== 'GOI' ? ` · Mặt bên: ${formatSo(kqHm.matBenCm2)} cm²` : ''}
                        </Text>
                      </>
                    ) : null}
                  </View>
                );
              })}
            </View>

            <View style={styles.khoiChiTiet}>
              <Text style={styles.tieuDeKhoi}>Phiếu gửi Zalo (2 dòng)</Text>
              <View style={styles.khungPhieu}>
                <Text style={styles.noiDungPhieu} selectable>
                  {phieuChiTiet}
                </Text>
              </View>
            </View>

            <SecondaryButton nhan="Dùng lại bản chụp này" onPress={() => setSnapDungLai(chiTiet)} />
          </View>
        ) : null}
      </FormModal>

      <ConfirmDialog
        visible={!!snapDungLai}
        tieuDe="Dùng lại bản chụp này?"
        noiDung={
          snapDungLai
            ? `Thông số (khổ, k, hao hụt, dự phòng) và danh sách hạng mục hiện tại của đơn "${snapDungLai.tenKhach}" sẽ được thay bằng dữ liệu từ bản chụp lúc ${formatNgayGio(snapDungLai.tinhLuc)}. Bản chụp cũ trong lịch sử vẫn được giữ nguyên.`
            : ''
        }
        nhanXacNhan="Dùng lại"
        loading={dangDungLai}
        onXacNhan={() => void onXacNhanDungLai()}
        onHuy={() => setSnapDungLai(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  nen: { flex: 1, backgroundColor: colors.nenPhu },
  thanhLoc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: '#EFF6FF',
    borderBottomWidth: 1,
    borderBottomColor: colors.nhan,
  },
  chuLoc: { flex: 1, fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.nhan },
  nutBoLoc: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: kichThuoc.bo,
    backgroundColor: colors.nhan,
    justifyContent: 'center',
  },
  chuBoLoc: { fontSize: fontSize.toiThieu, fontWeight: '700', color: '#FFFFFF' },
  khungBanner: { paddingHorizontal: 12, paddingTop: 8 },
  danhSach: { padding: 12, paddingBottom: 32, gap: 12 },
  the: {
    backgroundColor: colors.nen,
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    padding: 14,
    gap: 10,
  },
  hangTren: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cotTrai: { flex: 1, gap: 2 },
  tenKhach: { fontSize: fontSize.vua, fontWeight: '700', color: colors.chu },
  thoiDiem: { fontSize: fontSize.toiThieu, color: colors.chuPhu },
  cotPhai: { alignItems: 'flex-end' },
  metMua: { fontSize: 22, fontWeight: '800', color: colors.nhan },
  thanhTien: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.phu },
  moTaVai: { fontSize: fontSize.toiThieu, color: colors.chuPhu, lineHeight: 22 },
  hangTacVu: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.nenPhu,
  },
  nutPhu: {
    flex: 1,
    minHeight: 48,
    borderRadius: kichThuoc.bo,
    borderWidth: 1.5,
    borderColor: colors.nhan,
    backgroundColor: colors.nen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nutDungLai: { backgroundColor: colors.phu, borderColor: colors.phu },
  chuNutPhu: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.nhan },
  chuNutDungLai: { fontSize: fontSize.toiThieu, fontWeight: '700', color: '#FFFFFF' },
  trong: { padding: 32, alignItems: 'center' },
  chuTrong: { fontSize: fontSize.vua, color: colors.chuPhu, textAlign: 'center', lineHeight: 26 },
  cot: { flex: 1 },
  chiTietWrap: { gap: 14 },
  hero: {
    backgroundColor: colors.nhan,
    borderRadius: kichThuoc.bo,
    padding: 16,
    gap: 4,
  },
  heroMet: { fontSize: 30, fontWeight: '800', color: '#FFFFFF' },
  heroTien: { fontSize: 20, fontWeight: '700', color: '#FEF08A' },
  heroPhu: { fontSize: fontSize.toiThieu, color: '#EFF6FF' },
  khoiChiTiet: {
    backgroundColor: colors.nen,
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    padding: 14,
    gap: 6,
  },
  tieuDeKhoi: { fontSize: fontSize.vua, fontWeight: '800', color: colors.chu, marginBottom: 4 },
  dongThongSo: { fontSize: fontSize.toiThieu, color: colors.chu, lineHeight: 22 },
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
  dongHm: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.nenPhu,
    gap: 4,
  },
  tenHm: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.chu },
  kichThuocHm: { fontSize: fontSize.toiThieu, color: colors.chuPhu },
  dienTichHm: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.nhan },
  chiTietMat: { fontSize: fontSize.toiThieu, color: colors.chuPhu, lineHeight: 22 },
  khungPhieu: {
    backgroundColor: colors.nenPhu,
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    padding: 14,
  },
  noiDungPhieu: { fontSize: fontSize.vua, fontWeight: '700', color: colors.chu, lineHeight: 28 },
});
