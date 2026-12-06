import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "../../../session";
import { Avatar, colors, ui } from "../../../theme";

export default function AccountRoute() {
  const { session, locale, setLocale, logout, busy } = useSession();
  const [error, setError] = useState(false);
  if (!session) return null;
  const zh = locale === "zh-CN";
  const roles = session.account.roleLabels
    ?.map((role) => (zh ? role.nameZh : role.nameEn))
    .join(" · ");
  return (
    <SafeAreaView
      edges={["top", "left", "right", "bottom"]}
      style={styles.page}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={zh ? "返回首页" : "Back to home"}
          style={styles.back}
          onPress={() => router.navigate("/home")}
        >
          <Ionicons name="chevron-back" size={24} color={colors.ink} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>
          {zh ? "个人账户" : "My account"}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profile}>
          <Avatar name={session.account.displayName} size={68} />
          <View style={styles.profileCopy}>
            <Text style={styles.name}>{session.account.displayName}</Text>
            <Text selectable style={styles.meta}>
              {session.account.email}
            </Text>
          </View>
        </View>
        <View style={styles.group}>
          <View style={styles.row}>
            <Text style={styles.meta}>{zh ? "工作区" : "Workspace"}</Text>
            <Text style={styles.detail}>Hello Molly</Text>
          </View>
          {roles ? (
            <View style={[styles.row, styles.divider]}>
              <Text style={styles.meta}>{zh ? "角色" : "Role"}</Text>
              <Text style={styles.detail}>{roles}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.group}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={zh ? "切换为英文" : "Switch to Chinese"}
            style={styles.row}
            onPress={() => setLocale(zh ? "en-AU" : "zh-CN")}
          >
            <Ionicons name="globe-outline" size={22} color={colors.ink} />
            <Text style={styles.option}>{zh ? "语言" : "Language"}</Text>
            <Text style={styles.meta}>{zh ? "简体中文" : "English"}</Text>
            <Ionicons name="chevron-forward" size={17} color={colors.muted} />
          </Pressable>
        </View>
        <View style={styles.signoutArea}>
          {error ? (
            <Text accessibilityRole="alert" style={ui.error}>
              {zh
                ? "退出失败，请重试。"
                : "Could not sign out. Please try again."}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: busy, busy }}
            style={styles.signout}
            disabled={busy}
            onPress={() => {
              setError(false);
              void logout().catch(() => setError(true));
            }}
          >
            <Ionicons name="log-out-outline" size={22} color={colors.accent} />
            <Text style={styles.signoutText}>
              {zh ? "退出登录" : "Sign out"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  header: {
    minHeight: 55,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  back: { position: "absolute", left: 12, padding: 9 },
  title: { fontFamily: ui.title.fontFamily, fontSize: 22, color: colors.ink },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    padding: 18,
    gap: 22,
  },
  profile: { flexDirection: "row", gap: 15, alignItems: "center" },
  profileCopy: { flex: 1, gap: 5 },
  name: {
    fontFamily: ui.title.fontFamily,
    fontWeight: "600",
    fontSize: 24,
    color: colors.ink,
  },
  meta: { color: colors.muted, fontSize: 14 },
  detail: { color: colors.ink, textAlign: "right", flexShrink: 1 },
  group: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    minHeight: 49,
    marginHorizontal: 14,
    paddingVertical: 8,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  option: { flex: 1, fontWeight: "600", color: colors.ink },
  signoutArea: { marginTop: "auto", gap: 10, paddingTop: 10 },
  signout: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 10,
  },
  signoutText: { color: colors.accent, fontWeight: "700" },
});
