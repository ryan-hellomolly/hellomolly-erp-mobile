import type { PropsWithChildren, ReactNode } from "react";
import {
  ActivityIndicator,
  DynamicColorIOS,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  type OpaqueColorValue,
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
// iOS system-style surfaces used by the workspace screens. On iOS each value
// follows the system light/dark appearance (DynamicColorIOS); Android stays light.
const lightPalette = {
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
  accent: "#9C4E69",
  accentFill: "#9C4E69",
  error: "#B42318",
};
export type Palette = typeof lightPalette;
const darkPalette: Palette = {
  background: "#000000",
  card: "#1C1C1E",
  label: "#FFFFFF",
  secondary: "#AEAEB2",
  tertiary: "#8E8E93",
  separator: "#38383A",
  fill: "#2C2C2E",
  chevron: "#5A5A5E",
  bar: "rgba(22,22,23,0.94)",
  barBorder: "#38383A",
  accent: "#E38CAB",
  accentFill: "#A6526F",
  error: "#FF8A80",
};
const followsSystem = Platform.OS === "ios";
/** A string, or a DynamicColorIOS value on iOS: usable in styles and icon colors. */
export type ColorValue = string | OpaqueColorValue;
const dynamic = (light: string, dark: string): ColorValue =>
  followsSystem
    ? (DynamicColorIOS({ light, dark }) as OpaqueColorValue)
    : light;

export const ios = Object.fromEntries(
  Object.keys(lightPalette).map((key) => [
    key,
    dynamic(
      lightPalette[key as keyof Palette],
      darkPalette[key as keyof Palette],
    ),
  ]),
) as Record<keyof Palette, ColorValue>;

/** Plain color strings for props that need them (navigator tint colors, RefreshControl). */
export function usePalette(): Palette {
  const scheme = useColorScheme();
  return followsSystem && scheme === "dark" ? darkPalette : lightPalette;
}

export type Tone = "overdue" | "today" | "upcoming" | "done" | "neutral";
type ToneColors = { ink: string; bg: string; dot: string };
const lightTones: Record<Tone, ToneColors> = {
  overdue: { ink: "#B42318", bg: "#FEECEB", dot: "#D92D20" },
  today: { ink: "#9A4D00", bg: "#FFF2E2", dot: "#F59E0B" },
  upcoming: { ink: "#1D5FB8", bg: "#E9F1FD", dot: "#2E7CF6" },
  done: { ink: "#1E7B34", bg: "#E7F5EA", dot: "#1E7B34" },
  neutral: { ink: "#6C6C70", bg: "#EFEFF4", dot: "#8E8E93" },
};
const darkTones: Record<Tone, ToneColors> = {
  overdue: { ink: "#FF8A80", bg: "#3B1A18", dot: "#FF453A" },
  today: { ink: "#FFB86B", bg: "#3A2A12", dot: "#FF9F0A" },
  upcoming: { ink: "#7FB2FF", bg: "#14273F", dot: "#0A84FF" },
  done: { ink: "#6FD68A", bg: "#12301C", dot: "#30D158" },
  neutral: { ink: "#AEAEB2", bg: "#2C2C2E", dot: "#8E8E93" },
};
export const tones = Object.fromEntries(
  (Object.keys(lightTones) as Tone[]).map((tone) => [
    tone,
    {
      ink: dynamic(lightTones[tone].ink, darkTones[tone].ink),
      bg: dynamic(lightTones[tone].bg, darkTones[tone].bg),
      dot: dynamic(lightTones[tone].dot, darkTones[tone].dot),
    },
  ]),
) as Record<Tone, Record<keyof ToneColors, ColorValue>>;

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
  const palette = usePalette();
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
              tintColor={palette.accent}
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
      <Text style={[ios_.filledText, plain && { color: ios.accent }]}>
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
    backgroundColor: ios.accentFill,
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
