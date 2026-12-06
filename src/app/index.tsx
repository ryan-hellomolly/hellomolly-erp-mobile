import { Redirect } from "expo-router";
import { useSession } from "../../session";

export default function Start() {
  const { session, loading } = useSession();
  return loading ? null : <Redirect href={session ? "/home" : "/login"} />;
}
