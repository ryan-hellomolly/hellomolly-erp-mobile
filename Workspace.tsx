import { CameraView, useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Button,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { createAuthClient, SampleResult, Task } from "./auth";
import { colors, ui } from "./theme";

type Props = {
  api: ReturnType<typeof createAuthClient>;
  token: string;
  onExpired: () => void;
  zh: boolean;
};

const statusLabels: Record<string, [string, string]> = {
  PENDING_SUBMIT: ["待提交", "Pending submission"],
  PENDING_REVIEW: ["待审核", "Pending review"],
  APPROVED: ["已审核", "Approved"],
  REJECTED: ["已驳回", "Rejected"],
  IN_TRANSIT: ["在途", "In transit"],
  PARTIAL: ["部分签收", "Partially received"],
  RECEIVED: ["已签收", "Received"],
  LOST: ["遗失", "Lost"],
  CANCELLED: ["已取消", "Cancelled"],
};

function statusLabel(status: string, zh: boolean) {
  return statusLabels[status]?.[zh ? 0 : 1] ?? status;
}

function errorMessage(error: unknown, zh: boolean) {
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

export function Tasks({
  api,
  token,
  onExpired,
  zh,
  summary,
  shortcuts,
  onViewAll,
}: Props & {
  summary?: boolean;
  shortcuts?: ReactNode;
  onViewAll?: () => void;
}) {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    api
      .getTasks(token)
      .then(({ tasks }) => {
        if (active) {
          setTasks(tasks);
          setError("");
        }
      })
      .catch((failure: unknown) => {
        if (!active) return;
        if (failure instanceof Error && failure.message === "HTTP_401")
          onExpired();
        else setError(errorMessage(failure, zh));
      });
    return () => {
      active = false;
    };
  }, [api, token, onExpired, zh, revision]);

  const labels = {
    OVERDUE: { text: zh ? "逾期" : "Overdue", tone: "#F6E2E8", ink: "#803B54" },
    TODAY: { text: zh ? "今天" : "Today", tone: "#F7ECE4", ink: "#765343" },
    UPCOMING: {
      text: zh ? "临期" : "Upcoming",
      tone: "#E8EBE6",
      ink: "#4F6151",
    },
  };
  const attention = tasks?.filter((task) => task.bucket !== "UPCOMING").length;
  const rows = summary ? tasks?.slice(0, 3) : tasks;
  return (
    <View style={styles.stack}>
      {summary ? (
        <>
          <LinearGradient
            colors={["#995169", "#AD667E"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.metrics}
          >
            <View style={styles.metric}>
              <Text style={styles.value}>{tasks?.length ?? "—"}</Text>
              <Text style={styles.metricLabel}>
                {zh ? "待处理" : "Open tasks"}
              </Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metric}>
              <Text style={styles.value}>{attention ?? "—"}</Text>
              <Text style={styles.metricLabel}>
                {zh ? "需要关注" : "Need attention"}
              </Text>
            </View>
          </LinearGradient>
          {shortcuts}
          <View style={styles.taskHeader}>
            <Text
              accessibilityRole="header"
              style={[ui.title, styles.sectionTitle]}
            >
              {zh ? "我的待办" : "My tasks"}
            </Text>
            <Pressable accessibilityRole="link" hitSlop={8} onPress={onViewAll}>
              <Text style={styles.link}>{zh ? "查看全部" : "View all"}</Text>
            </Pressable>
          </View>
        </>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" style={ui.error}>
          {error}
        </Text>
      ) : tasks === null ? (
        <ActivityIndicator color={colors.accent} />
      ) : null}
      {rows?.length === 0 ? (
        <View style={styles.list}>
          <Text style={styles.empty}>
            {zh ? "暂无待办。" : "No tasks due."}
          </Text>
        </View>
      ) : null}
      {rows?.length ? (
        <View style={styles.list}>
          {rows.map((task, index) => {
            const label = labels[task.bucket];
            return (
              <View
                key={task.id}
                style={[styles.taskRow, index > 0 && styles.rowBorder]}
              >
                <View
                  style={[styles.taskBar, { backgroundColor: label.ink }]}
                />
                <View style={styles.taskCopy}>
                  <Text style={styles.taskName}>
                    {zh ? task.nodeName : task.nodeNameEn || task.nodeName}
                  </Text>
                  <Text style={styles.taskMeta}>
                    {[task.documentCode, task.styleCode, task.planDate]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.pill,
                    { backgroundColor: label.tone, color: label.ink },
                  ]}
                >
                  {label.text}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
      {!summary || error ? (
        <Button
          color={colors.accent}
          title={zh ? "刷新" : "Refresh"}
          disabled={tasks === null && !error}
          onPress={() => {
            setTasks(null);
            setError("");
            setRevision((value) => value + 1);
          }}
        />
      ) : null}
    </View>
  );
}

export function Scan({
  api,
  token,
  onExpired,
  zh,
  manual,
}: Props & { manual?: boolean }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [camera, setCamera] = useState(false);
  useFocusEffect(useCallback(() => () => setCamera(false), []));
  const [code, setCode] = useState("");
  const [result, setResult] = useState<SampleResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const pending = useRef(false);
  const lookup = useCallback(
    async (value: string) => {
      if (pending.current || !value.trim()) return;
      pending.current = true;
      setCamera(false);
      setCode(value.trim());
      setError("");
      setResult(null);
      setLoading(true);
      try {
        setResult(await api.scanSample(value.trim(), token));
      } catch (failure) {
        if (failure instanceof Error && failure.message === "HTTP_401")
          onExpired();
        else setError(errorMessage(failure, zh));
      } finally {
        pending.current = false;
        setLoading(false);
      }
    },
    [api, token, onExpired, zh],
  );

  async function openCamera() {
    try {
      const status = permission?.granted
        ? permission
        : await requestPermission();
      if (status.granted) {
        setError("");
        setCamera(true);
      } else {
        setError(
          zh
            ? "请在系统设置开启相机权限，或手输编号。"
            : "Enable camera access in Settings or enter the code manually.",
        );
      }
    } catch {
      setError(
        zh
          ? "无法开启相机，请手输编号。"
          : "Could not open the camera. Enter the code manually.",
      );
    }
  }
  const legs =
    result?.kind === "SAMPLE_ORDER"
      ? result.inTransit.length
        ? result.inTransit
        : result.lastLeg
          ? [result.lastLeg]
          : []
      : [];
  return (
    <View style={styles.stack}>
      <TextInput
        style={styles.input}
        value={code}
        onChangeText={setCode}
        editable={!loading}
        maxLength={120}
        autoCapitalize="characters"
        autoCorrect={false}
        onSubmitEditing={() => void lookup(code)}
        placeholder={zh ? "输入样板单号或款号" : "Sample order or style code"}
        accessibilityLabel={
          zh ? "样板单号或款号" : "Sample order or style code"
        }
      />
      <View style={styles.row}>
        <Button
          title={zh ? "查询" : "Look up"}
          disabled={loading || !code.trim()}
          onPress={() => void lookup(code)}
        />
        {!manual ? (
          <Button
            title={
              camera
                ? zh
                  ? "关闭相机"
                  : "Close camera"
                : zh
                  ? "扫码"
                  : "Scan label"
            }
            disabled={loading}
            onPress={() => (camera ? setCamera(false) : void openCamera())}
          />
        ) : null}
      </View>
      {camera ? (
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ["code128"] }}
          onBarcodeScanned={({ data }) => void lookup(data)}
          onMountError={() => {
            setCamera(false);
            setError(
              zh
                ? "无法开启相机，请手输编号。"
                : "Could not open the camera. Enter the code manually.",
            );
          }}
        />
      ) : null}
      {loading ? <ActivityIndicator /> : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {result?.kind === "STYLE" ? (
        <View style={styles.stack}>
          <Text style={styles.heading}>{result.style.code}</Text>
          {result.orders.length === 0 ? (
            <Text>
              {zh ? "此款暂无样板单。" : "No sample orders for this style."}
            </Text>
          ) : null}
          {result.orders.map((order) => (
            <Button
              key={order.id}
              title={order.code}
              onPress={() => void lookup(order.code)}
            />
          ))}
        </View>
      ) : null}
      {result?.kind === "SAMPLE_ORDER" ? (
        <View style={styles.stack}>
          <View style={styles.card}>
            <Text style={styles.heading}>{result.order.code}</Text>
            <Text>
              {[
                result.order.style.code,
                result.order.factory?.name,
                statusLabel(result.order.status, zh),
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
          {result.milestones.sampleComplete ? (
            <Text>
              {zh ? "样衣完成" : "Sample complete"} ·{" "}
              {result.milestones.sampleComplete.done
                ? zh
                  ? "已完成"
                  : "Done"
                : zh
                  ? "未完成"
                  : "Pending"}
            </Text>
          ) : null}
          {result.milestones.transfer ? (
            <Text>
              {zh ? "样板进仓" : "Warehouse receipt"} ·{" "}
              {result.milestones.transfer.done
                ? zh
                  ? "已完成"
                  : "Done"
                : zh
                  ? "未完成"
                  : "Pending"}
            </Text>
          ) : null}
          {legs.length === 0 ? (
            <Text>{zh ? "暂无流转记录。" : "No transfers recorded."}</Text>
          ) : null}
          {legs.map((leg) => (
            <View key={leg.id} style={styles.card}>
              <Text style={styles.heading}>
                {leg.code} · {statusLabel(leg.status, zh)}
              </Text>
              <Text>
                {[
                  leg.fromLabel ||
                    (!zh && leg.fromWarehouse?.nameEn) ||
                    leg.fromWarehouse?.name ||
                    leg.fromFactory?.name,
                  leg.toLabel ||
                    (!zh && leg.toWarehouse?.nameEn) ||
                    leg.toWarehouse?.name ||
                    leg.toFactory?.name,
                ]
                  .filter(Boolean)
                  .join(" → ")}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  metrics: {
    borderRadius: 16,
    minHeight: 96,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
  },
  metric: { flex: 1, paddingHorizontal: 12 },
  metricDivider: { height: 48, width: 1, backgroundColor: "#FFFFFF6B" },
  metricLabel: { color: "#FFFFFF", fontSize: 14 },
  value: { color: "#FFFFFF", fontFamily: ui.title.fontFamily, fontSize: 35 },
  taskHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { fontSize: 22, lineHeight: 30 },
  link: { color: colors.accent },
  list: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
  },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  rowBorder: { borderTopWidth: 1, borderColor: colors.line },
  taskBar: { width: 3, height: 26, borderRadius: 2 },
  taskCopy: { flex: 1, gap: 3 },
  taskName: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  taskMeta: { color: colors.muted, fontSize: 12 },
  pill: {
    fontSize: 11,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
  },
  empty: { padding: 16, color: colors.muted },
  heading: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  stack: { gap: 12 },
  card: {
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
  },
  input: {
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  camera: { height: 240, borderRadius: 12, overflow: "hidden" },
});
