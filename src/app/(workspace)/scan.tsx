import Ionicons from "@expo/vector-icons/Ionicons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
import { FilledButton, ios } from "../../../theme";

export default function ScanRoute() {
  const { session, locale, renew } = useSession();
  const zh = locale === "zh-CN";
  const [permission, requestPermission] = useCameraPermissions();
  const [focused, setFocused] = useState(false);
  const [torch, setTorch] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const lastCode = useRef("");
  const [scannedCode, setScannedCode] = useState("");
  const { result, error, loading, lookup, reset } = useSampleLookup({
    api,
    token: session?.accessToken ?? "",
    onExpired: renew,
    zh,
  });
  // Mount the camera only while this tab is on screen.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        setTorch(false);
      };
    }, []),
  );
  if (!session) return null;

  const sheetOpen = loading || !!result || !!error;
  const scanning = focused && !!permission?.granted && !cameraError;
  // iOS suppresses haptics while the camera is running, so the camera stops
  // as soon as a code is read and restarts on "Scan another".
  const cameraLive = scanning && !sheetOpen;
  const scanAgain = () => {
    lastCode.current = "";
    reset();
  };
  const onScanned = ({ data }: { data: string }) => {
    if (sheetOpen || data === lastCode.current) return;
    lastCode.current = data;
    setScannedCode(data);
    const cameraStopped = new Promise((done) => setTimeout(done, 350));
    void Promise.all([lookup(data), cameraStopped]).then(([outcome]) => {
      if (outcome === "skipped") return;
      void Haptics.notificationAsync(
        outcome === "found"
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Error,
      ).catch(() => {});
    });
  };
  const legs = result?.kind === "SAMPLE_ORDER" ? legsOf(result) : [];

  return (
    <View style={styles.page}>
      {focused ? <StatusBar style="light" /> : null}
      {cameraLive ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: ["code128"] }}
          onBarcodeScanned={onScanned}
          onMountError={() =>
            setCameraError(
              zh
                ? "无法开启相机，请手输编号。"
                : "Could not open the camera. Enter the code manually.",
            )
          }
        />
      ) : null}

      <SafeAreaView edges={["top", "left", "right"]} style={styles.overlay}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={zh ? "关闭扫码" : "Close scanner"}
            style={styles.round}
            onPress={() => router.navigate("/home")}
          >
            <Ionicons name="close" size={22} color="#fff" />
          </Pressable>
          {cameraLive ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                torch
                  ? zh
                    ? "关闭手电筒"
                    : "Turn off flashlight"
                  : zh
                    ? "打开手电筒"
                    : "Turn on flashlight"
              }
              accessibilityState={{ selected: torch }}
              style={[styles.round, torch && { backgroundColor: "#fff" }]}
              onPress={() => setTorch((value) => !value)}
            >
              <Ionicons
                name={torch ? "flashlight" : "flashlight-outline"}
                size={20}
                color={torch ? ios.label : "#fff"}
              />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.center}>
          {permission && !permission.granted ? (
            <View style={styles.permission}>
              <Ionicons name="camera-outline" size={40} color="#fff" />
              <Text style={styles.hint}>
                {permission.canAskAgain
                  ? zh
                    ? "允许使用相机来扫描样板标签。"
                    : "Allow camera access to scan sample labels."
                  : zh
                    ? "请在系统设置开启相机权限，或手输编号。"
                    : "Enable camera access in Settings or enter the code manually."}
              </Text>
              {permission.canAskAgain ? (
                <Pressable
                  accessibilityRole="button"
                  style={styles.chip}
                  onPress={() => void requestPermission()}
                >
                  <Text style={styles.chipText}>
                    {zh ? "允许使用相机" : "Allow camera"}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <>
              <View style={styles.frame}>
                <View style={[styles.corner, styles.tl]} />
                <View style={[styles.corner, styles.tr]} />
                <View style={[styles.corner, styles.bl]} />
                <View style={[styles.corner, styles.br]} />
              </View>
              <Text style={styles.hint}>
                {cameraError ||
                  (zh
                    ? "将条码对准框内，自动识别"
                    : "Align the barcode inside the frame")}
              </Text>
            </>
          )}
          {!sheetOpen ? (
            <Pressable
              accessibilityRole="button"
              style={styles.chip}
              onPress={() => router.navigate("/search")}
            >
              <Ionicons name="keypad-outline" size={16} color="#fff" />
              <Text style={styles.chipText}>
                {zh ? "手输编号" : "Enter code"}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </SafeAreaView>

      {sheetOpen ? (
        <SafeAreaView
          edges={["bottom", "left", "right"]}
          style={styles.sheet}
          accessibilityLabel={zh ? "扫码结果" : "Scan result"}
        >
          <View style={styles.grabber} />
          <ScrollView
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ gap: 14, paddingBottom: 4 }}
          >
          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={ios.secondary} />
              <Text style={styles.loadingText}>
                {zh ? `正在查询 ${scannedCode}` : `Looking up ${scannedCode}`}
              </Text>
            </View>
          ) : null}
          {error ? <ErrorText text={error} /> : null}
          {result?.kind === "SAMPLE_ORDER" ? (
            <>
              <OrderHeader result={result} zh={zh} />
              <Milestones result={result} zh={zh} />
              {legs.slice(0, 1).map((leg) => (
                <LegCard key={leg.id} leg={leg} zh={zh} />
              ))}
              <FilledButton
                label={zh ? "查看详情" : "View details"}
                onPress={() =>
                  router.push({
                    pathname: "/sample/[code]",
                    params: { code: result.order.code },
                  })
                }
              />
            </>
          ) : null}
          {result?.kind === "STYLE" ? (
            <StyleOrders
              result={result}
              zh={zh}
              onOpen={(code) =>
                router.push({ pathname: "/sample/[code]", params: { code } })
              }
            />
          ) : null}
          {!loading ? (
            <FilledButton
              plain
              label={zh ? "继续扫码" : "Scan another"}
              onPress={scanAgain}
            />
          ) : null}
          </ScrollView>
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const CORNER = 34;
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#161617" },
  overlay: { flex: 1 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    alignItems: "center",
    gap: 16,
    paddingTop: 48,
    paddingHorizontal: 24,
  },
  frame: { width: 290, height: 140 },
  corner: {
    position: "absolute",
    width: CORNER,
    height: CORNER,
    borderColor: "#fff",
  },
  tl: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 14,
  },
  tr: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 14,
  },
  bl: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 14,
  },
  br: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 14,
  },
  hint: { color: "#fff", fontSize: 15, textAlign: "center" },
  permission: { alignItems: "center", gap: 14, paddingVertical: 24 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  chipText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: "75%",
    backgroundColor: ios.background,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    gap: 14,
  },
  grabber: {
    alignSelf: "center",
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#C7C7CC",
  },
  loading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  loadingText: { fontSize: 15, color: ios.secondary },
});
