const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const JWT_KEY = "pb-jwt";

export function getToken() {
  try {
    return sessionStorage.getItem(JWT_KEY) || "";
  } catch {
    return "";
  }
}

export function setToken(token) {
  try {
    if (token) sessionStorage.setItem(JWT_KEY, token);
    else sessionStorage.removeItem(JWT_KEY);
  } catch {
    // ignore
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const apiTrialSignup = (payload) =>
  apiRequest("/auth/trial-signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const apiLogin = (payload) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const apiRegister = (payload) =>
  apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const apiFetchState = () => apiRequest("/state");

export const apiSyncState = (payload) =>
  apiRequest("/state/sync", {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const apiSaveConfig = (config) =>
  apiRequest("/state/config", {
    method: "PUT",
    body: JSON.stringify({ config }),
  });

export const apiAvailability = (day) =>
  apiRequest("/bookings/availability?day=" + encodeURIComponent(day));

export const apiGetBookings = () =>
  apiRequest("/bookings");

export const apiCreateBooking = (payload) =>
  apiRequest("/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const apiSubmitPayment = (id, payload) =>
  apiRequest("/bookings/" + encodeURIComponent(id) + "/submit-payment", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const apiConfirmPayment = (id, payload) =>
  apiRequest("/bookings/" + encodeURIComponent(id) + "/confirm-payment", {
    method: "POST",
    body: JSON.stringify(payload),
  });


export const apiCancelBooking = (id) =>
    apiRequest("/bookings/" + encodeURIComponent(id) + "/cancel", {
        method: "POST"
    });

export const apiCollectBalance = (id,payload) =>
    apiRequest("/bookings/" + encodeURIComponent(id) + "/collect-balance", {
        method: "POST",
        body: JSON.stringify(payload)
    });


export const apiCompleteBooking = (id) =>
    apiRequest("/bookings/" + encodeURIComponent(id), {
        method: "PATCH",
        body: JSON.stringify({
            status: "completed"
        })
    });


export const apiCancelPaidBooking = (id) =>
    apiRequest("/bookings/" + encodeURIComponent(id) + "/cancel-paid", {
        method: "POST"
    });


export const apiSettleRefund = (id,payload) =>
    apiRequest("/bookings/" + encodeURIComponent(id) + "/settle-refund", {
        method: "POST",
        body: JSON.stringify(payload)
    });


export const apiGetProfile = () =>
    apiRequest("/auth/me");

export const apiUpdateProfile = (payload) =>
    apiRequest("/auth/me", {
        method: "PATCH",
        body: JSON.stringify(payload)
    });
