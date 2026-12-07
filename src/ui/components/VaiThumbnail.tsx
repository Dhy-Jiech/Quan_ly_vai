import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, kichThuoc } from '../theme';

interface Props {
  uri?: string;
  size?: number;
}

/** Ảnh thu nhỏ mẫu vải/da bo góc; tự fallback sang icon mặc định nếu chưa có ảnh hoặc file bị thiếu. */
export function VaiThumbnail({ uri, size = 56 }: Props) {
  const [loi, setLoi] = useState(false);

  useEffect(() => {
    setLoi(false);
  }, [uri]);

  const coAnh = Boolean(uri && uri.trim() !== '' && !loi);

  if (coAnh) {
    return (
      <Image
        source={{ uri }}
        onError={() => setLoi(true)}
        style={[styles.anh, { width: size, height: size }]}
        resizeMode="cover"
        accessibilityLabel="Ảnh mẫu vải"
      />
    );
  }

  return (
    <View
      style={[styles.khungMacDinh, { width: size, height: size }]}
      accessibilityLabel="Chưa có ảnh vải"
    >
      <Ionicons name="image-outline" size={Math.round(size * 0.48)} color={colors.chuPhu} />
    </View>
  );
}

const styles = StyleSheet.create({
  anh: {
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    backgroundColor: colors.nenPhu,
  },
  khungMacDinh: {
    borderRadius: kichThuoc.bo,
    borderWidth: 1,
    borderColor: colors.vien,
    backgroundColor: colors.nenPhu,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

