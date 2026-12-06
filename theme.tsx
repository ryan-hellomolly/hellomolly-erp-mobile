import type { PropsWithChildren } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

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
