import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SessionProvider, useSession } from "../../session";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors, ui } from "../../theme";

function Routes() {
  const { session, loading } = useSession();
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        <Stack.Protected guard={!loading && !session}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={!loading && !!session}>
          <Stack.Screen name="(workspace)" />
        </Stack.Protected>
        <Stack.Screen name="index" />
        <Stack.Screen name="mobile/auth/return" />
      </Stack>
      {loading ? (
        <View style={splash}>
          <Text style={ui.brand}>HELLO MOLLY</Text>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : null}
    </>
  );
}

const splash = {
  ...StyleSheet.absoluteFill,
  backgroundColor: colors.paper,
  alignItems: "center",
  justifyContent: "center",
  gap: 20,
} as const;
export default function Layout() {
  return (
    <SessionProvider>
      <Routes />
    </SessionProvider>
  );
}
