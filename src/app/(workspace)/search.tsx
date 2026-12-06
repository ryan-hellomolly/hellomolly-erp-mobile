import { Text } from "react-native";
import { Scan } from "../../../Workspace";
import { api, useSession } from "../../../session";
import { Page, ui } from "../../../theme";

export default function SearchRoute() {
  const { session, locale, renew } = useSession();
  if (!session) return null;
  const zh = locale === "zh-CN";
  return (
    <Page>
      <Text accessibilityRole="header" style={ui.title}>
        {zh ? "样板查询" : "Sample search"}
      </Text>
      <Scan
        api={api}
        token={session.accessToken}
        onExpired={renew}
        zh={zh}
        manual
      />
    </Page>
  );
}
