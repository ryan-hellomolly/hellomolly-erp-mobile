import Ionicons from "@expo/vector-icons/Ionicons";
import { useCallback, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { SampleResult } from "./auth";
import { errorMessage, statusLabel, statusTone, type Props } from "./Workspace";
import { Group, ios, Pill, SectionHeader, tones } from "./theme";

type OrderResult = Extract<SampleResult, { kind: "SAMPLE_ORDER" }>;
type Leg = OrderResult["inTransit"][number];

export function useSampleLookup({ api, token, onExpired, zh }: Props) {
  const [result, setResult] = useState<SampleResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const pending = useRef(false);
  const lookup = useCallback(
    async (value: string): Promise<"found" | "failed" | "skipped"> => {
      const code = value.trim();
      if (pending.current || !code) return "skipped";
      pending.current = true;
      setError("");
      setResult(null);
      setLoading(true);
      try {
        setResult(await api.scanSample(code, token));
        return "found";
      } catch (failure) {
        if (failure instanceof Error && failure.message === "HTTP_401") {
          onExpired();
          return "skipped";
        }
        setError(errorMessage(failure, zh));
        return "failed";
      } finally {
        pending.current = false;
        setLoading(false);
      }
    },
    [api, token, onExpired, zh],
  );
  const reset = useCallback(() => {
    setResult(null);
    setError("");
  }, []);
  return { result, error, loading, lookup, reset };
}

function place(
  label: string | null,
  warehouse: Leg["toWarehouse"],
  factory: Leg["toFactory"],
  zh: boolean,
) {
  return (
    label ||
    (!zh && warehouse?.nameEn) ||
    warehouse?.name ||
    factory?.name ||
    "—"
  );
}

export function legsOf(result: OrderResult) {
  if (result.inTransit.length) return result.inTransit;
  return result.lastLeg ? [result.lastLeg] : [];
}

export function orderMeta(result: OrderResult, zh: boolean) {
  return [
    `${zh ? "款号" : "Style"} ${result.order.style.code}`,
    result.order.factory?.name,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function OrderHeader({
  result,
  zh,
  large,
}: {
  result: OrderResult;
  zh: boolean;
  large?: boolean;
}) {
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.headerRow}>
        <Text
          accessibilityRole="header"
          selectable
          style={[styles.code, large && { fontSize: 28, lineHeight: 34 }]}
        >
          {result.order.code}
        </Text>
        <Pill
          label={statusLabel(result.order.status, zh)}
          tone={statusTone(result.order.status)}
        />
      </View>
      <Text style={styles.meta}>{orderMeta(result, zh)}</Text>
    </View>
  );
}

function Milestone({
  label,
  done,
  zh,
}: {
  label: string;
  done: boolean;
  zh: boolean;
}) {
  return (
    <View style={styles.milestone}>
      {done ? (
        <View style={[styles.check, { backgroundColor: tones.done.bg }]}>
          <Ionicons name="checkmark" size={17} color={tones.done.ink} />
        </View>
      ) : (
        <View style={styles.pendingRing} />
      )}
      <View>
        <Text style={styles.small}>{label}</Text>
        <Text
          style={[
            styles.milestoneState,
            { color: done ? tones.done.ink : ios.secondary },
          ]}
        >
          {done ? (zh ? "已完成" : "Done") : zh ? "未完成" : "Pending"}
        </Text>
      </View>
    </View>
  );
}

export function Milestones({
  result,
  zh,
}: {
  result: OrderResult;
  zh: boolean;
}) {
  const { sampleComplete, transfer } = result.milestones;
  if (!sampleComplete && !transfer) return null;
  return (
    <View style={styles.milestones}>
      {sampleComplete ? (
        <Milestone
          label={zh ? "样衣完成" : "Sample complete"}
          done={sampleComplete.done}
          zh={zh}
        />
      ) : null}
      {transfer ? (
        <Milestone
          label={zh ? "样板进仓" : "Warehouse receipt"}
          done={transfer.done}
          zh={zh}
        />
      ) : null}
    </View>
  );
}

// Vertical progress timeline for the detail page.
export function MilestoneTimeline({
  result,
  zh,
}: {
  result: OrderResult;
  zh: boolean;
}) {
  const { sampleComplete, transfer } = result.milestones;
  const steps = [
    sampleComplete && {
      key: "sample",
      label: zh ? "样衣完成" : "Sample complete",
      done: sampleComplete.done,
    },
    transfer && {
      key: "transfer",
      label: zh ? "样板进仓" : "Warehouse receipt",
      done: transfer.done,
    },
  ].filter((step): step is { key: string; label: string; done: boolean } =>
    Boolean(step),
  );
  if (!steps.length) return null;
  return (
    <Group>
      <View style={styles.timeline}>
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          return (
            <View key={step.key} style={styles.step}>
              <View style={styles.rail}>
                {step.done ? (
                  <View style={styles.stepDone}>
                    <Ionicons name="checkmark" size={14} color="#fff" />
                  </View>
                ) : (
                  <View style={styles.stepPending} />
                )}
                {!last ? (
                  <View
                    style={[
                      styles.line,
                      {
                        backgroundColor: step.done
                          ? tones.done.dot
                          : ios.separator,
                      },
                    ]}
                  />
                ) : null}
              </View>
              <View style={[styles.stepCopy, !last && { paddingBottom: 16 }]}>
                <Text style={styles.stepTitle}>{step.label}</Text>
                <Text
                  style={[
                    styles.small,
                    step.done && { color: tones.done.ink },
                  ]}
                >
                  {step.done ? (zh ? "已完成" : "Done") : zh ? "未完成" : "Pending"}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </Group>
  );
}

export function LegCard({ leg, zh }: { leg: Leg; zh: boolean }) {
  const tone = tones[statusTone(leg.status)];
  return (
    <View style={styles.leg}>
      <View style={[styles.iconTile, { backgroundColor: tone.bg }]}>
        <Ionicons name="swap-horizontal" size={19} color={tone.ink} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.headerRow}>
          <Text style={[styles.legCode, { flex: 1 }]}>{leg.code}</Text>
          <Pill
            label={statusLabel(leg.status, zh)}
            tone={statusTone(leg.status)}
          />
        </View>
        <View style={styles.route}>
          <Text style={styles.routeText} numberOfLines={1}>
            {place(leg.fromLabel, leg.fromWarehouse, leg.fromFactory, zh)}
          </Text>
          <Ionicons name="arrow-forward" size={15} color={ios.tertiary} />
          <Text style={styles.routeText} numberOfLines={1}>
            {place(leg.toLabel, leg.toWarehouse, leg.toFactory, zh)}
          </Text>
        </View>
      </View>
    </View>
  );
}

// Sample orders of a style, as tappable list rows.
export function StyleOrders({
  result,
  zh,
  onOpen,
}: {
  result: Extract<SampleResult, { kind: "STYLE" }>;
  zh: boolean;
  onOpen: (code: string) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ gap: 2, paddingHorizontal: 4 }}>
        <Text style={styles.small}>{zh ? "款号" : "Style"}</Text>
        <Text accessibilityRole="header" selectable style={styles.code}>
          {result.style.code}
        </Text>
      </View>
      <SectionHeader title={zh ? "样板单" : "Sample orders"} />
      <Group>
        {result.orders.length === 0 ? (
          <Text style={styles.empty}>
            {zh ? "此款暂无样板单。" : "No sample orders for this style."}
          </Text>
        ) : null}
        {result.orders.map((order, index) => (
          <Pressable
            key={order.id}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.listRow,
              pressed && { backgroundColor: ios.separator },
            ]}
            onPress={() => onOpen(order.code)}
          >
            <View
              style={[
                styles.listBody,
                index < result.orders.length - 1 && styles.separator,
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.legCode}>{order.code}</Text>
                {order.factory ? (
                  <Text style={styles.small}>{order.factory.name}</Text>
                ) : null}
              </View>
              <Pill
                label={statusLabel(order.status, zh)}
                tone={statusTone(order.status)}
              />
              <Ionicons name="chevron-forward" size={16} color={ios.chevron} />
            </View>
          </Pressable>
        ))}
      </Group>
    </View>
  );
}

export function ErrorText({ text }: { text: string }) {
  return (
    <Text accessibilityRole="alert" style={{ fontSize: 15, lineHeight: 21, color: ios.error }}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  code: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    color: ios.label,
    fontVariant: ["tabular-nums"],
    flexShrink: 1,
  },
  meta: { fontSize: 15, color: ios.secondary },
  small: { fontSize: 13, color: ios.secondary },
  milestones: { flexDirection: "row", gap: 10 },
  milestone: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: ios.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pendingRing: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: ios.chevron,
  },
  milestoneState: { fontSize: 15, fontWeight: "600" },
  leg: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: ios.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  legCode: {
    fontSize: 16,
    fontWeight: "600",
    color: ios.label,
    fontVariant: ["tabular-nums"],
  },
  route: { flexDirection: "row", alignItems: "center", gap: 6 },
  routeText: { fontSize: 14, color: ios.secondary, flexShrink: 1 },
  listRow: { paddingLeft: 16 },
  listBody: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    paddingVertical: 8,
    paddingRight: 14,
  },
  separator: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: ios.separator,
  },
  empty: { padding: 16, fontSize: 15, color: ios.secondary },
  timeline: { paddingHorizontal: 16, paddingVertical: 14 },
  step: { flexDirection: "row", gap: 12 },
  rail: { alignItems: "center", width: 22 },
  stepDone: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: tones.done.dot,
    alignItems: "center",
    justifyContent: "center",
  },
  stepPending: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: ios.chevron,
  },
  line: { width: 2, flex: 1, minHeight: 18, marginVertical: 2 },
  stepCopy: { flex: 1, gap: 2 },
  stepTitle: { fontSize: 16, fontWeight: "600", color: ios.label },
});
