import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import {
  ErrorText,
  LegCard,
  legsOf,
  Milestones,
  OrderHeader,
  StyleOrders,
  useSampleLookup,
} from "../../../Sample";
import { api, useSession } from "../../../session";
import { colors, FilledButton, ios, IosScreen } from "../../../theme";

export default function SearchRoute() {
  const { session, locale, renew } = useSession();
  const zh = locale === "zh-CN";
  const [code, setCode] = useState("");
  const { result, error, loading, lookup } = useSampleLookup({
    api,
    token: session?.accessToken ?? "",
    onExpired: renew,
    zh,
  });
  if (!session) return null;
  const open = (value: string) =>
    router.push({ pathname: "/sample/[code]", params: { code: value } });

  return (
    <IosScreen title={zh ? "查询" : "Search"}>
      <View style={styles.field}>
        <Ionicons name="search" size={18} color={ios.secondary} />
        <TextInput
          style={styles.input}
          value={code}
          onChangeText={setCode}
          editable={!loading}
          maxLength={120}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          onSubmitEditing={() => void lookup(code)}
          placeholder={zh ? "样板单号或款号" : "Sample order or style code"}
          placeholderTextColor={ios.secondary}
          accessibilityLabel={
            zh ? "样板单号或款号" : "Sample order or style code"
          }
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={zh ? "扫码" : "Scan label"}
          hitSlop={10}
          onPress={() => router.navigate("/scan")}
        >
          <Ionicons name="scan-outline" size={22} color={colors.accent} />
        </Pressable>
      </View>

      {loading ? <ActivityIndicator color={ios.secondary} /> : null}
      {error ? <ErrorText text={error} /> : null}
      {result?.kind === "SAMPLE_ORDER" ? (
        <View style={{ gap: 14 }}>
          <OrderHeader result={result} zh={zh} />
          <Milestones result={result} zh={zh} />
          {legsOf(result)
            .slice(0, 1)
            .map((leg) => (
              <LegCard key={leg.id} leg={leg} zh={zh} />
            ))}
          <FilledButton
            label={zh ? "查看详情" : "View details"}
            onPress={() => open(result.order.code)}
          />
        </View>
      ) : null}
      {result?.kind === "STYLE" ? (
        <StyleOrders result={result} zh={zh} onOpen={open} />
      ) : null}
    </IosScreen>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: ios.fill,
  },
  input: { flex: 1, fontSize: 17, color: ios.label, paddingVertical: 8 },
});
