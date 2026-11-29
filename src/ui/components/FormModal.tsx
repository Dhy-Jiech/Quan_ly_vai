import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fontSize, kichThuoc } from '../theme';

interface Props {
  visible: boolean;
  tieuDe: string;
  onDong: () => void;
  children: ReactNode;
  /** Hàng nút cố định ở đáy (Lưu / Hủy). */
  chanTrang: ReactNode;
}

/** Form toàn màn hình dạng modal, cuộn được, nút Lưu luôn thấy ở đáy. */
export function FormModal({ visible, tieuDe, onDong, children, chanTrang }: Props) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onDong}>
      <SafeAreaView style={styles.nen}>
        <KeyboardAvoidingView style={styles.nen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Text style={styles.tieuDe}>{tieuDe}</Text>
          <ScrollView contentContainerStyle={styles.noiDung} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          <View style={styles.chan}>{chanTrang}</View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  nen: { flex: 1, backgroundColor: colors.nen },
  tieuDe: {
    fontSize: fontSize.tieuDe,
    fontWeight: '700',
    color: colors.chu,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.vien,
  },
  noiDung: { padding: 16, paddingBottom: 24 },
  chan: {
    flexDirection: 'row',
    gap: kichThuoc.khoangCach,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.vien,
  },
});

