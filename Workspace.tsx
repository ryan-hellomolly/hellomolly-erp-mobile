import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "expo-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { StyleSheet, Text, View } from "react-native";
import type { createAuthClient, Task } from "./auth";
import { api, useSession } from "./session";
import { ios, Pill, tones, type Tone } from "./theme";

export type Api = ReturnType<typeof createAuthClient>;
export type Props = {
  api: Api;
  token: string;
  onExpired: () => void;
  zh: boolean;
};

const statusLabels: Record<string, [string, string]> = {
  PENDING_SUBMIT: ["待提交", "Pending submission"],
  PENDING_REVIEW: ["待审核", "Pending review"],
  APPROVED: ["已审核", "Approved"],
  REJECTED: ["已驳回", "Rejected"],
  IN_TRANSIT: ["运输中", "In transit"],
  PARTIAL: ["部分签收", "Partially received"],
  RECEIVED: ["已签收", "Received"],
  LOST: ["遗失", "Lost"],
  CANCELLED: ["已取消", "Cancelled"],
};

export function statusLabel(status: string, zh: boolean) {
  return statusLabels[status]?.[zh ? 0 : 1] ?? status;
}

export function statusTone(status: string): Tone {
  if (status === "REJECTED" || status === "LOST") return "overdue";
  if (status === "APPROVED" || status === "RECEIVED") return "done";
  if (status === "IN_TRANSIT" || status === "PARTIAL") return "upcoming";
  if (status === "CANCELLED") return "neutral";
  return "today";
}

export function errorMessage(error: unknown, zh: boolean) {
  const code = error instanceof Error ? error.message : "";
  if (code === "HTTP_403")
    return zh ? "当前账号没有访问权限。" : "Your account does not have access.";
  if (code === "HTTP_404")
    return zh
      ? "找不到该样板单或款号。"
      : "No sample order or style matches this code.";
  return zh
    ? "加载失败，请重试。"
    : "Could not load the data. Please try again.";
}

export type Bucket = Task["bucket"];
export const bucketTone: Record<Bucket, Tone> = {
  OVERDUE: "overdue",
  TODAY: "today",
  UPCOMING: "upcoming",
};
export function bucketLabel(bucket: Bucket, zh: boolean, long?: boolean) {
  if (bucket === "OVERDUE") return zh ? "逾期" : "Overdue";
  if (bucket === "TODAY")
    return zh ? (long ? "今天到期" : "今天") : long ? "Due today" : "Today";
  return zh ? "临期" : "Upcoming";
}

type TasksState = {
  tasks: Task[] | null;
  failure: unknown;
  refreshing: boolean;
  /** Pull to refresh: shows the spinner. */
  reload: () => void;
  /** Background refresh when the cached list is older than a minute. */
  refreshIfStale: () => void;
};
const TasksContext = createContext<TasksState | null>(null);
const STALE_MS = 60_000;

// Loads the signed-in user's tasks once for all workspace tabs, keeps the last
// result on screen while refreshing, and refetches when the token changes.
export function TasksProvider({ children }: PropsWithChildren) {
  const { session, renew } = useSession();
  const token = session?.accessToken ?? "";
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const loadedAt = useRef(0);
  const request = useRef(0);
  const load = useCallback(async () => {
    if (!token) return;
    const id = ++request.current;
    try {
      const { tasks } = await api.getTasks(token);
      if (id !== request.current) return;
      loadedAt.current = Date.now();
      setTasks(tasks);
      setFailure(null);
    } catch (error) {
      if (id !== request.current) return;
      if (error instanceof Error && error.message === "HTTP_401") renew();
      else setFailure(error);
    } finally {
      if (id === request.current) setRefreshing(false);
    }
  }, [token, renew]);
  useEffect(() => {
    void load();
  }, [load]);
  const reload = useCallback(() => {
    setRefreshing(true);
    void load();
  }, [load]);
  const refreshIfStale = useCallback(() => {
    if (Date.now() - loadedAt.current > STALE_MS) void load();
  }, [load]);
  const value = useMemo(
    () => ({ tasks, failure, refreshing, reload, refreshIfStale }),
    [tasks, failure, refreshing, reload, refreshIfStale],
  );
  return <TasksContext value={value}>{children}</TasksContext>;
}

export function useTasks(zh: boolean) {
  const state = useContext(TasksContext);
  if (!state) throw new Error("useTasks needs TasksProvider");
  const { refreshIfStale } = state;
  useFocusEffect(
    useCallback(() => {
      refreshIfStale();
    }, [refreshIfStale]),
  );
  return {
    ...state,
    error: state.failure ? errorMessage(state.failure, zh) : "",
  };
}

function taskIcon(task: Task): React.ComponentProps<typeof Ionicons>["name"] {
  const name = `${task.nodeName} ${task.nodeNameEn}`.toLowerCase();
  if (/寄|运|ship|send|deliver/.test(name)) return "paper-plane-outline";
  if (/仓|warehouse|receiv/.test(name)) return "cube-outline";
  if (/样衣|sample|fit/.test(name)) return "shirt-outline";
  return "document-text-outline";
}

function shortDate(planDate: string) {
  const match = /^\d{4}-(\d{2})-(\d{2})/.exec(planDate);
  return match ? `${match[1]}/${match[2]}` : planDate;
}

// One row in an inset grouped list. `variant="icon"` shows a tinted node icon
// and a status pill (home); `variant="date"` shows the plan date (tasks tab).
export function TaskRow({
  task,
  zh,
  last,
  variant,
}: {
  task: Task;
  zh: boolean;
  last: boolean;
  variant: "icon" | "date";
}) {
  const tone = tones[bucketTone[task.bucket]];
  const meta = [task.documentCode, task.styleCode]
    .concat(variant === "icon" ? [shortDate(task.planDate)] : [])
    .filter(Boolean)
    .join(" · ");
  return (
    <View style={styles.row}>
      {variant === "icon" ? (
        <View style={[styles.iconTile, { backgroundColor: tone.bg }]}>
          <Ionicons name={taskIcon(task)} size={19} color={tone.ink} />
        </View>
      ) : null}
      <View style={[styles.rowBody, !last && styles.separator]}>
        <View style={styles.rowCopy}>
          <Text style={styles.rowTitle}>
            {zh ? task.nodeName : task.nodeNameEn || task.nodeName}
          </Text>
          <Text style={styles.rowMeta}>{meta}</Text>
        </View>
        {variant === "icon" ? (
          <Pill
            label={bucketLabel(task.bucket, zh)}
            tone={bucketTone[task.bucket]}
          />
        ) : (
          <Text style={[styles.date, { color: tone.ink }]}>
            {task.bucket === "TODAY"
              ? bucketLabel("TODAY", zh)
              : shortDate(task.planDate)}
          </Text>
        )}
      </View>
    </View>
  );
}

export function EmptyRow({ text }: { text: string }) {
  return <Text style={styles.empty}>{text}</Text>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingLeft: 14,
    minHeight: 60,
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingRight: 14,
    alignSelf: "stretch",
  },
  separator: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: ios.separator,
  },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontSize: 16, fontWeight: "600", color: ios.label },
  rowMeta: {
    fontSize: 13,
    color: ios.secondary,
    fontVariant: ["tabular-nums"],
  },
  date: { fontSize: 15, fontWeight: "600", fontVariant: ["tabular-nums"] },
  empty: { padding: 16, fontSize: 15, color: ios.secondary },
});
