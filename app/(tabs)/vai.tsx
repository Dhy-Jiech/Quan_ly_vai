import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { datAnVai, listVai, suaVai, themVai, xoaVai, type VaiDong } from '@/data/repositories/vaiRepo';
import { getDb } from '@/data/db';
import { thongBaoLoi } from '@/data/errors';
import { formatSo, formatTien } from '@/domain/formatters';
import { phanTichFormVai, type FormVai, type LoiFormVai } from '@/domain/validators';
import { Banner } from '@/ui/components/Banner';
import { ConfirmDialog } from '@/ui/components/ConfirmDialog';
import { DecimalInput } from '@/ui/components/DecimalInput';
import { FormModal } from '@/ui/components/FormModal';
import { PrimaryButton } from '@/ui/components/PrimaryButton';
import { SecondaryButton } from '@/ui/components/SecondaryButton';
import { SegmentedControl } from '@/ui/components/SegmentedControl';
import { SwitchRow } from '@/ui/components/SwitchRow';
import { TextField } from '@/ui/components/TextField';
import { useTaiDuLieu } from '@/ui/hooks/useTaiDuLieu';
import { colors, fontSize, kichThuoc } from '@/ui/theme';

const FORM_TRONG: FormVai = {
  ten: '',
  mau: '',
  loai: 'VAI',
  coChieu: false,
  kho: '',
  donGia: '0',
  haoHut: '5',
  duPhong: '0',
};

function formTuVai(v: VaiDong): FormVai {
  return {
    ten: v.ten,
    mau: v.mau,
    loai: v.loai,
    coChieu: v.coChieu,
    kho: formatSo(v.khoMacDinhCm),
    donGia: String(v.donGia),
    haoHut: formatSo(v.haoHutPct),
    duPhong: formatSo(v.duPhongCm),
  };
}

export default function VaiScreen() {
  const [tuKhoa, setTuKhoa] = useState('');
  const [hienAn, setHienAn] = useState(false);
  const tai = useCallback(
    (db: Parameters<typeof listVai>[0]) => listVai(db, { tuKhoa, hienDaAn: hienAn }),
    [tuKhoa, hienAn],
  );
  const { data, loi: loiTai, taiLai } = useTaiDuLieu(tai);

  const [form, setForm] = useState<FormVai>(FORM_TRONG);
  const [dangSua, setDangSua] = useState<number | null>(null);
  const [moForm, setMoForm] = useState(false);
  const [loiForm, setLoiForm] = useState<LoiFormVai>({});
  const [loiLuu, setLoiLuu] = useState<string | null>(null);
  const [dangLuu, setDangLuu] = useState(false);
  const [xoa, setXoa] = useState<VaiDong | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const moThem = () => {
    setForm(FORM_TRONG);
    setDangSua(null);
    setLoiForm({});
    setLoiLuu(null);
    setMoForm(true);
  };
  const moSua = (v: VaiDong) => {
    setForm(formTuVai(v));
    setDangSua(v.id);
    setLoiForm({});
    setLoiLuu(null);
    setMoForm(true);
  };
  const dat = <K extends keyof FormVai>(k: K, v: FormVai[K]) => setForm((f) => ({ ...f, [k]: v }));

  const luu = async () => {
    const kq = phanTichFormVai(form);
    setLoiForm(kq.loi);
    if (!kq.giaTri) return;
    setDangLuu(true);
    try {
      const db = await getDb();
      if (dangSua === null) await themVai(db, kq.giaTri);
      else await suaVai(db, dangSua, kq.giaTri);
      setMoForm(false);
      setThongBao(null);
      await taiLai();
    } catch (e) {
      setLoiLuu(thongBaoLoi(e));
    } finally {
      setDangLuu(false);
    }
  };

  const doiAn = async (v: VaiDong) => {
    try {
      await datAnVai(await getDb(), v.id, !v.an);
      setThongBao(null);
      await taiLai();
    } catch (e) {
      setThongBao(thongBaoLoi(e));
    }
  };

  const xacNhanXoa = async () => {
    if (!xoa) return;
    try {
      await xoaVai(await getDb(), xoa.id);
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
        <TextField value={tuKhoa} onChangeText={setTuKhoa} placeholder="Tìm theo tên hoặc màu vải" />
        <SwitchRow nhan="Hiện cả vải đã ẩn" value={hienAn} onChange={setHienAn} />
        <PrimaryButton nhan="+ Thêm vải / da mới" onPress={moThem} />
        {loiTai ? <Banner loai="loi" noiDung={loiTai} /> : null}
        {thongBao ? <Banner loai="loi" noiDung={thongBao} /> : null}
      </View>

      <FlatList
        data={data ?? []}
        keyExtractor={(v) => String(v.id)}
        contentContainerStyle={styles.danhSach}
        initialNumToRender={10}
        windowSize={7}
        ListEmptyComponent={
          data ? <Text style={styles.trong}>Chưa có vải nào. Bấm “+ Thêm vải / da mới”.</Text> : undefined
        }
        renderItem={({ item: v }) => (
          <View style={[styles.the, v.an && styles.theAn]}>
            <Text style={styles.ten}>
              {v.ten}
              {v.mau ? ` — ${v.mau}` : ''}
              {v.an ? '  (đã ẩn)' : ''}
            </Text>
            <Text style={styles.dong}>
              {v.loai === 'DA' ? 'Da' : 'Vải'} · {v.coChieu ? 'Có chiều' : 'Không chiều'} · Khổ{' '}
              {formatSo(v.khoMacDinhCm)} cm
            </Text>
            <Text style={styles.dong}>
              {formatTien(v.donGia)}/m · Hao hụt {formatSo(v.haoHutPct)}% · Dự phòng {formatSo(v.duPhongCm)} cm
            </Text>
            {v.soDon > 0 ? <Text style={styles.phu}>Đã dùng trong {v.soDon} đơn</Text> : null}
            <View style={styles.nut}>
              <View style={styles.cot}>
                <SecondaryButton nhan="Sửa" onPress={() => moSua(v)} />
              </View>
              <View style={styles.cot}>
                {v.soDon > 0 ? (
                  <SecondaryButton nhan={v.an ? 'Hiện lại' : 'Ẩn'} onPress={() => void doiAn(v)} />
                ) : (
                  <SecondaryButton nhan="Xóa" nguyHiem onPress={() => setXoa(v)} />
                )}
              </View>
            </View>
          </View>
        )}
      />

      <FormModal
        visible={moForm}
        tieuDe={dangSua === null ? 'Thêm vải / da mới' : 'Sửa vải / da'}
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
        {loiLuu ? <Banner loai="loi" noiDung={loiLuu} /> : null}
        <TextField nhan="Tên vải *" value={form.ten} onChangeText={(t) => dat('ten', t)} loi={loiForm.ten} />
        <TextField nhan="Màu" value={form.mau} onChangeText={(t) => dat('mau', t)} />
        <SegmentedControl
          nhan="Loại"
          value={form.loai}
          onChange={(v) => dat('loai', v)}
          lua={[
            { gia: 'VAI', chu: 'Vải' },
            { gia: 'DA', chu: 'Da' },
          ]}
        />
        <SegmentedControl
          nhan="Chiều vải"
          value={form.coChieu ? 'CO' : 'KHONG'}
          onChange={(v) => dat('coChieu', v === 'CO')}
          lua={[
            { gia: 'KHONG', chu: 'Không chiều' },
            { gia: 'CO', chu: 'Có chiều' },
          ]}
        />
        <DecimalInput nhan="Khổ mặc định *" donVi="cm" value={form.kho} onChangeText={(t) => dat('kho', t)} loi={loiForm.kho} />
        <DecimalInput nhan="Đơn giá *" donVi="đ/m" value={form.donGia} onChangeText={(t) => dat('donGia', t)} loi={loiForm.donGia} />
        <DecimalInput nhan="Hao hụt" donVi="%" value={form.haoHut} onChangeText={(t) => dat('haoHut', t)} loi={loiForm.haoHut} />
        <DecimalInput nhan="Dự phòng" donVi="cm" value={form.duPhong} onChangeText={(t) => dat('duPhong', t)} loi={loiForm.duPhong} />
      </FormModal>

      <ConfirmDialog
        visible={xoa !== null}
        tieuDe="Xóa vải?"
        noiDung={`Xóa "${xoa?.ten ?? ''}${xoa?.mau ? ' — ' + xoa.mau : ''}"? Thao tác này không hoàn tác được.`}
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
  the: {
    borderWidth: 1,
    borderColor: colors.vien,
    borderRadius: kichThuoc.bo,
    padding: 14,
    gap: 4,
    backgroundColor: colors.nen,
  },
  theAn: { backgroundColor: colors.nenPhu },
  ten: { fontSize: fontSize.tieuDe - 2, fontWeight: '700', color: colors.chu },
  dong: { fontSize: fontSize.toiThieu, color: colors.chu },
  phu: { fontSize: fontSize.toiThieu, color: colors.chuPhu },
  nut: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cot: { flex: 1 },
});
