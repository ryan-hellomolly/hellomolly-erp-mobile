import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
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
import { colors, Group, ios, IosScreen, tones, ui } from "../../../theme";

type Filter = Bucket | "ALL";
const buckets: Bucket[] = ["OVERDUE", "TODAY", "UPCOMING"];
const isFilter = (value: unknown): value is Filter =>
  value === "ALL" || buckets.includes(value as Bucket);

export default function TasksRoute() {
  const { session, locale, renew } = useSession();
  const zh = locale === "zh-CN";
  const { bucket } = useLocalSearchParams<{ bucket?: string }>();
  const [filter, setFilter] = useState<Filter>(
    isFilter(bucket) ? bucket : "ALL",
  );
  // Follow the home screen's metric shortcuts when this tab is already mounted.
  const [seenBucket, setSeenBucket] = useState(bucket);
  if (bucket !== seenBucket) {
    setSeenBucket(bucket);
    if (isFilter(bucket)) setFilter(bucket);
  }
  const { tasks, error, refreshing, reload } = useTasks({
    api,
    token: session?.accessToken ?? "",
    onExpired: renew,
    zh,
  });
  if (!session) return null;

  const count = (key: Filter) =>
    tasks?.filter((task) => key === "ALL" || task.bucket === key).length;
  const segments: { key: Filter; label: string }[] = [
    { key: "ALL", label: zh ? "全部" : "All" },
    ...buckets.map((key) => ({ key, label: bucketLabel(key, zh) })),
  ];
  const groups = buckets
    .filter((key) => filter === "ALL" || filter === key)
    .map((key) => ({
      key,
      rows: tasks?.filter((task) => task.bucket === key) ?? [],
    }))
    .filter((group) => group.rows.length > 0);

  return (
    <IosScreen
      title={zh ? "待办" : "Tasks"}
      refreshing={refreshing}
      onRefresh={reload}
      accessory={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={zh ? "刷新" : "Refresh"}
          style={({ pressed }) => [styles.refresh, pressed && ui.dim]}
          onPress={reload}
        >
          <Ionicons name="refresh" size={19} color={colors.accent} />
        </Pressable>
      }
    >
      <View accessibilityRole="tablist" style={styles.segmented}>
        {segments.map(({ key, label }) => {
          const selected = filter === key;
          const n = count(key);
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={[styles.segment, selected && styles.segmentOn]}
              onPress={() => setFilter(key)}
            >
              <Text style={styles.segmentText}>
                {n === undefined ? label : `${label} ${n}`}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? (
        <Text accessibilityRole="alert" style={ui.error}>
          {error}
        </Text>
      ) : null}
      {!tasks && !error ? (
        <Group>
          <EmptyRow text={zh ? "加载中…" : "Loading…"} />
        </Group>
      ) : null}
      {tasks && groups.length === 0 ? (
        <Group>
          <EmptyRow text={zh ? "暂无待办。" : "No tasks due."} />
        </Group>
      ) : null}

      {groups.map(({ key, rows }) => {
        const tone = tones[bucketTone[key]];
        return (
          <View key={key} style={{ gap: 6 }}>
            <View style={styles.groupHeader}>
              <View style={[styles.dot, { backgroundColor: tone.dot }]} />
              <Text
                accessibilityRole="header"
                style={[styles.groupTitle, { color: tone.ink }]}
              >
                {bucketLabel(key, zh, true)}
              </Text>
            </View>
            <Group>
              {rows.map((task, index) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  zh={zh}
                  last={index === rows.length - 1}
                  variant="date"
                />
              ))}
            </Group>
          </View>
        );
      })}
    </IosScreen>
  );
}

const styles = StyleSheet.create({
  refresh: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: ios.fill,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 3,
  },
  segmented: {
    flexDirection: "row",
    padding: 2,
    borderRadius: 9,
    backgroundColor: ios.fill,
  },
  segment: {
    flex: 1,
    minHeight: 32,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentOn: {
    backgroundColor: ios.card,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "600",
    color: ios.label,
    fontVariant: ["tabular-nums"],
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
    paddingTop: 4,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  groupTitle: { fontSize: 13, fontWeight: "600" },
});
