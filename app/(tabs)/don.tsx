import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getDb } from '../../src/data/db';
import { thongBaoLoi } from '../../src/data/errors';
import {
  doiTrangThaiDon,
  listDonHang,
  xoaDonHang,
  type DonHangTomTat,
} from '../../src/data/repositories/donHangRepo';
import { formatMeters, formatNgayGio, formatSo } from '../../src/domain/formatters';
import type { TrangThaiDon } from '../../src/domain/types';
import { Banner } from '../../src/ui/components/Banner';
import { ConfirmDialog } from '../../src/ui/components/ConfirmDialog';
import { TextField } from '../../src/ui/components/TextField';
import { useTaiDuLieu } from '../../src/ui/hooks/useTaiDuLieu';
import { colors, fontSize, kichThuoc } from '../../src/ui/theme';

type LocTrangThai = 'TAT_CA' | TrangThaiDon;

const CHIP_TRANG_THAI: { gia: LocTrangThai; chu: string }[] = [
  { gia: 'TAT_CA', chu: 'Tất cả' },
  { gia: 'CHUA_CAT', chu: 'Chưa cắt' },
  { gia: 'DA_CAT', chu: 'Đã cắt' },
];

export default function DonScreen() {
  const router = useRouter();
  const [tuKhoa, setTuKhoa] = useState('');
  const [loc, setLoc] = useState<LocTrangThai>('TAT_CA');
  const [thongBao, setThongBao] = useState<{ loai: 'ok' | 'loi'; text: string } | null>(null);
  const [donCanXoa, setDonCanXoa] = useState<DonHangTomTat | null>(null);
  const [dangXoa, setDangXoa] = useState(false);

  const tai = useCallback(
    (db: Parameters<typeof listDonHang>[0]) =>
      listDonHang(db, {
        tuKhoa,
        trangThai: loc === 'TAT_CA' ? undefined : loc,
      }),
    [tuKhoa, loc],
  );
  const { data: dsDon, loi, taiLai } = useTaiDuLieu(tai);

  const onDoiTrangThai = useCallback(
    async (don: DonHangTomTat) => {
      const moi: TrangThaiDon = don.trangThai === 'CHUA_CAT' ? 'DA_CAT' : 'CHUA_CAT';
      try {
        await doiTrangThaiDon(await getDb(), don.id, moi);
        setThongBao(null);
        await taiLai();
      } catch (e) {
        setThongBao({ loai: 'loi', text: thongBaoLoi(e) });
      }
    },
    [taiLai],
  );

  const onXacNhanXoa = useCallback(async () => {
    if (!donCanXoa) return;
    setDangXoa(true);
    try {
      await xoaDonHang(await getDb(), donCanXoa.id);
      setDonCanXoa(null);
      setThongBao({ loai: 'ok', text: 'Đã xóa đơn hàng' });
      await taiLai();
    } catch (e) {
      setThongBao({ loai: 'loi', text: thongBaoLoi(e) });
      setDonCanXoa(null);
    } finally {
      setDangXoa(false);
    }
  }, [donCanXoa, taiLai]);

  const renderItem = useCallback(
    ({ item }: { item: DonHangTomTat }) => {
      const daCat = item.trangThai === 'DA_CAT';
      const coTenDon = item.tenDon.trim() !== '';
      return (
        <Pressable
          onPress={() => router.push(`/don/${item.id}/hang-muc`)}
          style={styles.the}
          accessibilityRole="button"
          accessibilityLabel={`Mở đơn ${coTenDon ? item.tenDon : item.tenKhach}`}
        >
          <View style={styles.hangTren}>
            <View style={styles.cotTrai}>
              <Text style={styles.tenKhach} numberOfLines={2}>
                {coTenDon ? item.tenDon : item.tenKhach}
              </Text>
              {coTenDon ? (
                <Text style={styles.tenKhachPhu} numberOfLines={1}>
                  Khách: {item.tenKhach}
                </Text>
              ) : null}
              <Text style={styles.moTaVai} numberOfLines={2}>
                {item.tenVai} · Khổ {formatSo(item.khoCm)} cm
              </Text>
            </View>
            <Pressable
              onPress={() => void onDoiTrangThai(item)}
              accessibilityRole="button"
              accessibilityLabel={`Đổi trạng thái đơn của ${item.tenKhach}`}
              style={[styles.nutTrangThai, daCat ? styles.nutDaCat : styles.nutChuaCat]}
            >
              <Text style={[styles.chuTrangThai, daCat ? styles.chuDaCat : styles.chuChuaCat]}>
                {daCat ? 'Đã cắt' : 'Chưa cắt'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.hangGiua}>
            <Text style={styles.metMua}>
              {item.metCanMua != null ? formatMeters(item.metCanMua) : 'Chưa có hạng mục'}
            </Text>
            <Text style={styles.thongTinPhu}>
              {item.soHangMuc} hạng mục · {formatNgayGio(item.taoLuc)}
            </Text>
          </View>

          <View style={styles.hangTacVu}>
            <Pressable
              onPress={() => router.push(`/don/form?id=${item.id}`)}
              style={styles.nutPhu}
              accessibilityRole="button"
            >
              <Text style={styles.chuNutPhu}>Sửa đơn</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push(`/don/${item.id}/ket-qua`)}
              style={styles.nutPhu}
              accessibilityRole="button"
            >
              <Text style={styles.chuNutPhu}>Kết quả</Text>
            </Pressable>
            <Pressable
              onPress={() => setDonCanXoa(item)}
              style={[styles.nutPhu, styles.nutXoa]}
              accessibilityRole="button"
            >
              <Text style={styles.chuNutXoa}>Xóa</Text>
            </Pressable>
          </View>
        </Pressable>
      );
    },
    [onDoiTrangThai, router],
  );

  return (
    <View style={styles.nen}>
      <View style={styles.dau}>
        <TextField
          value={tuKhoa}
          onChangeText={setTuKhoa}
          placeholder="Tìm theo tên đơn hoặc tên khách..."
        />
        <View style={styles.hangChip}>
          {CHIP_TRANG_THAI.map((c) => {
            const chon = loc === c.gia;
            return (
              <Pressable
                key={c.gia}
                onPress={() => setLoc(c.gia)}
                accessibilityRole="radio"
                accessibilityState={{ selected: chon }}
                style={[styles.chip, chon && styles.chipChon]}
              >
                <Text style={[styles.chuChip, chon && styles.chuChipChon]}>{c.chu}</Text>
              </Pressable>
            );
          })}
        </View>
        {loi ? <Banner loai="loi" noiDung={loi} /> : null}
        {thongBao ? <Banner loai={thongBao.loai} noiDung={thongBao.text} /> : null}
      </View>

      <FlatList
        data={dsDon ?? []}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
        contentContainerStyle={styles.danhSach}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          dsDon ? (
            <View style={styles.trong}>
              <Text style={styles.chuTrong}>
                {tuKhoa.trim() || loc !== 'TAT_CA'
                  ? 'Không tìm thấy đơn hàng phù hợp.'
                  : 'Chưa có đơn hàng nào. Bấm "+ Tạo đơn" để bắt đầu.'}
              </Text>
            </View>
          ) : undefined
        }
      />

      <Pressable
        onPress={() => router.push('/don/form')}
        style={styles.fab}
        accessibilityRole="button"
        accessibilityLabel="Tạo đơn mới"
      >
        <Text style={styles.chuFab}>+ Tạo đơn</Text>
      </Pressable>

      <ConfirmDialog
        visible={!!donCanXoa}
        tieuDe="Xóa đơn hàng?"
        noiDung={
          donCanXoa
            ? `Xóa đơn của "${donCanXoa.tenKhach}" sẽ xóa toàn bộ hạng mục và lịch sử tính của đơn này. Không thể hoàn tác.`
            : ''
        }
        nhanXacNhan="Xóa đơn"
        nguyHiem
        loading={dangXoa}
        onXacNhan={() => void onXacNhanXoa()}
        onHuy={() => setDonCanXoa(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  nen: { flex: 1, backgroundColor: colors.nenPhu },
  dau: { padding: 12, paddingBottom: 4, backgroundColor: colors.nen, borderBottomWidth: 1, borderBottomColor: colors.vien },
  hangChip: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  chip: {
    flex: 1,
    minHeight: 44,
    borderRadius: kichThuoc.bo,
    borderWidth: 2,
    borderColor: colors.vien,
    backgroundColor: colors.nen,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  chipChon: { backgroundColor: colors.nhan, borderColor: colors.nhan },
  chuChip: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.chu },
  chuChipChon: { color: '#FFFFFF' },
  danhSach: { padding: 12, paddingBottom: 96, gap: 12 },
  the: {
    backgroundColor: colors.nen,
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    padding: 14,
    gap: 10,
  },
  hangTren: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cotTrai: { flex: 1, gap: 4 },
  tenKhach: { fontSize: fontSize.vua, fontWeight: '700', color: colors.chu },
  tenKhachPhu: { fontSize: fontSize.toiThieu, fontWeight: '600', color: colors.chu },
  moTaVai: { fontSize: fontSize.toiThieu, color: colors.chuPhu },
  nutTrangThai: {
    minHeight: 44,
    minWidth: 96,
    paddingHorizontal: 12,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nutChuaCat: { backgroundColor: colors.canhBaoNen, borderColor: colors.canhBaoChu },
  nutDaCat: { backgroundColor: '#CCFBF1', borderColor: colors.phu },
  chuTrangThai: { fontSize: fontSize.toiThieu, fontWeight: '700' },
  chuChuaCat: { color: colors.canhBaoChu },
  chuDaCat: { color: colors.phu },
  hangGiua: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  metMua: { fontSize: 22, fontWeight: '800', color: colors.nhan },
  thongTinPhu: { fontSize: fontSize.toiThieu, color: colors.chuPhu },
  hangTacVu: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.nenPhu,
  },
  nutPhu: {
    flex: 1,
    minHeight: 44,
    borderRadius: kichThuoc.bo,
    borderWidth: 1.5,
    borderColor: colors.nhan,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.nen,
  },
  nutXoa: { borderColor: colors.loi },
  chuNutPhu: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.nhan },
  chuNutXoa: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.loi },
  trong: { padding: 32, alignItems: 'center' },
  chuTrong: { fontSize: fontSize.vua, color: colors.chuPhu, textAlign: 'center', lineHeight: 26 },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 20,
    minHeight: 54,
    paddingHorizontal: 22,
    borderRadius: 27,
    backgroundColor: colors.nhan,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  chuFab: { color: '#FFFFFF', fontSize: fontSize.vua, fontWeight: '800' },
});
