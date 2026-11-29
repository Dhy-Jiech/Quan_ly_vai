import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fontSize, kichThuoc } from '../theme';

interface Props {
  nhan: string;
  donVi?: string; // cm, %, đ/m
  value: string;
  onChangeText: (t: string) => void;
  loi?: string;
}

/** Ô nhập số thập phân: `decimal-pad`, gõ được cả `,` lẫn `.`; đơn vị bên phải; lỗi đỏ bên dưới. */
export function DecimalInput({ nhan, donVi, value, onChangeText, loi }: Props) {
  return (
    <View style={styles.khung}>
      <Text style={styles.nhan}>{nhan}</Text>
      <View style={[styles.hang, !!loi && styles.hangLoi]}>
        <TextInput
          style={styles.o}
          keyboardType="decimal-pad"
          value={value}
          onChangeText={onChangeText}
          accessibilityLabel={nhan}
          placeholderTextColor={colors.chuPhu}
        />
        {donVi ? <Text style={styles.donVi}>{donVi}</Text> : null}
      </View>
      {loi ? (
        <Text accessibilityRole="alert" style={styles.loi}>
          {loi}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  khung: { marginBottom: kichThuoc.khoangCach },
  nhan: { fontSize: fontSize.toiThieu, fontWeight: '600', color: colors.chu, marginBottom: 4 },
  hang: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: kichThuoc.nutChinh,
    borderWidth: 2,
    borderColor: colors.vien,
    borderRadius: kichThuoc.bo,
    backgroundColor: colors.nen,
    paddingHorizontal: 12,
  },
  hangLoi: { borderColor: colors.loi, backgroundColor: colors.loiNen },
  o: { flex: 1, fontSize: fontSize.vua, color: colors.chu, minHeight: kichThuoc.nutCaoToiThieu },
  donVi: { fontSize: fontSize.toiThieu, fontWeight: '700', color: colors.chuPhu, marginLeft: 8 },
  loi: { fontSize: fontSize.toiThieu, fontWeight: '600', color: colors.loi, marginTop: 4 },
});
