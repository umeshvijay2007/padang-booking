const bcrypt = require("bcryptjs");

const pad = (n) => String(n).padStart(2, "0");
const key = (d) =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const dayOff = (n) => {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return key(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n));
};
const addMonths = (dk, m) => {
  const [y, mo, d] = dk.split("-").map(Number);
  const x = new Date(y, mo - 1 + m, d);
  x.setDate(x.getDate() - 1);
  return key(x);
};

function buildDefaultConfig() {
  const S11 = [480, 600, 720, 900, 990, 1080, 1200];
  const MT = [1320, 1440];
  const WS = [1290, 1380];
  const row11 = (late, a) =>
    Object.fromEntries(S11.concat(late).map((s, i) => [s, a[i]]));
  const grid11 = {
    1: row11(MT, [250, 250, 150, 300, 300, 600, 1000, 1000, 900]),
    2: row11(MT, [250, 250, 150, 300, 300, 600, 1000, 1000, 900]),
    3: row11(WS, [250, 250, 150, 300, 300, 600, 1000, 1000, 900]),
    4: row11(WS, [250, 250, 150, 300, 300, 600, 1000, 1000, 900]),
    5: row11(WS, [250, 250, 150, 300, 300, 600, 1050, 1050, 1050]),
    6: row11(WS, [350, 350, 350, 350, 350, 900, 1050, 1050, 1050]),
    0: row11(WS, [350, 350, 350, 350, 350, 900, 1050, 900, 800]),
  };

  const S9 = [480, 600, 720, 900, 990, 1080, 1170, 1260, 1350];
  const row9 = (a) => Object.fromEntries(S9.map((s, i) => [s, a[i]]));
  const wk9 = [200, 200, 300, 200, 230, 250, 280, 350, 250];
  const grid9 = {
    1: row9(wk9),
    2: row9(wk9),
    3: row9(wk9),
    4: row9(wk9),
    5: row9([200, 200, 300, 200, 230, 250, 300, 400, 300]),
    6: row9([250, 250, 300, 230, 250, 300, 300, 400, 300]),
    0: row9([250, 250, 300, 230, 250, 300, 300, 350, 300]),
  };

  const ALLT = ["11-a-side", "9-a-side"];
  return {
    deposit: 150,
    notice: 48,
    window: 14,
    creditMode: "credit",
    fields: [
      {
        id: "F01",
        name: "Padang A (FIFA)",
        type: "11-a-side",
        size: "105m \u00d7 68m",
        active: true,
      },
      {
        id: "F02",
        name: "Padang 9 \u2013 1",
        type: "9-a-side",
        size: "64m \u00d7 49m",
        active: true,
      },
      {
        id: "F03",
        name: "Padang 9 \u2013 2",
        type: "9-a-side",
        size: "64m \u00d7 49m",
        active: true,
      },
    ],
    types: {
      "11-a-side": {
        starts: S11.concat(WS, MT).sort((a, b) => a - b),
        grid: grid11,
        refFrom: 1080,
      },
      "9-a-side": { starts: S9.slice(), grid: grid9, refFrom: null },
    },
    questions: [
      { id: "ball", label: "Ball required?", type: "yesno", fee: 10, on: true },
      {
        id: "ref",
        label: "Referee required?",
        type: "yesno",
        fee: 150,
        on: true,
      },
    ],
    tiers: [
      {
        id: "M1",
        name: "Academy",
        price: 200,
        months: 6,
        pct: 30,
        from: 480,
        to: 1200,
        quota: 0,
        types: ALLT.slice(),
      },
      {
        id: "M2",
        name: "Social Team",
        price: 200,
        months: 6,
        pct: 15,
        from: 480,
        to: 1560,
        quota: 3,
        types: ALLT.slice(),
      },
    ],
    offpeak: [],
    promos: [],
    emails: { confirm: true, remind: true },
    blocks: [
      {
        field: "F02",
        day: dayOff(2),
        start: null,
        reason: "Turf grooming",
      },
    ],
  };
}

async function seedVenueData(conn, venueId, ownerInfo) {
  const cfg = buildDefaultConfig();

  // Seed fields table
  for (const f of cfg.fields) {
    await conn.query(
      "INSERT INTO fields (id, venue_id, name, type, size, active) VALUES (?, ?, ?, ?, ?, ?)",
      [f.id, venueId, f.name, f.type, f.size, f.active ? 1 : 0]
    );
  }

  // Hash demo passwords
  const [hOwner, hAdmin, hStaff, hOtherOwner, hCust] = await Promise.all([
    bcrypt.hash(ownerInfo.rawPassword, 8),
    bcrypt.hash("admin1234", 8),
    bcrypt.hash("staff1234", 8),
    bcrypt.hash("owner1234", 8),
    bcrypt.hash("demo1234", 8),
  ]);

  const BANKS = [
    "Maybank",
    "CIMB",
    "Public Bank",
    "RHB",
    "Hong Leong Bank",
  ];
  const CUST = [
    ["Ahmad Faiz", "Gamuda Cove Strikers"],
    ["Hafiz Rahman", "Shah Alam Rangers"],
    ["Daniel Lim", "Bangi Ballers"],
    ["Suresh Kumar", "Petaling Jaya Vets"],
    ["Azlan Idris", "Kampung Baru United"],
    ["Nurul Huda", "Office league \u2013 Finance"],
    ["Kevin Tan", "Cyberjaya Tech FC"],
    ["Faris Hakim", "Banting Boys"],
    ["Iqbal Zainal", "Dengkil Dynamos"],
    ["Amir Hamzah", "Uni Selangor Alumni"],
    ["Razak Osman", "Klang Valley Kickers"],
    ["Ong Wei Jie", "Sepang Sunday Club"],
    ["Cikgu Rosli", "Akademi Bola Gamuda Cove"],
    ["Zul Ariffin", "Cove Vets FC"],
    ["Farah Nadia", "Kelab Korporat Gamuda"],
    ["Haris Shah", "Liga Hujung Minggu Gamuda Cove"],
  ];

  const seedUsers = [
    {
      id: "UOWN",
      name: ownerInfo.name,
      team: "",
      phone: ownerInfo.phone,
      email: ownerInfo.email,
      role: "admin",
      password_hash: hOwner,
      bank: "",
      acct: "",
      credit: 0,
      membership: null,
    },
    {
      id: "U01",
      name: "Admin",
      team: "",
      phone: "012-700 1188",
      email: "admin@covearena.my",
      role: "admin",
      password_hash: hAdmin,
      bank: "",
      acct: "",
      credit: 0,
      membership: null,
    },
    {
      id: "U02",
      name: "Siti Aminah",
      team: "",
      phone: "013-455 2019",
      email: "staff@covearena.my",
      role: "staff",
      password_hash: hStaff,
      bank: "",
      acct: "",
      credit: 0,
      membership: null,
    },
    {
      id: "U03",
      name: "Encik Kamal",
      team: "",
      phone: "019-880 4410",
      email: "owner@covearena.my",
      role: "owner",
      password_hash: hOtherOwner,
      bank: "",
      acct: "",
      credit: 0,
      membership: null,
    },
  ];

  let seed = 20261118;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const phone = () =>
    "01" +
    Math.floor(rnd() * 9) +
    "-" +
    Math.floor(100 + rnd() * 899) +
    " " +
    Math.floor(1000 + rnd() * 8999);

  CUST.forEach(([nm, team], i) => {
    const id = "U" + pad(i + 4);
    const email =
      i === 0
        ? "ahmad@example.com"
        : nm
            .toLowerCase()
            .replace(/[^a-z ]/g, "")
            .trim()
            .replace(/\s+/g, ".") + "@example.com";
    let membership = null;
    if (team === "Gamuda Cove Strikers") {
      membership = {
        tier: "M2",
        from: dayOff(-50),
        until: addMonths(dayOff(-50), 6),
      };
    } else if (team === "Akademi Bola Gamuda Cove") {
      membership = {
        tier: "M1",
        from: dayOff(-100),
        until: addMonths(dayOff(-100), 6),
      };
    } else if (team === "Shah Alam Rangers") {
      membership = {
        tier: "M2",
        from: dayOff(-176),
        until: addMonths(dayOff(-176), 6),
      };
    }
    seedUsers.push({
      id,
      name: nm,
      team,
      phone: i === 0 ? "012-345 6789" : phone(),
      email,
      role: "customer",
      password_hash: hCust,
      bank: i % 3 === 2 ? "" : BANKS[i % 5],
      acct: i % 3 === 2 ? "" : String(Math.floor(1e11 + rnd() * 8.9e11)),
      credit: 0,
      membership,
    });
  });

  for (const u of seedUsers) {
    await conn.query(
      `INSERT INTO users (id, venue_id, name, team, phone, email, role, password_hash, bank, acct, credit, membership_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        u.id,
        venueId,
        u.name,
        u.team,
        u.phone,
        u.email,
        u.role,
        u.password_hash,
        u.bank,
        u.acct,
        u.credit,
        u.membership ? JSON.stringify(u.membership) : null,
      ]
    );
  }

  // Seed initial activity log
  const nowIso = new Date().toISOString();
  await conn.query(
    "INSERT INTO activity_logs (venue_id, at_iso, user_id, text) VALUES (?, ?, ?, ?)",
    [
      venueId,
      nowIso,
      "UOWN",
      `Created venue ${ownerInfo.venue} and started 30-day free trial`,
    ]
  );

  return cfg;
}

module.exports = { buildDefaultConfig, seedVenueData };
