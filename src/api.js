import {
  clearStoredToken,
  getStoredRefreshToken,
  getStoredToken,
  setStoredSession,
} from "./auth";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";

async function readErrorMessage(response) {
  const responseText = await response.text();
  if (!responseText) {
    return "Request failed";
  }

  try {
    const data = JSON.parse(responseText);
    if (typeof data.detail === "string" && data.detail) {
      return data.detail;
    }
  } catch {
    return responseText;
  }

  return "Request failed";
}

export async function login(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

async function refreshAccessToken() {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) {
    clearStoredToken();
    throw new Error("Session expired");
  }

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!response.ok) {
    clearStoredToken();
    throw new Error("Session expired");
  }

  const data = await response.json();
  setStoredSession(data.access_token, data.refresh_token);
  return data.access_token;
}

async function fetchWithAuthentication(url, token, init = {}) {
  const headers = new Headers(init.headers ?? {});
  const accessToken = getStoredToken() || token;

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(url, {
    ...init,
    headers,
  });

  if (response.status !== 401) {
    return response;
  }

  const nextAccessToken = await refreshAccessToken();
  const retryHeaders = new Headers(init.headers ?? {});
  retryHeaders.set("Authorization", `Bearer ${nextAccessToken}`);

  return fetch(url, {
    ...init,
    headers: retryHeaders,
  });
}

export async function loadItems(token) {
  const response = await fetchWithAuthentication(`${API_BASE_URL}/items`, token);

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Unexpected items payload");
  }

  return data;
}

export async function loadCameras(token) {
  const response = await fetchWithAuthentication(`${API_BASE_URL}/cameras`, token);

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

export async function clearCamera(token, cameraName) {
  const response = await fetchWithAuthentication(
    `${API_BASE_URL}/cameras/${encodeURIComponent(cameraName)}`,
    token,
    {
      method: "DELETE",
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

export async function loadCameraDays(token, cameraName) {
  const response = await fetchWithAuthentication(
    `${API_BASE_URL}/cameras/${encodeURIComponent(cameraName)}/days`,
    token,
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

export async function deleteCameraDay(token, cameraName, day) {
  const response = await fetchWithAuthentication(
    `${API_BASE_URL}/cameras/${encodeURIComponent(cameraName)}/days/${encodeURIComponent(day)}`,
    token,
    {
      method: "DELETE",
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

export async function deleteCameraDays(token, cameraName, days) {
  const response = await fetchWithAuthentication(
    `${API_BASE_URL}/cameras/${encodeURIComponent(cameraName)}/days`,
    token,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ days }),
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

export async function loadCameraMedia(
  token,
  cameraName,
  day,
  { limit = 4, mediaType, offset = 0 } = {},
) {
  const url = new URL(
    `${API_BASE_URL}/cameras/${encodeURIComponent(cameraName)}/days/${encodeURIComponent(day)}/media`,
  );
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("offset", String(offset));
  if (mediaType) {
    url.searchParams.set("media_type", mediaType);
  }

  const response = await fetchWithAuthentication(url, token);

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

export async function deleteCameraMediaFile(token, cameraName, day, filename) {
  const response = await fetchWithAuthentication(
    `${API_BASE_URL}/cameras/${encodeURIComponent(cameraName)}/days/${encodeURIComponent(day)}/files/${encodeURIComponent(filename)}`,
    token,
    {
      method: "DELETE",
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

export async function deleteCameraMediaFiles(token, cameraName, day, filenames) {
  const response = await fetchWithAuthentication(
    `${API_BASE_URL}/cameras/${encodeURIComponent(cameraName)}/days/${encodeURIComponent(day)}/files`,
    token,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ filenames }),
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json();
}

export function buildProtectedMediaUrl(mediaUrl, token) {
  const url = new URL(mediaUrl);
  url.searchParams.set("access_token", getStoredToken() || token);
  return url.toString();
}
