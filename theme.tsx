import type { PropsWithChildren, ReactNode } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const colors = {
  paper: "#FBF7F6",
  white: "#FFFFFF",
  ink: "#24201F",
  muted: "#615956",
  line: "#E7DFD9",
  accent: "#9C4E69",
  tint: "#F5E9ED",
  error: "#A12D48",
};
// iOS system-style surfaces used by the workspace screens.
export const ios = {
  background: "#F2F2F7",
  card: "#FFFFFF",
  label: "#1C1C1E",
  secondary: "#6C6C70",
  tertiary: "#8E8E93",
  separator: "#E5E5EA",
  fill: "#E3E3E8",
  chevron: "#C4C4C7",
  bar: "rgba(249,249,249,0.96)",
  barBorder: "#C6C6C8",
};

export type Tone = "overdue" | "today" | "upcoming" | "done" | "neutral";
export const tones: Record<Tone, { ink: string; bg: string; dot: string }> = {
  overdue: { ink: "#B42318", bg: "#FEECEB", dot: "#D92D20" },
  today: { ink: "#9A4D00", bg: "#FFF2E2", dot: "#F59E0B" },
  upcoming: { ink: "#1D5FB8", bg: "#E9F1FD", dot: "#2E7CF6" },
  done: { ink: "#1E7B34", bg: "#E7F5EA", dot: "#1E7B34" },
  neutral: { ink: "#6C6C70", bg: "#EFEFF4", dot: "#8E8E93" },
};

export function Pill({ label, tone }: { label: string; tone: Tone }) {
  return (
    <Text
      style={[
        ios_.pill,
        { backgroundColor: tones[tone].bg, color: tones[tone].ink },
      ]}
    >
      {label}
    </Text>
  );
}

// A tab screen with an iOS large title, optional kicker line above it and an
// accessory (button or avatar) on the right. Pull to refresh when onRefresh is set.
export function IosScreen({
  title,
  kicker,
  accessory,
  refreshing,
  onRefresh,
  children,
}: PropsWithChildren<{
  title: string;
  kicker?: string;
  accessory?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}>) {
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={ios_.screen}>
      <ScrollView
        contentContainerStyle={ios_.screenContent}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={!!refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          ) : undefined
        }
      >
        <View style={ios_.titleRow}>
          <View style={{ flex: 1, gap: 2 }}>
            {kicker ? <Text style={ios_.kicker}>{kicker}</Text> : null}
            <Text accessibilityRole="header" style={ios_.largeTitle}>
              {title}
            </Text>
          </View>
          {accessory}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Group({ children }: PropsWithChildren) {
  return <View style={ios_.group}>{children}</View>;
}

export function SectionHeader({ title }: { title: string }) {
  return (
    <Text accessibilityRole="header" style={ios_.sectionHeader}>
      {title}
    </Text>
  );
}

export function FilledButton({
  label,
  onPress,
  plain,
}: {
  label: string;
  onPress: () => void;
  plain?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        ios_.filled,
        plain && ios_.plain,
        pressed && ui.dim,
      ]}
    >
      <Text style={[ios_.filledText, plain && { color: colors.accent }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const ios_ = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ios.background },
  screenContent: {
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 16,
  },
  titleRow: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  kicker: { fontSize: 13, fontWeight: "600", color: ios.secondary },
  largeTitle: {
    fontSize: 34,
    lineHeight: 41,
    fontWeight: "700",
    color: ios.label,
  },
  pill: {
    fontSize: 12,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: "hidden",
  },
  group: {
    backgroundColor: ios.card,
    borderRadius: 12,
    overflow: "hidden",
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "600",
    color: ios.secondary,
    paddingHorizontal: 4,
  },
  filled: {
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  plain: { backgroundColor: "transparent", minHeight: 44 },
  filledText: { color: colors.white, fontSize: 17, fontWeight: "600" },
});

export function Avatar({ name, size }: { name: string; size: number }) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = (
    words.length > 1
      ? words
          .slice(0, 2)
          .map((word) => Array.from(word)[0])
          .join("")
      : Array.from(words[0] ?? "")
          .slice(0, 2)
          .join("")
  ).toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.accent,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          color: colors.white,
          fontWeight: "600",
          fontSize: size * 0.36,
        }}
      >
        {initials}
      </Text>
    </View>
  );
}
export function Page({ children }: PropsWithChildren) {
  return (
    <ScrollView
      style={ui.page}
      contentContainerStyle={ui.content}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}
export function Card({ children }: PropsWithChildren) {
  return <View style={ui.card}>{children}</View>;
}
export function Action({
  label,
  onPress,
  unavailable,
  busy,
  secondary,
}: {
  label: string;
  onPress: () => void;
  unavailable?: boolean;
  busy?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: unavailable || busy, busy }}
      disabled={unavailable || busy}
      onPress={onPress}
      style={({ pressed }) => [
        ui.action,
        secondary && ui.secondary,
        (pressed || unavailable) && ui.dim,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={secondary ? colors.ink : colors.white} />
      ) : (
        <Text style={[ui.actionText, secondary && ui.secondaryText]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
    gap: 18,
  },
  brand: {
    fontSize: 14,
    letterSpacing: 4,
    fontWeight: "700",
    color: colors.ink,
  },
  title: {
    fontFamily: Platform.select({ ios: "Georgia", android: "serif" }),
    fontSize: 39,
    lineHeight: 48,
    color: colors.ink,
  },
  body: { fontSize: 16, lineHeight: 24, color: colors.muted },
  label: { fontSize: 13, fontWeight: "700", color: colors.ink },
  error: { fontSize: 14, lineHeight: 21, color: colors.error },
  card: {
    gap: 12,
    padding: 20,
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 16,
  },
  action: {
    minHeight: 52,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
    backgroundColor: colors.accent,
  },
  secondary: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  actionText: { fontSize: 16, color: colors.white, fontWeight: "600" },
  secondaryText: { color: colors.ink },
  dim: { opacity: 0.62 },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    fontSize: 16,
    color: colors.ink,
    borderColor: colors.line,
    borderRadius: 10,
    borderWidth: 1,
  },
});
