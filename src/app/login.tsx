import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import Login from "../../App";
import { colors } from "../../theme";

export default function LoginRoute() {
  return (
    <SafeAreaView
      edges={["bottom", "left", "right"]}
      style={{ flex: 1, backgroundColor: colors.paper }}
    >
      {/* The sign-in page keeps its light brand look in dark mode. */}
      <StatusBar style="dark" />
      <Login />
    </SafeAreaView>
  );
}
