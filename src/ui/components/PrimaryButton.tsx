import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, fontSize, kichThuoc } from '../theme';

export interface NutProps {
  nhan: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Dùng màu cảnh báo nguy hiểm (xóa, ghi đè). */
  nguyHiem?: boolean;
}

export function PrimaryButton({ nhan, onPress, disabled, loading, nguyHiem }: NutProps) {
  const tat = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!tat, busy: !!loading }}
      onPress={onPress}
      disabled={tat}
      style={[styles.nut, { backgroundColor: nguyHiem ? colors.loi : colors.nhan }, tat && styles.tat]}
    >
      {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.chu}>{nhan}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  nut: {
    minHeight: kichThuoc.nutChinh,
    minWidth: kichThuoc.nutCaoToiThieu,
    paddingHorizontal: 16,
    borderRadius: kichThuoc.bo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chu: { color: '#FFFFFF', fontSize: fontSize.vua, fontWeight: '700' },
  tat: { opacity: 0.45 },
});
