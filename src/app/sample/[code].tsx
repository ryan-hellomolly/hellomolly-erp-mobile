import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  ErrorText,
  LegCard,
  legsOf,
  MilestoneTimeline,
  OrderHeader,
  StyleOrders,
  useSampleLookup,
} from "../../../Sample";
import { statusLabel, statusTone } from "../../../Workspace";
import { api, useSession } from "../../../session";
import { Group, ios, SectionHeader, tones } from "../../../theme";

export default function SampleDetail() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { session, locale, renew } = useSession();
  const zh = locale === "zh-CN";
  const { result, error, loading, lookup } = useSampleLookup({
    api,
    token: session?.accessToken ?? "",
    onExpired: renew,
    zh,
  });
  useEffect(() => {
    if (code) void lookup(code);
  }, [code, lookup]);

  const title =
    result?.kind === "STYLE"
      ? zh
        ? "款号"
        : "Style"
      : zh
        ? "样板单"
        : "Sample order";
  const legs = result?.kind === "SAMPLE_ORDER" ? legsOf(result) : [];
  const rows =
    result?.kind === "SAMPLE_ORDER"
      ? [
          [zh ? "款号" : "Style", result.order.style.code],
          [zh ? "工厂" : "Factory", result.order.factory?.name ?? "—"],
          [zh ? "状态" : "Status", statusLabel(result.order.status, zh)],
        ]
      : [];

  return (
    <>
      <Stack.Screen options={{ title }} />
      <ScrollView
        style={{ backgroundColor: ios.background }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        {loading ? <ActivityIndicator color={ios.secondary} /> : null}
        {error ? <ErrorText text={error} /> : null}
        {result?.kind === "STYLE" ? (
          <StyleOrders
            result={result}
            zh={zh}
            onOpen={(next) =>
              router.push({ pathname: "/sample/[code]", params: { code: next } })
            }
          />
        ) : null}
        {result?.kind === "SAMPLE_ORDER" ? (
          <>
            <View style={{ paddingHorizontal: 4 }}>
              <OrderHeader result={result} zh={zh} large />
            </View>
            <Group>
              {rows.map(([label, value], index) => (
                <View
                  key={label}
                  style={[
                    styles.infoRow,
                    index < rows.length - 1 && styles.separator,
                  ]}
                >
                  <Text style={styles.infoLabel}>{label}</Text>
                  <Text
                    selectable
                    style={[
                      styles.infoValue,
                      index === 2 && {
                        color: tones[statusTone(result.order.status)].ink,
                      },
                    ]}
                  >
                    {value}
                  </Text>
                </View>
              ))}
            </Group>
            {result.milestones.sampleComplete || result.milestones.transfer ? (
              <View style={{ gap: 8 }}>
                <SectionHeader title={zh ? "进度" : "Progress"} />
                <MilestoneTimeline result={result} zh={zh} />
              </View>
            ) : null}
            <View style={{ gap: 8 }}>
              <SectionHeader title={zh ? "流转记录" : "Transfers"} />
              {legs.length === 0 ? (
                <Group>
                  <Text style={styles.empty}>
                    {zh ? "暂无流转记录。" : "No transfers recorded."}
                  </Text>
                </Group>
              ) : null}
              {legs.map((leg) => (
                <LegCard key={leg.id} leg={leg} zh={zh} />
              ))}
              {legs.length ? (
                <Text style={styles.footnote}>
                  {result.inTransit.length
                    ? zh
                      ? "显示所有在途流转。"
                      : "Showing all transfers in transit."
                    : zh
                      ? "暂无在途流转，显示最近一次。"
                      : "Nothing in transit; showing the latest transfer."}
                </Text>
              ) : null}
            </View>
          </>
        ) : null}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    padding: 16,
    paddingBottom: 40,
    gap: 20,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    minHeight: 44,
    marginLeft: 16,
    paddingRight: 16,
    paddingVertical: 10,
  },
  separator: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: ios.separator,
  },
  infoLabel: { fontSize: 17, color: ios.label },
  infoValue: {
    fontSize: 17,
    color: ios.secondary,
    flexShrink: 1,
    textAlign: "right",
  },
  empty: { padding: 16, fontSize: 15, color: ios.secondary },
  footnote: { fontSize: 13, color: ios.secondary, paddingHorizontal: 4 },
});
