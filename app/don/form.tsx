import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { getDb } from '../../src/data/db';
import { thongBaoLoi } from '../../src/data/errors';
import { getDonHang, suaDonHang, taoDonHang, taoDonHangKemHangMuc } from '../../src/data/repositories/donHangRepo';
import { listKhach, themKhach, type KhachDong } from '../../src/data/repositories/khachRepo';
import { getVai, listVai, type VaiDong } from '../../src/data/repositories/vaiRepo';
import { boDau, formatSo, formatTien, parseVietnameseDecimal } from '../../src/domain/formatters';
import type { HangMuc } from '../../src/domain/types';
import { Banner } from '../../src/ui/components/Banner';
import { DecimalInput } from '../../src/ui/components/DecimalInput';
import { FormModal } from '../../src/ui/components/FormModal';
import { PrimaryButton } from '../../src/ui/components/PrimaryButton';
import { SecondaryButton } from '../../src/ui/components/SecondaryButton';
import { TextField } from '../../src/ui/components/TextField';
import { VaiThumbnail } from '../../src/ui/components/VaiThumbnail';
import { clearReuseHangMuc, getReuseHangMuc } from '../../src/ui/reuseDraft';
import { colors, fontSize, kichThuoc } from '../../src/ui/theme';

export default function DonFormScreen() {
  const router = useRouter();
  const { id, dungLai } = useLocalSearchParams<{ id?: string; dungLai?: string }>();
  const donId = id ? Number(id) : null;
  const dangSua = donId != null && Number.isInteger(donId) && donId > 0;
  const [reuseItems] = useState<HangMuc[] | null>(() => (!dangSua && dungLai === '1' ? getReuseHangMuc() : null));

  const [dsKhach, setDsKhach] = useState<KhachDong[]>([]);
  const [dsVai, setDsVai] = useState<VaiDong[]>([]);
  const [khachChon, setKhachChon] = useState<KhachDong | null>(null);
  const [vaiChon, setVaiChon] = useState<VaiDong | null>(null);
  const [tenDon, setTenDon] = useState('');

  const [khoText, setKhoText] = useState('');
  const [kText, setKText] = useState('2');
  const [haoHutText, setHaoHutText] = useState('5');
  const [duPhongText, setDuPhongText] = useState('0');
  const [ghiChu, setGhiChu] = useState('');

  const [loiChung, setLoiChung] = useState<string | null>(null);
  const [loiTruong, setLoiTruong] = useState<Record<string, string>>({});
  const [dangLuu, setDangLuu] = useState(false);

  // Modal chọn khách
  const [moChonKhach, setMoChonKhach] = useState(false);
  const [timKhach, setTimKhach] = useState('');

  // Modal thêm nhanh khách (FR-KH-04)
  const [moThemNhanhKhach, setMoThemNhanhKhach] = useState(false);
  const [tenKhachMoi, setTenKhachMoi] = useState('');
  const [loiKhachMoi, setLoiKhachMoi] = useState<string | undefined>(undefined);
  const [dangThemKhach, setDangThemKhach] = useState(false);

  // Modal chọn vải
  const [moChonVai, setMoChonVai] = useState(false);
  const [timVai, setTimVai] = useState('');

  const taiDuLieu = useCallback(async () => {
    try {
      const db = await getDb();
      const [khachs, vais] = await Promise.all([listKhach(db), listVai(db, { hienDaAn: false })]);
      setDsKhach(khachs);

      if (dangSua && donId != null) {
        const don = await getDonHang(db, donId);
        if (!don) {
          setLoiChung('Không tìm thấy đơn hàng');
          return;
        }
        const kh = khachs.find((k) => k.id === don.khachHangId) ?? { id: don.khachHangId, ten: don.tenKhach, soDon: 1 };
        setKhachChon(kh);

        let dsVaiHopLe = vais;
        let vaiHienTai = vais.find((v) => v.id === don.vaiId) ?? null;
        if (!vaiHienTai) {
          const vaiAn = await getVai(db, don.vaiId);
          if (vaiAn) {
            vaiHienTai = vaiAn;
            dsVaiHopLe = [vaiAn, ...vais];
          }
        }
        setDsVai(dsVaiHopLe);
        setVaiChon(vaiHienTai);
        setTenDon(don.tenDon);
        setKhoText(formatSo(don.khoCm));
        setKText(formatSo(don.kCm));
        setHaoHutText(formatSo(don.haoHutPct));
        setDuPhongText(formatSo(don.duPhongCm));
        setGhiChu(don.ghiChu);
      } else {
        setDsVai(vais);
      }
      setLoiChung(null);
    } catch (e) {
      setLoiChung(thongBaoLoi(e));
    }
  }, [dangSua, donId]);

  useEffect(() => {
    void taiDuLieu();
  }, [taiDuLieu]);

  const onChonVai = (v: VaiDong) => {
    setVaiChon(v);
    setKhoText(formatSo(v.khoMacDinhCm));
    setMoChonVai(false);
    setTimVai('');
  };

  const onThemNhanhKhach = async () => {
    const ten = tenKhachMoi.trim();
    if (!ten) {
      setLoiKhachMoi('Vui lòng nhập tên khách hàng');
      return;
    }
    setDangThemKhach(true);
    try {
      const db = await getDb();
      const newId = await themKhach(db, ten);
      const moi: KhachDong = { id: newId, ten, soDon: 0 };
      setDsKhach((prev) => [...prev, moi].sort((a, b) => a.ten.localeCompare(b.ten, 'vi')));
      setKhachChon(moi);
      setTenKhachMoi('');
      setLoiKhachMoi(undefined);
      setMoThemNhanhKhach(false);
    } catch (e) {
      setLoiKhachMoi(thongBaoLoi(e));
    } finally {
      setDangThemKhach(false);
    }
  };

  const onTiepTuc = async () => {
    const errs: Record<string, string> = {};
    if (!khachChon) errs.khach = 'Vui lòng chọn khách hàng';
    if (!vaiChon) errs.vai = 'Vui lòng chọn vải hoặc da';

    const kho = parseVietnameseDecimal(khoText);
    if (kho == null || kho <= 0) errs.kho = 'Khổ lô phải lớn hơn 0';

    const k = parseVietnameseDecimal(kText);
    if (k == null || k < 0) errs.k = 'Khớp nối k phải ≥ 0';

    const hao = parseVietnameseDecimal(haoHutText);
    if (hao == null || hao < 0 || hao > 100) errs.hao = 'Hao hụt phải từ 0 đến 100%';

    const dp = parseVietnameseDecimal(duPhongText);
    if (dp == null || dp < 0) errs.dp = 'Dự phòng phải ≥ 0';

    setLoiTruong(errs);
    if (Object.keys(errs).length > 0 || !khachChon || !vaiChon || kho == null || k == null || hao == null || dp == null) {
      return;
    }

    setDangLuu(true);
    setLoiChung(null);
    try {
      const db = await getDb();
      const payload = {
        khachHangId: khachChon.id,
        vaiId: vaiChon.id,
        tenDon,
        khoCm: kho,
        kCm: k,
        haoHutPct: hao,
        duPhongCm: dp,
        ghiChu,
      };
      let targetId: number;
      if (dangSua && donId != null) {
        await suaDonHang(db, donId, payload);
        targetId = donId;
      } else if (reuseItems && reuseItems.length > 0) {
        targetId = await taoDonHangKemHangMuc(db, payload, reuseItems);
        clearReuseHangMuc();
      } else {
        targetId = await taoDonHang(db, payload);
      }
      router.replace(`/don/${targetId}/hang-muc`);
    } catch (e) {
      setLoiChung(thongBaoLoi(e));
    } finally {
      setDangLuu(false);
    }
  };

  const khachLoc = useMemo(() => {
    const kw = boDau(timKhach).trim();
    return dsKhach.filter((k) => kw === '' || boDau(k.ten).includes(kw));
  }, [dsKhach, timKhach]);

  const vaiLoc = useMemo(() => {
    const kw = boDau(timVai).trim();
    return dsVai.filter((v) => kw === '' || boDau(v.ten).includes(kw));
  }, [dsVai, timVai]);

  return (
    <KeyboardAvoidingView style={styles.nen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: dangSua ? 'Sửa thông tin đơn' : 'Tạo đơn mới' }} />
      <ScrollView contentContainerStyle={styles.noiDung} keyboardShouldPersistTaps="handled">
        {reuseItems && reuseItems.length > 0 ? (
          <View style={styles.trangThaiDungLai}>
            <Text style={styles.chuDungLai}>
              Đang dùng lại kích thước bộ đệm ({reuseItems.length} hạng mục) để tạo đơn mới
            </Text>
          </View>
        ) : null}
        {loiChung ? <Banner loai="loi" noiDung={loiChung} /> : null}

        <TextField
          nhan="Tên đơn hàng"
          value={tenDon}
          onChangeText={setTenDon}
          placeholder="Ví dụ: Bộ góc phòng khách tầng 1"
        />

        {/* Chọn khách hàng + nút + Nhanh */}
        <View style={styles.nhom}>
          <Text style={styles.nhan}>Khách hàng *</Text>
          <View style={styles.hangChon}>
            <Pressable
              onPress={() => setMoChonKhach(true)}
              style={[styles.oChon, !!loiTruong.khach && styles.oLoi]}
              accessibilityRole="button"
              accessibilityLabel="Chọn khách hàng"
            >
              <Text style={khachChon ? styles.chuGiaTri : styles.chuGoiY} numberOfLines={1}>
                {khachChon ? khachChon.ten : 'Chạm để chọn khách...'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setTenKhachMoi('');
                setLoiKhachMoi(undefined);
                setMoThemNhanhKhach(true);
              }}
              style={styles.nutNhanh}
              accessibilityRole="button"
              accessibilityLabel="Thêm nhanh khách hàng"
            >
              <Text style={styles.chuNutNhanh}>+ Nhanh</Text>
            </Pressable>
          </View>
          {loiTruong.khach ? <Text style={styles.loi}>{loiTruong.khach}</Text> : null}
        </View>

        {/* Chọn vải / da */}
        <View style={styles.nhom}>
          <Text style={styles.nhan}>Vải / Da *</Text>
          <Pressable
            onPress={() => setMoChonVai(true)}
            style={[styles.oChon, !!loiTruong.vai && styles.oLoi]}
            accessibilityRole="button"
            accessibilityLabel="Chọn vải hoặc da"
          >
            <Text style={vaiChon ? styles.chuGiaTri : styles.chuGoiY} numberOfLines={2}>
              {vaiChon
                ? `${vaiChon.ten} (${vaiChon.loai === 'DA' ? 'Da' : 'Vải'}${vaiChon.an ? ' · Đã ẩn' : ''})`
                : 'Chạm để chọn vải / da...'}
            </Text>
          </Pressable>
          {vaiChon ? (
            <Text style={styles.goiYPhu}>
              Đơn giá: {formatTien(vaiChon.donGia)}/m · {vaiChon.coChieu ? 'Có chiều' : 'Không chiều'}
            </Text>
          ) : null}
          {loiTruong.vai ? <Text style={styles.loi}>{loiTruong.vai}</Text> : null}
        </View>

        <DecimalInput nhan="Khổ lô *" donVi="cm" value={khoText} onChangeText={setKhoText} loi={loiTruong.kho} />
        <DecimalInput nhan="Khớp nối k" donVi="cm" value={kText} onChangeText={setKText} loi={loiTruong.k} />
        <DecimalInput nhan="Hao hụt" donVi="%" value={haoHutText} onChangeText={setHaoHutText} loi={loiTruong.hao} />
        <DecimalInput nhan="Dự phòng" donVi="cm" value={duPhongText} onChangeText={setDuPhongText} loi={loiTruong.dp} />
        <TextField nhan="Ghi chú" value={ghiChu} onChangeText={setGhiChu} placeholder="Ví dụ: giao thứ 6, may viền nổi..." />
      </ScrollView>

      <View style={styles.chan}>
        <PrimaryButton
          nhan="Tiếp tục: Nhập hạng mục →"
          loading={dangLuu}
          onPress={() => void onTiepTuc()}
        />
      </View>

      {/* Modal chọn khách hàng */}
      <FormModal
        visible={moChonKhach}
        tieuDe="Chọn khách hàng"
        onDong={() => setMoChonKhach(false)}
        chanTrang={
          <View style={styles.cot}>
            <SecondaryButton nhan="Đóng" onPress={() => setMoChonKhach(false)} />
          </View>
        }
      >
        <TextField value={timKhach} onChangeText={setTimKhach} placeholder="Tìm theo tên khách..." />
        <FlatList
          data={khachLoc}
          scrollEnabled={false}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                setKhachChon(item);
                setMoChonKhach(false);
                setTimKhach('');
              }}
              style={[styles.dongChon, khachChon?.id === item.id && styles.dongDangChon]}
            >
              <Text style={styles.tenDongChon}>{item.ten}</Text>
              <Text style={styles.phuDongChon}>{item.soDon} đơn</Text>
            </Pressable>
          )}
          ListEmptyComponent={<Text style={styles.chuTrong}>Chưa có khách phù hợp. Dùng "+ Nhanh" để thêm mới.</Text>}
        />
      </FormModal>

      {/* Modal thêm nhanh khách */}
      <FormModal
        visible={moThemNhanhKhach}
        tieuDe="Thêm nhanh khách hàng"
        onDong={() => setMoThemNhanhKhach(false)}
        chanTrang={
          <>
            <View style={styles.cot}>
              <SecondaryButton nhan="Hủy" onPress={() => setMoThemNhanhKhach(false)} disabled={dangThemKhach} />
            </View>
            <View style={styles.cot}>
              <PrimaryButton nhan="Lưu & Chọn" loading={dangThemKhach} onPress={() => void onThemNhanhKhach()} />
            </View>
          </>
        }
      >
        <TextField
          nhan="Tên khách hàng *"
          value={tenKhachMoi}
          onChangeText={setTenKhachMoi}
          placeholder="Ví dụ: Anh Hùng, Chị Mai..."
          loi={loiKhachMoi}
          autoFocus
        />
      </FormModal>

      {/* Modal chọn vải / da */}
      <FormModal
        visible={moChonVai}
        tieuDe="Chọn vải / da"
        onDong={() => setMoChonVai(false)}
        chanTrang={
          <View style={styles.cot}>
            <SecondaryButton nhan="Đóng" onPress={() => setMoChonVai(false)} />
          </View>
        }
      >
        <TextField value={timVai} onChangeText={setTimVai} placeholder="Tìm theo tên vải..." />
        <FlatList
          data={vaiLoc}
          scrollEnabled={false}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onChonVai(item)}
              style={[styles.dongChon, styles.dongChonVai, vaiChon?.id === item.id && styles.dongDangChon]}
            >
              <VaiThumbnail uri={item.anhUri} size={56} />
              <View style={styles.cot}>
                <Text style={styles.tenDongChon}>
                  {item.ten}
                  {item.an ? ' (Đã ẩn)' : ''}
                </Text>
                <Text style={styles.phuDongChon}>
                  {item.loai === 'DA' ? 'Da' : 'Vải'} · {item.coChieu ? 'Có chiều' : 'Không chiều'} · Khổ{' '}
                  {formatSo(item.khoMacDinhCm)} cm · {formatTien(item.donGia)}/m
                </Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <Text style={styles.chuTrong}>Chưa có vải/da nào. Vào tab Vải để thêm danh mục vải trước.</Text>
          }
        />
      </FormModal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  nen: { flex: 1, backgroundColor: colors.nen },
  noiDung: { padding: 16, paddingBottom: 28 },
  trangThaiDungLai: {
    backgroundColor: '#EFF6FF',
    borderColor: colors.nhan,
    borderWidth: 1.5,
    borderRadius: kichThuoc.bo,
    padding: 12,
    marginBottom: kichThuoc.khoangCach,
  },
  chuDungLai: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.nhan },
  nhom: { marginBottom: kichThuoc.khoangCach },
  nhan: { fontSize: fontSize.toiThieu, fontWeight: '600', color: colors.chu, marginBottom: 4 },
  hangChon: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  oChon: {
    flex: 1,
    minHeight: kichThuoc.nutChinh,
    borderWidth: 2,
    borderColor: colors.vien,
    borderRadius: kichThuoc.bo,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
    backgroundColor: colors.nen,
  },
  oLoi: { borderColor: colors.loi, backgroundColor: colors.loiNen },
  chuGiaTri: { fontSize: fontSize.vua, color: colors.chu, fontWeight: '600' },
  chuGoiY: { fontSize: fontSize.vua, color: colors.chuPhu },
  goiYPhu: { fontSize: fontSize.toiThieu, color: colors.chuPhu, marginTop: 4 },
  nutNhanh: {
    minHeight: kichThuoc.nutChinh,
    paddingHorizontal: 14,
    borderRadius: kichThuoc.bo,
    backgroundColor: colors.phu,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chuNutNhanh: { color: '#FFFFFF', fontSize: fontSize.toiThieu, fontWeight: '700' },
  loi: { fontSize: fontSize.toiThieu, fontWeight: '600', color: colors.loi, marginTop: 4 },
  chan: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.vien,
    backgroundColor: colors.nen,
  },
  cot: { flex: 1 },
  dongChon: {
    minHeight: 56,
    padding: 12,
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    marginBottom: 8,
    backgroundColor: colors.nen,
    justifyContent: 'center',
  },
  dongDangChon: { borderColor: colors.nhan, borderWidth: 2, backgroundColor: '#EFF6FF' },
  dongChonVai: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tenDongChon: { fontSize: fontSize.vua, fontWeight: '700', color: colors.chu },
  phuDongChon: { fontSize: fontSize.toiThieu, color: colors.chuPhu, marginTop: 2 },
  chuTrong: { fontSize: fontSize.toiThieu, color: colors.chuPhu, textAlign: 'center', padding: 16 },
});
