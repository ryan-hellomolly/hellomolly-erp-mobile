import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { useSession } from "../../../session";
import { TasksProvider } from "../../../Workspace";
import { usePalette } from "../../../theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

export default function WorkspaceLayout() {
  const { locale } = useSession();
  const zh = locale === "zh-CN";
  const palette = usePalette();
  const icon = (outline: IconName, filled: IconName) =>
    function TabIcon({
      focused,
      color,
    }: {
      focused: boolean;
      color: ColorValue;
    }) {
      return (
        <Ionicons
          name={focused ? filled : outline}
          color={color as string}
          size={25}
        />
      );
    };
  return (
    <TasksProvider>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.tertiary,
        tabBarStyle: {
          backgroundColor: palette.bar,
          borderTopColor: palette.barBorder,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "500" },
        sceneStyle: { backgroundColor: palette.background },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: zh ? "首页" : "Home",
          tabBarIcon: icon("home-outline", "home"),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: zh ? "待办" : "Tasks",
          tabBarIcon: icon("checkbox-outline", "checkbox"),
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: zh ? "扫码" : "Scan",
          tabBarIcon: icon("scan-outline", "scan"),
          // The scanner is full screen; it has its own close button.
          tabBarStyle: { display: "none" },
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: zh ? "查询" : "Search",
          tabBarIcon: icon("search-outline", "search"),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: zh ? "我的" : "Me",
          tabBarIcon: icon("person-circle-outline", "person-circle"),
        }}
      />
    </Tabs>
    </TasksProvider>
  );
}
