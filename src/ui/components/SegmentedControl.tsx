import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, kichThuoc } from '../theme';

interface Props<T extends string> {
  nhan: string;
  lua: { gia: T; chu: string }[];
  value: T;
  onChange: (v: T) => void;
}

/** Chọn 1 trong vài lựa chọn ngắn (Vải/Da, Có chiều/Không chiều). */
export function SegmentedControl<T extends string>({ nhan, lua, value, onChange }: Props<T>) {
  return (
    <View style={styles.khung}>
      <Text style={styles.nhan}>{nhan}</Text>
      <View style={styles.hang}>
        {lua.map((l) => {
          const chon = l.gia === value;
          return (
            <Pressable
              key={l.gia}
              accessibilityRole="radio"
              accessibilityState={{ selected: chon }}
              onPress={() => onChange(l.gia)}
              style={[styles.o, chon && styles.oChon]}
            >
              <Text style={[styles.chu, chon && styles.chuChon]}>{l.chu}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  khung: { marginBottom: kichThuoc.khoangCach },
  nhan: { fontSize: fontSize.toiThieu, fontWeight: '600', color: colors.chu, marginBottom: 4 },
  hang: { flexDirection: 'row', gap: 8 },
  o: {
    flex: 1,
    minHeight: kichThuoc.nutChinh,
    borderWidth: 2,
    borderColor: colors.vien,
    borderRadius: kichThuoc.bo,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.nen,
  },
  oChon: { backgroundColor: colors.nhan, borderColor: colors.nhan },
  chu: { fontSize: fontSize.vua, fontWeight: '600', color: colors.chu },
  chuChon: { color: '#FFFFFF' },
});

