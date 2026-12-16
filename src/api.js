function errorText(data, status) {
  const candidate = data.error ?? data.message;

  if (typeof candidate === "string" && candidate.trim()) {
    return candidate;
  }

  if (
    candidate &&
    typeof candidate === "object" &&
    typeof candidate.message === "string"
  ) {
    return candidate.message;
  }

  return `Request failed (${status})`;
}

export async function apiRequest(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers ?? {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(errorText(data, response.status));
  }

  return data;
}