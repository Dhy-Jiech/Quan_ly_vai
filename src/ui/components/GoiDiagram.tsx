import { StyleSheet, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme';

export interface GoiDiagramProps {
  dai?: string;
  rong?: string;
  width?: number;
}

function giaTriHoacGach(v?: string): string {
  const s = (v ?? '').trim();
  return s || '--';
}

/**
 * Sơ đồ mảnh vải gối 2D gắn nhãn Dài / Rộng cập nhật trực tiếp theo số đo đang nhập.
 */
export function GoiDiagram({ dai, rong, width = 280 }: GoiDiagramProps) {
  const height = Math.round(width * 0.5);
  return (
    <View style={styles.khung}>
      <Svg
        width={width}
        height={height}
        viewBox="0 0 300 150"
        accessibilityLabel={`Sơ đồ gối: Dài ${giaTriHoacGach(dai)}, Rộng ${giaTriHoacGach(rong)}`}
      >
        <Rect
          x="52"
          y="36"
          width="156"
          height="92"
          rx="6"
          fill="#E2E8F0"
          stroke={colors.nhan}
          strokeWidth={2.5}
        />
        <SvgText x="130" y="24" fontSize="14" fontWeight="700" fill={colors.nhan} textAnchor="middle">
          {`Dài: ${giaTriHoacGach(dai)}`}
        </SvgText>
        <SvgText x="218" y="87" fontSize="14" fontWeight="700" fill={colors.phu} textAnchor="start">
          {`Rộng: ${giaTriHoacGach(rong)}`}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  khung: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.nenPhu,
    borderRadius: 8,
    paddingVertical: 8,
    marginBottom: 12,
  },
});

