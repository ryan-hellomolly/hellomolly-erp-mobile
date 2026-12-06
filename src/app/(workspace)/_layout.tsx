import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSession } from "../../../session";
import { colors, ui } from "../../../theme";

export default function WorkspaceLayout() {
  const { locale } = useSession();
  const zh = locale === "zh-CN";
  const icon = (name: React.ComponentProps<typeof Ionicons>["name"]) =>
    function TabIcon({ focused }: { focused: boolean }) {
      return (
        <Ionicons
          name={name}
          color={focused ? colors.accent : colors.ink}
          size={22}
        />
      );
    };
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.ink,
        tabBarStyle: {
          backgroundColor: colors.paper,
          borderTopColor: colors.line,
        },
        tabBarLabelStyle: { fontSize: 10 },
        headerStyle: { backgroundColor: colors.paper },
        headerTitleStyle: {
          fontFamily: ui.title.fontFamily,
          color: colors.ink,
        },
        headerTintColor: colors.ink,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          headerShown: false,
          title: zh ? "首页" : "Home",
          tabBarIcon: icon("home-outline"),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: zh ? "查询" : "Search",
          tabBarIcon: icon("search-outline"),
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: zh ? "扫码" : "Scan",
          tabBarIcon: () => (
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: colors.accent,
                alignItems: "center",
                justifyContent: "center",
                marginTop: -12,
              }}
            >
              <Ionicons name="scan-outline" size={24} color="#fff" />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: zh ? "待办" : "Tasks",
          tabBarIcon: icon("checkbox-outline"),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          headerShown: false,
          tabBarStyle: { display: "none" },
          title: zh ? "更多" : "More",
          tabBarIcon: icon("ellipsis-horizontal"),
        }}
      />
    </Tabs>
  );
}
