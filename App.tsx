import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { createAuthClient, type Account } from "./auth";
import { Workspace } from "./Workspace";

const api = createAuthClient(
  process.env.EXPO_PUBLIC_ERP_URL || "http://localhost:3000",
);
type Session = { account: Account; accessToken: string; refreshToken: string };

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const disabled = busy || (!session && (!email.trim() || !password));
  const expireSession = useCallback(() => {
    setSession(null);
    setError("Your session expired. Please sign in again.");
  }, []);

  async function submit() {
    if (disabled) return;
    setBusy(true);
    setError("");
    try {
      if (session) {
        await api.logout(session.refreshToken);
        setSession(null);
      } else {
        const credentials = await api.login(email.trim(), password);
        const { user } = await api
          .getAccount(credentials.accessToken)
          .catch(async (failure) => {
            await api.logout(credentials.refreshToken).catch(() => undefined);
            throw failure;
          });
        setPassword("");
        setSession({ account: user, ...credentials });
      }
    } catch (failure) {
      const code = failure instanceof Error ? failure.message : "";
      if (session) setError("Could not sign out. Please try again.");
      else if (code === "SSO_REQUIRED")
        setError("This account requires Google sign-in.");
      else if (code === "HTTP_401") setError("Check your email and password.");
      else if (code === "HTTP_429")
        setError("Too many attempts. Try again later.");
      else
        setError(
          "Could not verify your account. Check the ERP connection and try again.",
        );
    } finally {
      setBusy(false);
    }
  }

  if (session) {
    return (
      <Workspace
        api={api}
        account={session.account}
        token={session.accessToken}
        onLogout={() => void submit()}
        onExpired={expireSession}
        busy={busy}
        logoutError={error}
      />
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.brand}>HELLO MOLLY</Text>
          <Text accessibilityRole="header" style={styles.title}>
            ERP sign-in
          </Text>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Email"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            editable={!busy}
            value={email}
            onChangeText={setEmail}
          />
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Password"
            secureTextEntry
            autoComplete="current-password"
            editable={!busy}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={() => void submit()}
          />
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled, busy }}
            disabled={disabled}
            onPress={() => void submit()}
            style={[styles.button, disabled && styles.disabled]}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Sign in</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fbf4f1" },
  content: { flexGrow: 1, justifyContent: "center", padding: 24 },
  card: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eddeda",
    borderRadius: 24,
    padding: 26,
  },
  brand: {
    color: "#913b55",
    letterSpacing: 3,
    fontWeight: "700",
    fontSize: 12,
  },
  title: {
    color: "#251b20",
    fontWeight: "700",
    fontSize: 32,
    marginTop: 12,
    marginBottom: 24,
  },
  label: { color: "#352930", fontWeight: "600", marginBottom: 8 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#d9c9ce",
    borderRadius: 10,
    paddingHorizontal: 12,
    color: "#251b20",
    fontSize: 16,
    marginBottom: 16,
  },
  account: { gap: 4, marginBottom: 12 },
  name: { fontWeight: "600", fontSize: 18, color: "#251b20" },
  email: { color: "#57464e" },
  error: { color: "#a31e42", marginBottom: 12 },
  button: {
    backgroundColor: "#913b55",
    minHeight: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  disabled: { opacity: 0.65 },
  buttonText: { color: "#fff", fontWeight: "700" },
});
