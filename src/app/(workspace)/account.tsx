import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSession } from "../../../session";
import { Avatar, Group, ios, IosScreen } from "../../../theme";

export default function AccountRoute() {
  const { session, locale, setLocale, logout, busy } = useSession();
  const [error, setError] = useState(false);
  if (!session) return null;
  const zh = locale === "zh-CN";
  const roles = session.account.roleLabels
    ?.map((role) => (zh ? role.nameZh : role.nameEn))
    .join(" · ");
  return (
    <IosScreen title={zh ? "我的" : "Me"}>
      <Group>
        <View style={styles.profile}>
          <Avatar name={session.account.displayName} size={60} />
          <View style={styles.profileCopy}>
            <Text style={styles.name}>{session.account.displayName}</Text>
            <Text selectable style={styles.meta}>
              {session.account.email}
            </Text>
          </View>
        </View>
      </Group>
      <Group>
        <View style={[styles.row, styles.divider]}>
          <Text style={styles.option}>{zh ? "工作区" : "Workspace"}</Text>
          <Text style={styles.detail}>Hello Molly</Text>
        </View>
        {roles ? (
          <View style={[styles.row, styles.divider]}>
            <Text style={styles.option}>{zh ? "角色" : "Role"}</Text>
            <Text style={styles.detail}>{roles}</Text>
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={zh ? "切换为英文" : "Switch to Chinese"}
          style={({ pressed }) => [
            styles.row,
            pressed && { backgroundColor: ios.separator },
          ]}
          onPress={() => setLocale(zh ? "en-AU" : "zh-CN")}
        >
          <Text style={styles.option}>{zh ? "语言" : "Language"}</Text>
          <Text style={styles.detail}>{zh ? "简体中文" : "English"}</Text>
          <Ionicons name="chevron-forward" size={16} color={ios.chevron} />
        </Pressable>
      </Group>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {zh ? "退出失败，请重试。" : "Could not sign out. Please try again."}
        </Text>
      ) : null}
      <Group>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          style={({ pressed }) => [
            styles.signout,
            (pressed || busy) && { backgroundColor: ios.separator },
          ]}
          onPress={() => {
            setError(false);
            void logout().catch(() => setError(true));
          }}
        >
          <Text style={styles.signoutText}>
            {zh ? "退出登录" : "Sign out"}
          </Text>
        </Pressable>
      </Group>
    </IosScreen>
  );
}
const styles = StyleSheet.create({
  profile: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    padding: 16,
  },
  profileCopy: { flex: 1, gap: 3 },
  name: { fontSize: 20, fontWeight: "600", color: ios.label },
  meta: { color: ios.secondary, fontSize: 15 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
    paddingLeft: 16,
    paddingRight: 14,
    paddingVertical: 10,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: ios.separator,
  },
  option: { flex: 1, fontSize: 17, color: ios.label },
  detail: {
    fontSize: 17,
    color: ios.secondary,
    textAlign: "right",
    flexShrink: 1,
  },
  signout: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  signoutText: { color: ios.error, fontSize: 17 },
  error: { fontSize: 15, lineHeight: 21, color: ios.error },
});
