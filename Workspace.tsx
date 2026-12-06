import { CameraView, useCameraPermissions } from "expo-camera";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Account, createAuthClient, SampleResult, Task } from "./auth";

type Props = {
  api: ReturnType<typeof createAuthClient>;
  account: Account;
  token: string;
  onLogout: () => void;
  onExpired: () => void;
  busy: boolean;
  logoutError: string;
};

export function Workspace(props: Props) {
  const zh = props.account.locale === "zh-CN";
  const [tab, setTab] = useState<"tasks" | "scan">("tasks");
  return (
    <ScrollView
      contentContainerStyle={styles.screen}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.brand}>HELLO MOLLY ERP</Text>
      <Text style={styles.title}>{props.account.displayName}</Text>
      <View style={styles.row}>
        <Button
          title={zh ? "我的待办" : "My tasks"}
          disabled={tab === "tasks"}
          onPress={() => setTab("tasks")}
        />
        <Button
          title={zh ? "扫码查样板" : "Scan samples"}
          disabled={tab === "scan"}
          onPress={() => setTab("scan")}
        />
      </View>
      {tab === "tasks" ? (
        <Tasks {...props} zh={zh} />
      ) : (
        <Scan {...props} zh={zh} />
      )}
      {props.logoutError ? (
        <Text accessibilityRole="alert">{props.logoutError}</Text>
      ) : null}
      <Button
        title={zh ? "退出登录" : "Sign out"}
        onPress={props.onLogout}
        disabled={props.busy}
      />
    </ScrollView>
  );
}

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

function Tasks({ api, token, onExpired, zh }: Props & { zh: boolean }) {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    api
      .getTasks(token)
      .then(({ tasks }) => {
        if (active) setTasks(tasks);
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

  const groups = [
    { key: "OVERDUE", title: zh ? "逾期" : "Overdue" },
    { key: "TODAY", title: zh ? "今天" : "Today" },
    { key: "UPCOMING", title: zh ? "未来 7 天" : "Next 7 days" },
  ];
  return (
    <View style={styles.stack}>
      {error ? (
        <Text accessibilityRole="alert">{error}</Text>
      ) : tasks === null ? (
        <ActivityIndicator />
      ) : null}
      {tasks?.length === 0 ? (
        <Text>{zh ? "暂无待办。" : "No tasks due."}</Text>
      ) : null}
      {groups.map(({ key, title }) => {
        const rows = tasks?.filter((task) => task.bucket === key) ?? [];
        if (!rows.length) return null;
        return (
          <View key={key} style={styles.stack}>
            <Text style={styles.heading}>
              {title} · {rows.length}
            </Text>
            {rows.map((task) => (
              <View key={task.id} style={styles.card}>
                <Text style={styles.heading}>
                  {zh ? task.nodeName : task.nodeNameEn || task.nodeName}
                </Text>
                <Text>
                  {[task.documentCode, task.styleCode, task.planDate]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </View>
            ))}
          </View>
        );
      })}
      <Button
        title={zh ? "刷新" : "Refresh"}
        disabled={tasks === null && !error}
        onPress={() => {
          setTasks(null);
          setError("");
          setRevision((value) => value + 1);
        }}
      />
    </View>
  );
}

function Scan({ api, token, onExpired, zh }: Props & { zh: boolean }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [camera, setCamera] = useState(false);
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
  screen: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 70,
    gap: 18,
    backgroundColor: "#fbf4f1",
  },
  brand: { color: "#913b55", letterSpacing: 2, fontWeight: "700" },
  title: { color: "#251b20", fontSize: 28, fontWeight: "700" },
  heading: { color: "#251b20", fontSize: 17, fontWeight: "700" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  stack: { gap: 12 },
  card: { gap: 6, backgroundColor: "#fff", borderRadius: 12, padding: 16 },
  input: {
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    fontSize: 16,
  },
  camera: { height: 240, borderRadius: 12, overflow: "hidden" },
});
