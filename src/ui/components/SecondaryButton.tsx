import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, fontSize, kichThuoc } from '../theme';
import type { NutProps } from './PrimaryButton';

/** Nút viền, dùng cho hành động phụ (Hủy, Sửa, Ẩn...). */
export function SecondaryButton({ nhan, onPress, disabled, loading, nguyHiem }: NutProps) {
  const tat = disabled || loading;
  const mau = nguyHiem ? colors.loi : colors.nhan;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!tat, busy: !!loading }}
      onPress={onPress}
      disabled={tat}
      style={[styles.nut, { borderColor: mau }, tat && styles.tat]}
    >
      {loading ? <ActivityIndicator color={mau} /> : <Text style={[styles.chu, { color: mau }]}>{nhan}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  nut: {
    minHeight: kichThuoc.nutCaoToiThieu,
    minWidth: kichThuoc.nutCaoToiThieu,
    paddingHorizontal: 16,
    borderRadius: kichThuoc.bo,
    borderWidth: 2,
    backgroundColor: colors.nen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chu: { fontSize: fontSize.vua, fontWeight: '700' },
  tat: { opacity: 0.45 },
});

