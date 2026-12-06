import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { googleEnabled, passwordEnabled, useSession } from "./session";
import { Action, Card, colors, ui } from "./theme";

export default function Login() {
  const { locale, setLocale, busy, google, password } = useSession();
  const zh = locale === "zh-CN";
  const [email, setEmail] = useState("");
  const [secret, setSecret] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const [error, setError] = useState("");

  async function submit(action: () => Promise<void>) {
    setError("");
    try {
      await action();
    } catch (failure) {
      const code = failure instanceof Error ? failure.message : "";
      if (code === "SSO_REQUIRED") {
        setError(
          zh
            ? "此账号需要使用 Google 登录。"
            : "This account must sign in with Google.",
        );
      } else if (code === "HTTP_401" && showPassword && !handoff) {
        setError(
          zh
            ? "邮箱或密码错误，或账号已停用。"
            : "Invalid email or password, or the account is disabled.",
        );
      } else if (code === "HTTP_401" || code === "SSO_FAILED") {
        setError(
          zh
            ? "无法登录。请确认账号已获 ERP 授权。"
            : "Sign-in was unsuccessful. Check that your account has ERP access.",
        );
      } else {
        setError(
          zh
            ? "暂时无法登录，请检查连接后重试。"
            : "Could not sign in. Check the connection and try again.",
        );
      }
    } finally {
      setSecret("");
    }
  }

  if (handoff) {
    return (
      <View style={styles.handoff}>
        <Pressable
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel={zh ? "返回" : "Back"}
          disabled={busy}
          onPress={() => {
            setHandoff(false);
            setError("");
          }}
        >
          <Ionicons name="chevron-back" size={23} color={colors.ink} />
        </Pressable>
        <ScrollView contentContainerStyle={styles.handoffInner}>
          <View style={styles.shield}>
            <Ionicons
              name="shield-checkmark-outline"
              size={70}
              color={colors.accent}
            />
          </View>
          <Text accessibilityRole="header" style={[ui.title, styles.center]}>
            {zh ? "安全登录" : "Secure sign-in"}
          </Text>
          <Text style={[ui.body, styles.center]}>
            {zh
              ? "使用公司 Google 账号继续。"
              : "Continue with your company Google account."}
          </Text>
          <Action
            label={zh ? "打开 Google 登录" : "Open Google sign-in"}
            busy={busy}
            unavailable={!googleEnabled}
            onPress={() => void submit(google)}
          />
          <Text style={[ui.body, styles.center]}>
            {googleEnabled
              ? zh
                ? "仅限已获授权的 Hello Molly 公司账号。"
                : "Use your authorised Hello Molly company account only."
              : zh
                ? "Google 登录需使用已配置的原生开发版。"
                : "Google sign-in requires a configured native development build."}
          </Text>
          {error ? (
            <Text accessibilityRole="alert" style={ui.error}>
              {error}
            </Text>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View
        style={styles.hero}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Image
          source={require("./assets/login-satin.png")}
          style={styles.heroImage}
          resizeMode="cover"
        />
        <LinearGradient
          colors={["transparent", colors.paper]}
          style={styles.fade}
        />
      </View>
      <View style={styles.panel}>
        <Text accessibilityLabel="Hello Molly" style={styles.wordmark}>
          HELLO MOLLY
        </Text>
        <View style={styles.signature}>
          <View style={styles.rule} />
          <Text style={styles.kicker}>ERP WORKSPACE</Text>
          <View style={styles.rule} />
        </View>
        <Text accessibilityRole="header" style={[ui.title, styles.headline]}>
          {zh
            ? "随时随地，\n进入你的工作台。"
            : "Your workspace,\nwherever you are."}
        </Text>
        <Pressable
          accessibilityRole="button"
          style={styles.google}
          onPress={() => {
            setError("");
            setHandoff(true);
          }}
        >
          <Ionicons name="logo-google" size={24} color="#4285F4" />
          <Text style={styles.googleLabel}>
            {zh ? "使用 Google 登录" : "Continue with Google"}
          </Text>
        </Pressable>
        {passwordEnabled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showPassword, disabled: busy }}
            onPress={() => {
              setShowPassword(!showPassword);
              setSecret("");
              setError("");
            }}
            disabled={busy}
            style={styles.passwordOption}
          >
            <Ionicons name="key-outline" size={18} color={colors.accent} />
            <Text style={styles.passwordOptionLabel}>
              {showPassword
                ? zh
                  ? "收起账号密码登录"
                  : "Hide password sign-in"
                : zh
                  ? "使用账号密码登录"
                  : "Sign in with email and password"}
            </Text>
            <Ionicons
              name={showPassword ? "chevron-up" : "chevron-down"}
              size={16}
              color={colors.accent}
            />
          </Pressable>
        ) : null}
        {showPassword ? (
          <Card>
            <TextInput
              style={ui.input}
              placeholder={zh ? "邮箱" : "Email"}
              accessibilityLabel={zh ? "邮箱" : "Email"}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
              editable={!busy}
            />
            <TextInput
              style={ui.input}
              placeholder={zh ? "密码" : "Password"}
              accessibilityLabel={zh ? "密码" : "Password"}
              secureTextEntry
              autoComplete="current-password"
              value={secret}
              onChangeText={setSecret}
              editable={!busy}
              onSubmitEditing={() => {
                if (!busy && email.trim() && secret)
                  void submit(() => password(email.trim(), secret));
              }}
            />
            <Action
              label={zh ? "登录" : "Sign in"}
              busy={busy}
              unavailable={!email.trim() || !secret}
              onPress={() => void submit(() => password(email.trim(), secret))}
            />
          </Card>
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" style={ui.error}>
            {error}
          </Text>
        ) : null}
        <Text style={styles.note}>
          {zh
            ? "仅限已获授权的团队成员。"
            : "For authorised team members only."}
        </Text>
        <View style={styles.languages}>
          {(["en-AU", "zh-CN"] as const).map((choice) => (
            <Pressable
              key={choice}
              accessibilityRole="button"
              accessibilityState={{ selected: locale === choice }}
              onPress={() => setLocale(choice)}
              hitSlop={6}
            >
              <Text
                style={[styles.language, locale === choice && styles.selected]}
              >
                {choice === "zh-CN" ? "中文" : "English"}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingBottom: 20 },
  hero: {
    width: "100%",
    aspectRatio: 1.16,
    maxHeight: 385,
    overflow: "hidden",
  },
  heroImage: { width: "100%", height: "100%" },
  fade: { position: "absolute", bottom: 0, right: 0, left: 0, height: 77 },
  panel: {
    gap: 20,
    width: "100%",
    maxWidth: 480,
    paddingHorizontal: 28,
    alignSelf: "center",
  },
  wordmark: {
    fontSize: 28,
    letterSpacing: 5,
    fontWeight: "700",
    color: colors.ink,
    textAlign: "center",
  },
  signature: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 13,
  },
  rule: { width: 40, height: 1, backgroundColor: colors.accent },
  kicker: {
    color: colors.ink,
    letterSpacing: 3,
    fontSize: 11,
    fontWeight: "600",
  },
  headline: {
    fontSize: 31,
    lineHeight: 37,
    textAlign: "center",
    marginVertical: 6,
  },
  google: {
    borderWidth: 1,
    borderColor: "#827677",
    borderRadius: 12,
    minHeight: 52,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  googleLabel: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  passwordOption: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  passwordOptionLabel: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "600",
  },
  note: {
    textAlign: "center",
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  languages: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 22,
    marginTop: 10,
  },
  language: { color: colors.ink, paddingBottom: 7, fontSize: 14 },
  selected: {
    color: colors.accent,
    borderBottomWidth: 1,
    borderColor: colors.accent,
    fontWeight: "700",
  },
  handoff: { flex: 1, backgroundColor: colors.paper },
  handoffInner: {
    flexGrow: 1,
    justifyContent: "center",
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    padding: 26,
    gap: 24,
  },
  back: { zIndex: 1, position: "absolute", left: 22, top: 60, padding: 8 },
  shield: {
    alignSelf: "center",
    width: 144,
    height: 144,
    borderRadius: 72,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.tint,
  },
  center: { textAlign: "center" },
});
