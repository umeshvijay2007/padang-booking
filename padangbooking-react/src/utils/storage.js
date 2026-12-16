export const ACC_KEY = "pb-account";
export const SES_KEY = "pb-owner-session";
export const LS_KEY = "pb-demo-v1";
export const CFG_KEY = "pb-config-v1";
export const SES_USER_KEY = "pb-session-v1";
export const USR_KEY = "pb-users-v1";

export const PHONE_RE = /^[0-9+\-\s]{9,14}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const TRIAL_DAYS = 30;

export const lsGet = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null");
  } catch {
    return null;
  }
};

export const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    // ignore storage quota errors
  }
};

export const sha = (s) => {
  let h = 2166136261;
  for (const c of "cove:" + s) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return "f" + h.toString(16);
};

export const clone = (o) => JSON.parse(JSON.stringify(o));

export const PB_PAY = {
  bank: "Maybank",
  name: "PadangBooking",
  acct: "5640 1234 5678",
  qr: null,
  sample: true,
};

export const PLANS = {
  monthly: {
    name: "Monthly",
    price: 199,
    months: 1,
    blurb: "No lock-in. Stop any month.",
  },
  yearly: {
    name: "Yearly",
    price: 1990,
    months: 12,
    blurb: "2 months free. Works out to RM166 a month.",
  },
};

export const PAY_METHODS = ["DuitNow QR", "Bank transfer"];
export const payLbl = (m) =>
  m === "online" ? "DuitNow QR" : m === "counter" ? "Bank transfer" : m;

export const DAYN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAYL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export const MON = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
export const MONL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const BANKS = [
  "Maybank",
  "CIMB",
  "Public Bank",
  "RHB",
  "Hong Leong Bank",
  "AmBank",
  "Bank Islam",
  "Bank Rakyat",
  "BSN",
  "Affin Bank",
];
export const ROLEL = {
  admin: "Admin",
  staff: "Counter staff",
  owner: "Owner",
  customer: "Customer",
};

export const pad = (n) => String(n).padStart(2, "0");
export const key = (d) =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const rm = (n) => "RM" + Math.round(n).toLocaleString("en-MY");
export const tm = (m) => {
  m = ((m % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60),
    mi = m % 60;
  return (h % 12 || 12) + ":" + pad(mi) + (h < 12 ? "am" : "pm");
};
export const tmx = (m) => tm(m) + (m >= 1440 ? " (next day)" : "");
export const stamp = (d) => (d || new Date()).toISOString();
