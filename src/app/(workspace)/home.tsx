import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  bucketLabel,
  bucketTone,
  EmptyRow,
  TaskRow,
  useTasks,
  type Bucket,
} from "../../../Workspace";
import { api, useSession } from "../../../session";
import {
  Avatar,
  colors,
  Group,
  ios,
  IosScreen,
  tones,
  ui,
  type Tone,
} from "../../../theme";

export default function Home() {
  const { session, locale, renew } = useSession();
  const zh = locale === "zh-CN";
  const { tasks, error, refreshing, reload } = useTasks({
    api,
    token: session?.accessToken ?? "",
    onExpired: renew,
    zh,
  });
  if (!session) return null;
  const today = new Date().toLocaleDateString(zh ? "zh-CN" : "en-AU", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  const count = (bucket?: Bucket) =>
    tasks
      ? tasks.filter((task) => !bucket || task.bucket === bucket).length
      : "—";
  const metrics: { bucket?: Bucket; label: string; tone: Tone }[] = [
    {
      bucket: "OVERDUE",
      label: bucketLabel("OVERDUE", zh, true),
      tone: bucketTone.OVERDUE,
    },
    {
      bucket: "TODAY",
      label: bucketLabel("TODAY", zh, true),
      tone: bucketTone.TODAY,
    },
    {
      bucket: "UPCOMING",
      label: bucketLabel("UPCOMING", zh, true),
      tone: bucketTone.UPCOMING,
    },
    { label: zh ? "全部待办" : "All tasks", tone: "neutral" },
  ];
  const preview = tasks?.slice(0, 3);

  return (
    <IosScreen
      kicker={today}
      title={zh ? "工作台" : "Workspace"}
      refreshing={refreshing}
      onRefresh={reload}
      accessory={
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={zh ? "我的账户" : "My account"}
          hitSlop={6}
          onPress={() => router.navigate("/account")}
        >
          <Avatar name={session.account.displayName} size={40} />
        </Pressable>
      }
    >
      <Pressable
        accessibilityRole="search"
        accessibilityLabel={zh ? "查询样板单号或款号" : "Search sample codes"}
        style={styles.search}
        onPress={() => router.navigate("/search")}
      >
        <Ionicons name="search" size={18} color={ios.secondary} />
        <Text style={styles.searchText}>
          {zh ? "样板单号或款号" : "Sample order or style code"}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={zh ? "扫码" : "Scan label"}
          hitSlop={10}
          onPress={() => router.navigate("/scan")}
        >
          <Ionicons name="scan-outline" size={22} color={colors.accent} />
        </Pressable>
      </Pressable>

      <View style={styles.metrics}>
        {metrics.map((metric) => (
          <Pressable
            key={metric.label}
            accessibilityRole="link"
            style={({ pressed }) => [styles.metric, pressed && ui.dim]}
            onPress={() =>
              router.navigate({
                pathname: "/tasks",
                params: { bucket: metric.bucket ?? "ALL" },
              })
            }
          >
            <View style={styles.metricLabelRow}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: tones[metric.tone].dot },
                ]}
              />
              <Text
                style={[styles.metricLabel, { color: tones[metric.tone].ink }]}
              >
                {metric.label}
              </Text>
            </View>
            <Text style={styles.metricValue}>{count(metric.bucket)}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ gap: 8 }}>
        <View style={styles.sectionRow}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            {zh ? "我的待办" : "My tasks"}
          </Text>
          <Pressable
            accessibilityRole="link"
            hitSlop={8}
            onPress={() =>
              router.navigate({ pathname: "/tasks", params: { bucket: "ALL" } })
            }
          >
            <Text style={styles.link}>{zh ? "全部" : "See all"}</Text>
          </Pressable>
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={ui.error}>
            {error}
          </Text>
        ) : null}
        <Group>
          {preview?.length === 0 ? (
            <EmptyRow text={zh ? "暂无待办。" : "No tasks due."} />
          ) : null}
          {preview?.map((task, index) => (
            <TaskRow
              key={task.id}
              task={task}
              zh={zh}
              last={index === preview.length - 1}
              variant="icon"
            />
          ))}
          {!tasks && !error ? (
            <EmptyRow text={zh ? "加载中…" : "Loading…"} />
          ) : null}
        </Group>
      </View>
    </IosScreen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: ios.fill,
  },
  searchText: { flex: 1, fontSize: 17, color: ios.secondary },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metric: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: ios.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  metricLabelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  metricLabel: { fontSize: 13, fontWeight: "600" },
  metricValue: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "700",
    color: ios.label,
    fontVariant: ["tabular-nums"],
  },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingHorizontal: 4,
  },
  sectionTitle: { fontSize: 20, fontWeight: "700", color: ios.label },
  link: { fontSize: 15, color: colors.accent },
});
