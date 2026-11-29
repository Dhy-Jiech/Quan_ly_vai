import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fontSize, kichThuoc } from '../theme';

interface Props {
  nhan?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  loi?: string;
  autoFocus?: boolean;
}

/** Ô nhập chữ (tên, tìm kiếm). */
export function TextField({ nhan, value, onChangeText, placeholder, loi, autoFocus }: Props) {
  return (
    <View style={styles.khung}>
      {nhan ? <Text style={styles.nhan}>{nhan}</Text> : null}
      <TextInput
        style={[styles.o, !!loi && styles.oLoi]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.chuPhu}
        accessibilityLabel={nhan ?? placeholder}
        autoFocus={autoFocus}
      />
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
  o: {
    minHeight: kichThuoc.nutChinh,
    borderWidth: 2,
    borderColor: colors.vien,
    borderRadius: kichThuoc.bo,
    paddingHorizontal: 12,
    fontSize: fontSize.vua,
    color: colors.chu,
    backgroundColor: colors.nen,
  },
  oLoi: { borderColor: colors.loi, backgroundColor: colors.loiNen },
  loi: { fontSize: fontSize.toiThieu, fontWeight: '600', color: colors.loi, marginTop: 4 },
});

