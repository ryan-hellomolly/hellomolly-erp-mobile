import { Redirect } from "expo-router";
import { useSession } from "../../../../session";

export default function GoogleReturn() {
  const { session, loading } = useSession();
  if (loading) return null;
  return <Redirect href={session ? "/home" : "/login"} />;
}
