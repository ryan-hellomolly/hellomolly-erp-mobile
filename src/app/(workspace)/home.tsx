import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Tasks } from "../../../Workspace";
import { api, useSession } from "../../../session";
import { Avatar, Page, colors, ui } from "../../../theme";

export default function Home() {
  const { session, locale, renew } = useSession();
  if (!session) return null;
  const zh = locale === "zh-CN";
  const name = session.account.displayName.trim().split(/\s+/)[0];
  const shortcuts = [
    { route: "/search", icon: "search-outline", title: zh ? "查询" : "Search" },
    { route: "/scan", icon: "scan-outline", title: zh ? "扫码" : "Scan" },
    { route: "/tasks", icon: "checkbox-outline", title: zh ? "待办" : "Tasks" },
    {
      route: "/account",
      icon: "person-circle-outline",
      title: zh ? "账户" : "Account",
    },
  ] as const;

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: colors.paper }}
    >
      <Page>
        <View style={styles.masthead}>
          <View style={styles.signature}>
            <Text accessibilityLabel="Hello Molly" style={ui.brand}>
              HELLO MOLLY
            </Text>
            <Text style={styles.kicker}>{zh ? "工作台" : "WORKSPACE"}</Text>
          </View>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={zh ? "个人账户" : "My account"}
            onPress={() => router.navigate("/account")}
          >
            <Avatar name={session.account.displayName} size={42} />
          </Pressable>
        </View>
        <Text accessibilityRole="header" style={[ui.title, styles.greeting]}>
          {zh ? `你好，${name}` : `Hello, ${name}`}
        </Text>
        <Tasks
          api={api}
          token={session.accessToken}
          onExpired={renew}
          zh={zh}
          summary
          onViewAll={() => router.navigate("/tasks")}
          shortcuts={
            <View style={styles.shortcuts}>
              {shortcuts.map(({ route, icon, title }) => (
                <Pressable
                  key={route}
                  accessibilityRole="link"
                  onPress={() => router.navigate(route)}
                  style={styles.shortcut}
                >
                  <Ionicons name={icon} size={24} color={colors.accent} />
                  <Text style={styles.shortcutLabel}>{title}</Text>
                </Pressable>
              ))}
            </View>
          }
        />
      </Page>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  masthead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  signature: { gap: 4 },
  kicker: { color: colors.muted, fontSize: 11, letterSpacing: 2.4 },
  greeting: { fontSize: 32, lineHeight: 39, marginTop: 8 },
  shortcuts: { flexDirection: "row", gap: 8, marginVertical: 5 },
  shortcut: {
    flex: 1,
    minHeight: 78,
    borderRadius: 14,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  shortcutLabel: { color: colors.ink, fontSize: 12, textAlign: "center" },
});
