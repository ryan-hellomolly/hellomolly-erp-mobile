import { Text } from "react-native";
import { Tasks } from "../../../Workspace";
import { api, useSession } from "../../../session";
import { Page, ui } from "../../../theme";

export default function TasksRoute() {
  const { session, locale, renew } = useSession();
  if (!session) return null;
  const zh = locale === "zh-CN";
  return (
    <Page>
      <Text accessibilityRole="header" style={ui.title}>
        {zh ? "我的待办" : "My tasks"}
      </Text>
      <Tasks api={api} token={session.accessToken} onExpired={renew} zh={zh} />
    </Page>
  );
}
