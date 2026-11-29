import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, kichThuoc } from '../theme';

interface Props {
  loai: 'ok' | 'loi' | 'canhBao';
  noiDung: string;
}

/** Thông báo trên màn hình (thành công / lỗi / cảnh báo). */
export function Banner({ loai, noiDung }: Props) {
  const m = {
    ok: { nen: colors.thanhCongNen, chu: colors.thanhCongChu },
    loi: { nen: colors.loiNen, chu: colors.loi },
    canhBao: { nen: colors.canhBaoNen, chu: colors.canhBaoChu },
  }[loai];
  return (
    <View accessibilityRole="alert" style={[styles.khung, { backgroundColor: m.nen, borderColor: m.chu }]}>
      <Text style={[styles.chu, { color: m.chu }]}>{noiDung}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  khung: { padding: 12, borderRadius: kichThuoc.bo, borderWidth: 1, marginBottom: kichThuoc.khoangCach },
  chu: { fontSize: fontSize.toiThieu, fontWeight: '600' },
});

