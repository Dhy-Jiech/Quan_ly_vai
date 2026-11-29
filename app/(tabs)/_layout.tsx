import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { colors, fontSize, kichThuoc } from '@/ui/theme';

type TenIcon = React.ComponentProps<typeof Ionicons>['name'];

const TAB: { name: string; title: string; icon: TenIcon }[] = [
  { name: 'don', title: 'Đơn', icon: 'receipt-outline' },
  { name: 'vai', title: 'Vải', icon: 'color-palette-outline' },
  { name: 'khach', title: 'Khách', icon: 'people-outline' },
  { name: 'lich-su', title: 'Lịch sử', icon: 'time-outline' },
  { name: 'cai-dat', title: 'Cài đặt', icon: 'settings-outline' },
];

/** 5 tab theo SRS 6.2: Đơn (mặc định) · Vải · Khách · Lịch sử · Cài đặt. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerTitleStyle: { fontSize: fontSize.tieuDe, fontWeight: '700', color: colors.chu },
        tabBarActiveTintColor: colors.nhan,
        tabBarInactiveTintColor: colors.chuPhu,
        tabBarLabelStyle: { fontSize: fontSize.toiThieu, fontWeight: '600' },
        tabBarStyle: { height: kichThuoc.nutCaoToiThieu + 24, paddingTop: 4, paddingBottom: 6 },
        tabBarItemStyle: { minHeight: kichThuoc.nutCaoToiThieu },
      }}
    >
      {TAB.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} size={size} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
