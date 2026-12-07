import { StyleSheet, View } from 'react-native';
import Svg, { Line, Polygon, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme';

export interface HopDiagramProps {
  dai?: string;
  rong?: string;
  cao?: string;
  width?: number;
}

function giaTriHoacGach(v?: string): string {
  const s = (v ?? '').trim();
  return s || '--';
}

/**
 * Sơ đồ khối hộp chữ nhật 3D (văng chữ nhật, đôn, tựa, hộp đệm)
 * gắn nhãn Dài / Rộng / Cao cập nhật trực tiếp theo số đo đang nhập.
 */
export function HopDiagram({ dai, rong, cao, width = 300 }: HopDiagramProps) {
  const height = Math.round(width * 0.6);
  return (
    <View style={styles.khung}>
      <Svg
        width={width}
        height={height}
        viewBox="0 0 320 192"
        accessibilityLabel={`Sơ đồ hộp chữ nhật: Dài ${giaTriHoacGach(dai)}, Rộng ${giaTriHoacGach(rong)}, Cao ${giaTriHoacGach(cao)}`}
      >
        {/* Mặt trên (phối cảnh 3D) */}
        <Polygon
          points="86,64 134,28 264,28 216,64"
          fill="#F1F5F9"
          stroke={colors.nhan}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        {/* Mặt trước */}
        <Polygon
          points="86,64 216,64 216,138 86,138"
          fill="#E2E8F0"
          stroke={colors.nhan}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        {/* Mặt bên phải */}
        <Polygon
          points="216,64 264,28 264,102 216,138"
          fill="#CBD5E1"
          stroke={colors.nhan}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />

        {/* Đường gióng Cao (trái) */}
        <Line x1="74" y1="64" x2="74" y2="138" stroke={colors.phu} strokeWidth={1.5} strokeDasharray="4,3" />
        {/* Đường gióng Dài (đáy) */}
        <Line x1="86" y1="150" x2="216" y2="150" stroke={colors.nhan} strokeWidth={1.5} strokeDasharray="4,3" />

        {/* Nhãn Cao */}
        <SvgText x="68" y="106" fontSize="14" fontWeight="700" fill={colors.phu} textAnchor="end">
          {`Cao: ${giaTriHoacGach(cao)}`}
        </SvgText>

        {/* Nhãn Dài */}
        <SvgText x="151" y="172" fontSize="14" fontWeight="700" fill={colors.nhan} textAnchor="middle">
          {`Dài: ${giaTriHoacGach(dai)}`}
        </SvgText>

        {/* Nhãn Rộng */}
        <SvgText x="246" y="144" fontSize="14" fontWeight="700" fill={colors.nhan} textAnchor="start">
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

