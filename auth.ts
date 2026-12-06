export type Account = {
  displayName: string;
  email: string;
  locale: string;
  roleLabels?: { code: string; nameEn: string; nameZh: string }[];
};
type Order = {
  id: string;
  code: string;
  status: string;
  style: { code: string };
  factory: { name: string } | null;
};
type Location = { name: string; nameEn?: string | null } | null;
type Leg = {
  id: string;
  code: string;
  fromLabel: string | null;
  toLabel: string | null;
  fromWarehouse: Location;
  toWarehouse: Location;
  fromFactory: Location;
  toFactory: Location;
  status: string;
};
export type SampleResult =
  | { kind: "STYLE"; style: { code: string }; orders: Order[] }
  | {
      kind: "SAMPLE_ORDER";
      order: Order;
      lastLeg: Leg | null;
      inTransit: Leg[];
      milestones: {
        sampleComplete: { done: boolean } | null;
        transfer: { done: boolean } | null;
      };
    };
export type Task = {
  id: string;
  documentCode: string;
  styleCode: string | null;
  nodeName: string;
  nodeNameEn: string;
  planDate: string;
  bucket: "OVERDUE" | "TODAY" | "UPCOMING";
};
export type Credentials = { accessToken: string; refreshToken: string };

export function createAuthClient(baseUrl: string) {
  async function request<T>(
    path: string,
    body?: object,
    accessToken?: string,
  ): Promise<T> {
    const response = await fetch(new URL(path, baseUrl), {
      method: body ? "POST" : "GET",
      credentials: "omit",
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      throw new Error(
        payload?.error === "SSO_REQUIRED"
          ? "SSO_REQUIRED"
          : `HTTP_${response.status}`,
      );
    }
    return response.json();
  }

  return {
    startGoogle: (challenge: string) =>
      request<{ authorizationUrl: string; state: string }>(
        "/api/mobile/auth/google/start",
        { challenge },
      ),
    exchangeGoogle: (code: string, verifier: string) =>
      request<Credentials>("/api/mobile/auth/google/exchange", {
        code,
        verifier,
      }),
    refresh: (refreshToken: string) =>
      request<{ accessToken: string; refreshToken: string | null }>(
        "/api/mobile/auth/refresh",
        { refreshToken },
      ),
    scanSample: (code: string, accessToken: string) =>
      request<SampleResult>(
        `/api/sampling/scan?code=${encodeURIComponent(code)}`,
        undefined,
        accessToken,
      ),
    getTasks: (accessToken: string) =>
      request<{ tasks: Task[] }>("/api/mobile/tasks", undefined, accessToken),
    getAccount: (accessToken: string) =>
      request<{ user: Account }>("/api/auth/me", undefined, accessToken),
    logout: (refreshToken: string) =>
      request<{ revoked: boolean }>("/api/mobile/auth/logout", {
        refreshToken,
      }),
    login: (email: string, password: string) =>
      request<Credentials>("/api/mobile/auth/login", { email, password }),
  };
}
