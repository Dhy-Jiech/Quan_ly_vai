import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { getDb } from '@/data/db';
import { thongBaoLoi } from '@/data/errors';
import { listKhach, suaKhach, themKhach, xoaKhach, type KhachDong } from '@/data/repositories/khachRepo';
import { Banner } from '@/ui/components/Banner';
import { ConfirmDialog } from '@/ui/components/ConfirmDialog';
import { FormModal } from '@/ui/components/FormModal';
import { PrimaryButton } from '@/ui/components/PrimaryButton';
import { SecondaryButton } from '@/ui/components/SecondaryButton';
import { TextField } from '@/ui/components/TextField';
import { useTaiDuLieu } from '@/ui/hooks/useTaiDuLieu';
import { colors, fontSize, kichThuoc } from '@/ui/theme';

export default function KhachScreen() {
  const [tuKhoa, setTuKhoa] = useState('');
  const tai = useCallback((db: Parameters<typeof listKhach>[0]) => listKhach(db, tuKhoa), [tuKhoa]);
  const { data, loi: loiTai, taiLai } = useTaiDuLieu(tai);

  const [moForm, setMoForm] = useState(false);
  const [dangSua, setDangSua] = useState<number | null>(null);
  const [ten, setTen] = useState('');
  const [loiTen, setLoiTen] = useState<string | undefined>();
  const [dangLuu, setDangLuu] = useState(false);
  const [xoa, setXoa] = useState<KhachDong | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const moThem = () => {
    setDangSua(null);
    setTen('');
    setLoiTen(undefined);
    setMoForm(true);
  };
  const moSua = (k: KhachDong) => {
    setDangSua(k.id);
    setTen(k.ten);
    setLoiTen(undefined);
    setMoForm(true);
  };

  const luu = async () => {
    if (ten.trim() === '') {
      setLoiTen('Nhập tên khách');
      return;
    }
    setDangLuu(true);
    try {
      const db = await getDb();
      if (dangSua === null) await themKhach(db, ten);
      else await suaKhach(db, dangSua, ten);
      setMoForm(false);
      await taiLai();
    } catch (e) {
      setLoiTen(thongBaoLoi(e));
    } finally {
      setDangLuu(false);
    }
  };

  const xacNhanXoa = async () => {
    if (!xoa) return;
    try {
      await xoaKhach(await getDb(), xoa.id);
      setThongBao(null);
      await taiLai();
    } catch (e) {
      setThongBao(thongBaoLoi(e));
    } finally {
      setXoa(null);
    }
  };

  return (
    <View style={styles.khung}>
      <View style={styles.dau}>
        <TextField value={tuKhoa} onChangeText={setTuKhoa} placeholder="Tìm theo tên khách" />
        <PrimaryButton nhan="+ Thêm khách mới" onPress={moThem} />
        {loiTai ? <Banner loai="loi" noiDung={loiTai} /> : null}
        {thongBao ? <Banner loai="loi" noiDung={thongBao} /> : null}
      </View>

      <FlatList
        data={data ?? []}
        keyExtractor={(k) => String(k.id)}
        contentContainerStyle={styles.danhSach}
        initialNumToRender={12}
        windowSize={7}
        ListEmptyComponent={data ? <Text style={styles.trong}>Chưa có khách nào.</Text> : undefined}
        renderItem={({ item: k }) => (
          <View style={styles.the}>
            <Text style={styles.ten}>{k.ten}</Text>
            <Text style={styles.dong}>{k.soDon} đơn</Text>
            {k.soDon > 0 ? <Text style={styles.phu}>Khách đã có đơn nên không xóa được</Text> : null}
            <View style={styles.nut}>
              <View style={styles.cot}>
                <SecondaryButton nhan="Sửa tên" onPress={() => moSua(k)} />
              </View>
              <View style={styles.cot}>
                <SecondaryButton nhan="Xóa" nguyHiem disabled={k.soDon > 0} onPress={() => setXoa(k)} />
              </View>
            </View>
          </View>
        )}
      />

      <FormModal
        visible={moForm}
        tieuDe={dangSua === null ? 'Thêm khách mới' : 'Sửa tên khách'}
        onDong={() => setMoForm(false)}
        chanTrang={
          <>
            <View style={styles.cot}>
              <SecondaryButton nhan="Hủy" onPress={() => setMoForm(false)} disabled={dangLuu} />
            </View>
            <View style={styles.cot}>
              <PrimaryButton nhan="Lưu" onPress={() => void luu()} loading={dangLuu} />
            </View>
          </>
        }
      >
        <TextField nhan="Tên khách *" value={ten} onChangeText={setTen} loi={loiTen} autoFocus />
      </FormModal>

      <ConfirmDialog
        visible={xoa !== null}
        tieuDe="Xóa khách?"
        noiDung={`Xóa khách "${xoa?.ten ?? ''}"? Thao tác này không hoàn tác được.`}
        nhanXacNhan="Xóa"
        nguyHiem
        onXacNhan={() => void xacNhanXoa()}
        onHuy={() => setXoa(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  khung: { flex: 1, backgroundColor: colors.nen },
  dau: { padding: 16, paddingBottom: 4 },
  danhSach: { padding: 16, paddingTop: 8, gap: 12 },
  trong: { fontSize: fontSize.vua, color: colors.chuPhu, textAlign: 'center', marginTop: 24 },
  the: { borderWidth: 1, borderColor: colors.vien, borderRadius: kichThuoc.bo, padding: 14, gap: 4 },
  ten: { fontSize: fontSize.tieuDe - 2, fontWeight: '700', color: colors.chu },
  dong: { fontSize: fontSize.toiThieu, color: colors.chu },
  phu: { fontSize: fontSize.toiThieu, color: colors.chuPhu },
  nut: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cot: { flex: 1 },
});
