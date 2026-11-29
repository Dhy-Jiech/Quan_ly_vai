import { StyleSheet, Switch, Text, View } from 'react-native';
import { colors, fontSize, kichThuoc } from '../theme';

interface Props {
  nhan: string;
  value: boolean;
  onChange: (v: boolean) => void;
}

export function SwitchRow({ nhan, value, onChange }: Props) {
  return (
    <View style={styles.hang}>
      <Text style={styles.nhan}>{nhan}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={nhan}
        trackColor={{ false: colors.vien, true: colors.nhan }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hang: { flexDirection: 'row', alignItems: 'center', minHeight: kichThuoc.nutCaoToiThieu, gap: 12 },
  nhan: { flex: 1, fontSize: fontSize.toiThieu, color: colors.chu },
});

