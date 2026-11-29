import { Modal, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, kichThuoc } from '../theme';
import { PrimaryButton } from './PrimaryButton';
import { SecondaryButton } from './SecondaryButton';

interface Props {
  visible: boolean;
  tieuDe: string;
  noiDung: string;
  nhanXacNhan?: string;
  /** Thao tác nguy hiểm (xóa, ghi đè): nút xác nhận màu đỏ. */
  nguyHiem?: boolean;
  loading?: boolean;
  onXacNhan: () => void;
  onHuy: () => void;
}

export function ConfirmDialog({
  visible,
  tieuDe,
  noiDung,
  nhanXacNhan = 'Đồng ý',
  nguyHiem,
  loading,
  onXacNhan,
  onHuy,
}: Props) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onHuy}>
      <View style={styles.nen}>
        <View style={styles.hop} accessibilityViewIsModal>
          <Text style={styles.tieuDe}>{tieuDe}</Text>
          <Text style={styles.noiDung}>{noiDung}</Text>
          <View style={styles.hang}>
            <View style={styles.cot}>
              <SecondaryButton nhan="Hủy" onPress={onHuy} disabled={loading} />
            </View>
            <View style={styles.cot}>
              <PrimaryButton nhan={nhanXacNhan} nguyHiem={nguyHiem} loading={loading} onPress={onXacNhan} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  nen: { flex: 1, backgroundColor: 'rgba(15,23,42,0.65)', justifyContent: 'center', padding: 20 },
  hop: { backgroundColor: colors.nen, borderRadius: kichThuoc.bo, padding: 20, gap: 14 },
  tieuDe: { fontSize: fontSize.tieuDe, fontWeight: '700', color: colors.chu },
  noiDung: { fontSize: fontSize.vua, color: colors.chu, lineHeight: 26 },
  hang: { flexDirection: 'row', gap: 12 },
  cot: { flex: 1 },
});
