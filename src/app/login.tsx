import { SafeAreaView } from "react-native-safe-area-context";
import Login from "../../App";
import { colors } from "../../theme";

export default function LoginRoute() {
  return (
    <SafeAreaView
      edges={["bottom", "left", "right"]}
      style={{ flex: 1, backgroundColor: colors.paper }}
    >
      <Login />
    </SafeAreaView>
  );
}
