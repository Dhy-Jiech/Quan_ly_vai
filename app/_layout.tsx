import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="don/form" options={{ title: 'Đơn hàng' }} />
        <Stack.Screen name="don/[id]/hang-muc" options={{ title: 'Hạng mục' }} />
        <Stack.Screen name="don/[id]/ket-qua" options={{ title: 'Kết quả' }} />
      </Stack>
    </>
  );
}
