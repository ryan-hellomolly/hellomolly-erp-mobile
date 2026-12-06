import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { Platform } from "react-native";
import { createAuthClient, type Account, type Credentials } from "./auth";

const baseUrl = process.env.EXPO_PUBLIC_ERP_URL || "http://localhost:3000";
export const api = createAuthClient(baseUrl);
const key = "hm-erp-session";
const native = Platform.OS !== "web";
export const passwordEnabled =
  __DEV__ && process.env.EXPO_PUBLIC_ENABLE_DEV_PASSWORD === "1";
export const googleEnabled =
  native &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
  baseUrl.startsWith("https://");
type Session = Credentials & { account: Account };
type Locale = "en-AU" | "zh-CN";

async function persist(session: Session | null) {
  if (!native) return;
  if (session)
    await SecureStore.setItemAsync(
      key,
      JSON.stringify({ baseUrl, token: session.refreshToken }),
    );
  else await SecureStore.deleteItemAsync(key);
}
async function validate(credentials: Credentials): Promise<Session> {
  return {
    ...credentials,
    account: (await api.getAccount(credentials.accessToken)).user,
  };
}
async function refresh(token: string) {
  const result = await api.refresh(token);
  return validate({
    accessToken: result.accessToken,
    refreshToken: result.refreshToken ?? token,
  });
}
async function googleLogin() {
  if (!googleEnabled) throw new Error("SSO_UNAVAILABLE");
  const callback = new URL("/mobile/auth/return", baseUrl);
  const verifier = Array.from(await Crypto.getRandomBytesAsync(32), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    verifier,
    { encoding: Crypto.CryptoEncoding.BASE64 },
  );
  const challenge = digest
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const { authorizationUrl, state } = await api.startGoogle(challenge);
  if (new URL(authorizationUrl).origin !== "https://accounts.google.com")
    throw new Error("SSO_FAILED");
  const response = await WebBrowser.openAuthSessionAsync(
    authorizationUrl,
    callback.href,
    { preferUniversalLinks: true },
  );
  if (response.type !== "success") return null;
  const returned = new URL(response.url);
  const code = returned.searchParams.get("code");
  if (
    returned.origin !== callback.origin ||
    returned.pathname !== callback.pathname ||
    returned.searchParams.get("state") !== state ||
    !code ||
    returned.searchParams.has("error")
  ) {
    throw new Error("SSO_FAILED");
  }
  return api.exchangeGoogle(code, verifier);
}

type Context = {
  session: Session | null;
  loading: boolean;
  busy: boolean;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  google: () => Promise<void>;
  password: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  renew: () => void;
};
const SessionContext = createContext<Context | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [preference, setPreference] = useState<Locale | null>(null);
  const renewal = useRef<Promise<void> | null>(null);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        if (!native) return;
        const [stored, locale] = await Promise.all([
          SecureStore.getItemAsync(key),
          SecureStore.getItemAsync("hm-erp-locale"),
        ]);
        if (active && (locale === "zh-CN" || locale === "en-AU"))
          setPreference(locale);
        const saved = stored ? JSON.parse(stored) : null;
        if (saved?.baseUrl !== baseUrl || typeof saved.token !== "string")
          return;
        const restored = await refresh(saved.token);
        await persist(restored);
        if (active) setSession(restored);
      } catch (error) {
        if (error instanceof Error && error.message === "HTTP_401")
          await persist(null).catch(() => undefined);
      } finally {
        if (active) setLoading(false);
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, []);

  const renew = useCallback(() => {
    if (!session || renewal.current) return;
    renewal.current = refresh(session.refreshToken)
      .then(async (next) => {
        await persist(next);
        setSession(next);
      })
      .catch(async () => {
        await persist(null).catch(() => undefined);
        setSession(null);
      })
      .finally(() => {
        renewal.current = null;
      });
  }, [session]);

  async function signIn(getCredentials: () => Promise<Credentials | null>) {
    setBusy(true);
    try {
      const credentials = await getCredentials();
      if (!credentials) return;
      try {
        const next = await validate(credentials);
        await persist(next);
        setSession(next);
      } catch (error) {
        await api.logout(credentials.refreshToken).catch(() => undefined);
        throw error;
      }
    } finally {
      setBusy(false);
    }
  }

  const context: Context = {
    session,
    loading,
    busy,
    renew,
    locale:
      preference ?? (session?.account.locale === "zh-CN" ? "zh-CN" : "en-AU"),
    setLocale: (locale) => {
      setPreference(locale);
      if (native)
        void SecureStore.setItemAsync("hm-erp-locale", locale).catch(
          () => undefined,
        );
    },
    google: () => signIn(googleLogin),
    password: (email, password) =>
      signIn(() => {
        if (!passwordEnabled) throw new Error("SSO_REQUIRED");
        return api.login(email, password);
      }),
    logout: async () => {
      if (!session) return;
      setBusy(true);
      try {
        await renewal.current;
        await api.logout(session.refreshToken);
        await persist(null);
        setSession(null);
      } finally {
        setBusy(false);
      }
    },
  };
  return (
    <SessionContext.Provider value={context}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const result = useContext(SessionContext);
  if (!result) throw new Error("Missing session provider");
  return result;
}
