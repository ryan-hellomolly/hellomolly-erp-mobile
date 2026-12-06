import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SessionProvider, useSession } from "../../session";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors, ios, ui } from "../../theme";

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
          <Stack.Screen
            name="sample/[code]"
            options={{
              headerShown: true,
              headerBackButtonDisplayMode: "minimal",
              headerTintColor: colors.accent,
              headerStyle: { backgroundColor: ios.background },
              headerTitleStyle: { color: ios.label },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: ios.background },
            }}
          />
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
