import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { parseBackup, restoreBackup, type ParsedBackup } from '@/data/backup';
import { docFileSaoLuu, xuatFileSaoLuu } from '@/data/backupFiles';
import { getDb } from '@/data/db';
import { thongBaoLoi } from '@/data/errors';
import { getCaiDat, KHOA_LAST_BACKUP } from '@/data/repositories/caiDatRepo';
import { SCHEMA_VERSION } from '@/data/schema';
import { formatNgayGio } from '@/domain/formatters';
import { Banner } from '@/ui/components/Banner';
import { ConfirmDialog } from '@/ui/components/ConfirmDialog';
import { PrimaryButton } from '@/ui/components/PrimaryButton';
import { SecondaryButton } from '@/ui/components/SecondaryButton';
import { useTaiDuLieu } from '@/ui/hooks/useTaiDuLieu';
import { colors, fontSize, kichThuoc } from '@/ui/theme';

export default function CaiDatScreen() {
  const tai = useCallback((db: Parameters<typeof getCaiDat>[0]) => getCaiDat(db, KHOA_LAST_BACKUP), []);
  const { data: lastBackup, taiLai } = useTaiDuLieu(tai);

  const [dangXuat, setDangXuat] = useState(false);
  const [dangDoc, setDangDoc] = useState(false);
  const [dangNhap, setDangNhap] = useState(false);
  const [cho, setCho] = useState<ParsedBackup | null>(null);
  const [ketQua, setKetQua] = useState<{ loai: 'ok' | 'loi'; text: string } | null>(null);

  const xuat = async () => {
    setDangXuat(true);
    setKetQua(null);
    try {
      await xuatFileSaoLuu(await getDb());
      await taiLai();
      setKetQua({ loai: 'ok', text: 'Đã tạo file sao lưu. Hãy lưu file vào nơi an toàn (Zalo, Drive, thẻ nhớ).' });
    } catch (e) {
      setKetQua({ loai: 'loi', text: thongBaoLoi(e) });
    } finally {
      setDangXuat(false);
    }
  };

  const chonFile = async () => {
    setKetQua(null);
    setDangDoc(true);
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (r.canceled) return;
      const text = await docFileSaoLuu(r.assets[0].uri);
      setCho(parseBackup(text)); // không hợp lệ → ném lỗi, chưa đụng dữ liệu
    } catch (e) {
      setKetQua({ loai: 'loi', text: thongBaoLoi(e) });
    } finally {
      setDangDoc(false);
    }
  };

  const xacNhanNhap = async () => {
    if (!cho) return;
    setDangNhap(true);
    try {
      await restoreBackup(await getDb(), cho);
      setKetQua({
        loai: 'ok',
        text: `Đã nhập thành công: ${cho.tomTat.soDon} đơn, ${cho.tomTat.soVai} vải, ${cho.tomTat.soKhach} khách.`,
      });
      await taiLai();
    } catch (e) {
      setKetQua({ loai: 'loi', text: thongBaoLoi(e) });
    } finally {
      setDangNhap(false);
      setCho(null);
    }
  };

  const ngay = lastBackup ? formatNgayGio(lastBackup) : '';

  return (
    <ScrollView style={styles.khung} contentContainerStyle={styles.noiDung}>
      <View style={styles.trangThai}>
        <Text style={styles.nhan}>Ngày sao lưu gần nhất</Text>
        <Text style={styles.giaTri}>{ngay || 'Chưa sao lưu lần nào'}</Text>
        <Text style={styles.phu}>{`SQLite schema v${SCHEMA_VERSION} · Offline`}</Text>
      </View>

      {!ngay ? (
        <Banner loai="canhBao" noiDung="Dữ liệu chỉ nằm trong điện thoại này. Hãy sao lưu thường xuyên." />
      ) : null}
      {ketQua ? <Banner loai={ketQua.loai} noiDung={ketQua.text} /> : null}

      <View style={styles.khoi}>
        <PrimaryButton nhan="Xuất file sao lưu (JSON)" onPress={() => void xuat()} loading={dangXuat} />
        <SecondaryButton nhan="Nhập file sao lưu (JSON)" onPress={() => void chonFile()} loading={dangDoc} />
      </View>

      <ConfirmDialog
        visible={cho !== null}
        tieuDe="Ghi đè dữ liệu hiện tại?"
        noiDung={
          cho
            ? `File sao lưu có:\n• ${cho.tomTat.soDon} đơn\n• ${cho.tomTat.soVai} vải\n• ${cho.tomTat.soKhach} khách` +
              (cho.tomTat.exportedAt ? `\nTạo lúc: ${formatNgayGio(cho.tomTat.exportedAt)}` : '') +
              '\n\nTOÀN BỘ dữ liệu hiện tại trên máy sẽ bị thay thế và không hoàn tác được.'
            : ''
        }
        nhanXacNhan="Ghi đè"
        nguyHiem
        loading={dangNhap}
        onXacNhan={() => void xacNhanNhap()}
        onHuy={() => setCho(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  khung: { flex: 1, backgroundColor: colors.nen },
  noiDung: { padding: 16 },
  trangThai: {
    backgroundColor: colors.nenPhu,
    borderRadius: kichThuoc.bo,
    padding: 16,
    gap: 4,
    marginBottom: kichThuoc.khoangCach,
  },
  nhan: { fontSize: fontSize.toiThieu, color: colors.chuPhu },
  giaTri: { fontSize: fontSize.tieuDe, fontWeight: '700', color: colors.chu },
  phu: { fontSize: fontSize.toiThieu, color: colors.chuPhu, marginTop: 4 },
  khoi: { gap: 12 },
});
