import { StyleSheet, View } from 'react-native';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme';

export interface VangLDiagramProps {
  a?: string;
  b?: string;
  c?: string;
  d?: string;
  e?: string;
  f?: string;
  width?: number;
}

function nhanCanh(ten: string, giaTri?: string): string {
  const s = (giaTri ?? '').trim();
  return s ? `${ten}: ${s}` : ten;
}

/**
 * Sơ đồ Văng L gắn nhãn cạnh A..F cập nhật theo số đo đang nhập.
 * Hình học khớp SRS 4.3:
 *  - Cạnh trên (toàn chiều rộng) = A (= F + D)
 *  - Cạnh trái (toàn chiều cao)  = B (= C + E)
 *  - Cạnh phải trên              = C
 *  - Cạnh ngang góc lõm          = D (= A - F)
 *  - Cạnh dọc góc lõm            = E (= B - C)
 *  - Cạnh đáy dưới trái          = F
 */
export function VangLDiagram({ a, b, c, d, e, f, width = 300 }: VangLDiagramProps) {
  const height = Math.round(width * 0.72);
  return (
    <View style={styles.khung}>
      <Svg
        width={width}
        height={height}
        viewBox="0 0 320 230"
        accessibilityLabel="Sơ đồ Văng L với các cạnh A, B, C, D, E, F"
      >
        <Polygon
          points="56,34 264,34 264,96 144,96 144,194 56,194"
          fill="#E2E8F0"
          stroke={colors.nhan}
          strokeWidth={2.5}
        />
        {/* A: cạnh trên toàn chiều rộng */}
        <SvgText x="160" y="22" fontSize="14" fontWeight="700" fill={colors.nhan} textAnchor="middle">
          {nhanCanh('A', a)}
        </SvgText>
        {/* B: cạnh trái toàn chiều cao */}
        <SvgText x="48" y="118" fontSize="14" fontWeight="700" fill={colors.nhan} textAnchor="end">
          {nhanCanh('B', b)}
        </SvgText>
        {/* C: cạnh phải trên */}
        <SvgText x="272" y="70" fontSize="14" fontWeight="700" fill={colors.nhan} textAnchor="start">
          {nhanCanh('C', c)}
        </SvgText>
        {/* D: cạnh ngang góc lõm (= A - F) */}
        <SvgText x="204" y="116" fontSize="14" fontWeight="700" fill={colors.phu} textAnchor="middle">
          {nhanCanh('D', d)}
        </SvgText>
        {/* E: cạnh dọc góc lõm (= B - C) */}
        <SvgText x="152" y="150" fontSize="14" fontWeight="700" fill={colors.phu} textAnchor="start">
          {nhanCanh('E', e)}
        </SvgText>
        {/* F: cạnh đáy trái */}
        <SvgText x="100" y="216" fontSize="14" fontWeight="700" fill={colors.nhan} textAnchor="middle">
          {nhanCanh('F', f)}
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
