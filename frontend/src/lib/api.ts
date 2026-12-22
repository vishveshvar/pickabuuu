export function getApiBaseUrl(): string {
  const envUrl = import.meta.env.VITE_API_URL;
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    const isLocal = host === "localhost" || host === "127.0.0.1";
    if (isLocal && (!envUrl || /^https?:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.\d+\.\d+\.\d+):4000/i.test(envUrl))) {
      return "http://localhost:4000/api";
    }
    // If accessed via LAN IP (e.g. 192.168.0.116 or other device on same network)
    if (/^(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(host)) {
      return `http://${host}:4000/api`;
    }
  }
  return envUrl || "http://localhost:4000/api";
}

export const BASE_URL = getApiBaseUrl();

function getToken(): string | null {
  return localStorage.getItem("pickabuuu_token");
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  isFormData = false,
  customHeaders?: Record<string, string>
): Promise<T> {
  const headers: Record<string, string> = { ...authHeaders(), ...(customHeaders || {}) };
  if (!isFormData && !headers["Content-Type"]) headers["Content-Type"] = "application/json";

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    cache: "no-store",
    body: isFormData ? (body as FormData) : body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    if (res.status === 503) {
      window.dispatchEvent(new Event("maintenance-mode"));
    }
    if (res.status === 401) {
      const err = await res.json().catch(() => null);
      const errMsg = err?.error || "Session expired. Please log in again.";
      
      // Clean up invalid/expired token from localStorage
      localStorage.removeItem("pickabuuu_token");
      
      // Only force redirect if the user is on a protected route or calling a private action (not on public browsing / auth-check)
      const isPublicPath = path.includes("/auth/login") || path.startsWith("/auth/me") || path.startsWith("/wishlists/public") || path.startsWith("/occasions");
      const currentUrl = typeof window !== "undefined" ? window.location.pathname : "";
      const isPublicRoute = currentUrl === "/" || currentUrl.startsWith("/w/") || currentUrl.startsWith("/discover") || currentUrl.startsWith("/about") || currentUrl.startsWith("/blog") || currentUrl.startsWith("/reviews") || currentUrl.startsWith("/terms") || currentUrl.startsWith("/privacy") || currentUrl.startsWith("/how-it-works");

      if (!isPublicPath && !isPublicRoute) {
        const host = typeof window !== "undefined" ? window.location.hostname : "";
        const currentPath = typeof window !== "undefined" ? encodeURIComponent(window.location.pathname + window.location.search) : "";
        
        if (host.split(".")[0] === "admin" || currentUrl.startsWith("/admin")) {
          window.location.href = `/admin/login${currentPath && currentPath !== "%2Fadmin%2Flogin" ? `?redirect=${currentPath}` : ""}`;
        } else {
          window.location.href = `/login${currentPath && currentPath !== "%2Flogin" ? `?redirect=${currentPath}` : ""}`;
        }
      }
      throw new Error(errMsg);
    }
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  const json = await res.json();
  return json.data as T;
}

export const api = {
  get: <T>(path: string, headers?: Record<string, string>) => request<T>("GET", path, undefined, false, headers),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) => request<T>("POST", path, body, false, headers),
  put: <T>(path: string, body?: unknown, headers?: Record<string, string>) => request<T>("PUT", path, body, false, headers),
  patch: <T>(path: string, body?: unknown, headers?: Record<string, string>) => request<T>("PATCH", path, body, false, headers),
  delete: <T>(path: string, headers?: Record<string, string>) => request<T>("DELETE", path, undefined, false, headers),
  upload: async (path: string, file: File, fieldName = "file"): Promise<{ url: string }> => {
    const fd = new FormData();
    fd.append(fieldName, file);
    return request("POST", path, fd, true);
  },
  download: async (path: string, filename: string) => {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "GET",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error(`Download failed: ${res.status}`);
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};

export { getToken };
