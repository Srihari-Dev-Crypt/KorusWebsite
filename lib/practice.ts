export const crews = [
  "Individual Music",
  "Karwaan",
  "Klavier",
  "Infinity Melody",
  "Demons of Underground (DoU)",
  "The Ensemble Crew (TEC)",
  "Navarasa",
  "K-Kube",
  "Individual Dance",
];
export const rooms = [
  "Western Music Room · 2R02",
  "Indian Music Room · 1R05",
  "Dance Floor",
];
export const eligible = (crew: number, room: number) => crew < 4 === room < 2;
export const dateOf = (m: number) =>
  new Date(m * 60000).toISOString().slice(0, 10);
export const midnight = (day: string) => Date.parse(day + "T00:00Z") / 60000;
export function time(m: number) {
  return new Date(m * 60000).toISOString().slice(11, 16);
}
export function label(m: number) {
  return (
    (Math.floor(m / 60) % 12 || 12) +
    time(m).slice(2) +
    (m % 1440 < 720 ? " am" : " pm")
  );
}
export const ist = () => Math.floor(Date.now() / 60000) + 330;
export type Booking = {
  id: string;
  crew: number;
  room: number;
  start: number;
  end: number;
  status: string;
  in?: number;
  out?: number;
  estimated?: boolean;
  purpose?: string;
  shared?: boolean;
  series?: string;
};
export type Lead = {
  passwordReady?: boolean;
  temporaryUntil?: number;
  id: string;
  email: string;
  roll: string;
  crew: number;
  match: boolean;
  status: string;
};
export type Actor = { id: string; email: string; admin: boolean; allCrews?: boolean; reviewer?: boolean };
export type Block = {
  id: string;
  room: number;
  start: number;
  end: number;
  reason: string;
};
export type State = {
  settings: { days: number; manual: boolean; repeat: boolean; grace: number };
  leads: Lead[];
  slots: Booking[];
  blocks: Block[];
  notes: {
    id: string;
    user: string;
    message: string;
    at: number;
    read: boolean;
    email?: string;
    sent?: boolean;
    reminder?: string;
  }[];
  log: { user: string; action: string; at: number }[];
};
export function empty(): State {
  return {
    settings: { days: 7, manual: true, repeat: false, grace: 15 },
    slots: [],
    leads: [],
    blocks: [],
    notes: [],
    log: [],
  };
}
export const active = (b: Booking) =>
  ["Pending", "Confirmed", "In practice"].includes(b.status);
const uid = () => crypto.randomUUID();
export class Invalid extends Error {}
function check(ok: unknown, message = "Invalid request"): asserts ok {
  if (!ok) throw new Invalid(message);
}
function num(x: unknown, max: number) {
  check(typeof x === "string" && /^\d+$/.test(x) && +x <= max);
  return +x;
}
export function listedLead(l: Lead|undefined){
  return !!l && l.status==='Approved' && /^\d+$/.test(l.roll) && l.email.toLowerCase()===l.roll+'@kiit.ac.in'
}
export const institutional = (email: string) =>
  /^[^@\s]+@kiit\.ac\.in$/i.test(email);
export function matches(crew: number, name: string) {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const aliases = [
    ["individual"],
    [],
    [],
    ["infinity"],
    ["demons of underground", "dou"],
    ["the ensemble crew", "tec"],
    [],
    [],
    ["individual"],
  ];
  return [crews[crew], ...aliases[crew]].some((v) => clean(v) === clean(name));
}
function note(
  s: State,
  now: number,
  user: string,
  message: string,
  email?: string,
  reminder?: string,
) {
  s.notes.push({
    id: uid(),
    user,
    message,
    email,
    at: now,
    read: false,
    reminder,
  });
}
function notify(
  s: State,
  b: Booking,
  now: number,
  event: string,
  reminder?: string,
) {
  const message =
    event +
    " · " +
    crews[b.crew] +
    " · " +
    rooms[b.room] +
    " · " +
    dateOf(b.start) +
    " " +
    label(b.start) +
    " – " +
    label(b.end) +
    " IST";
  for (const l of s.leads)
    if (l.status === "Approved" && l.crew === b.crew) {
      if (
        reminder &&
        s.notes.some((n) => n.user === l.id && n.reminder === reminder)
      )
        continue;
      note(s, now, l.id, message, l.email, reminder);
    }
  if (b.status === "Pending") note(s, now, "admins", message);
}
export function tick(s: State, now: number) {
  for (const b of s.slots) {
    if (!active(b)) continue;
    if (b.status === "Pending" && now >= b.start) b.status = "Expired";
    else if (b.status === "In practice" && now >= b.end) {
      b.out = b.end;
      b.estimated = true;
      b.status = "Completed";
    } else if (
      b.status === "Confirmed" &&
      now >= Math.min(b.end, b.start + s.settings.grace)
    )
      b.status = "No show";
    else {
      if (b.status === "Confirmed")
        for (const mins of [1440, 60])
          if (
            b.start - now <= mins &&
            b.start - now > mins - 5 &&
            b.start > now
          )
            notify(
              s,
              b,
              now,
              mins === 60 ? "Practice in one hour" : "Practice tomorrow",
              b.id + "/" + b.start + "/" + mins,
            );
      continue;
    }
    notify(s, b, now, b.estimated ? "Automatic checkout" : b.status);
  }
}
export function apply(
  s: State,
  a: Actor,
  p: Record<string, string>,
  now: number,
  match = false,
) {
  const me = s.leads.find((l) => l.id === a.id),
    admin = a.admin;
  const action = p.action;
  if (a.reviewer) check(action === "approve" || action === "reject", "Booking decisions only");
  if (action === "apply") {
    check(
      institutional(a.email) && !admin && (!me || me.status === "Rejected"),
      "A verified KIIT account is required",
    );
    check(
      typeof p.roll === "string" && /^[a-z0-9-]{3,32}$/i.test(p.roll),
      "Enter your roll number",
    );
    const crew = num(p.crew, 8);
    s.leads = s.leads.filter((l) => l.id !== a.id);
    s.leads.push({
      id: a.id,
      email: a.email,
      roll: p.roll,
      crew,
      match,
      status: "Pending",
    });
    note(s, now, "admins", "New lead application · " + crews[crew]);
    return;
  }
  check(admin || a.reviewer || me?.status === "Approved", "Approval required");
  if (action === "read") {
    for (const n of s.notes)
      if (n.user === a.id || (admin && n.user === "admins")) n.read = true;
    return;
  }
  const audit = (event: string) =>
    s.log.push({ at: now, user: a.email, action: event });
  if (action === "lead") {
    const l = s.leads.find((l) => l.id === p.id);
    check(
      admin && l && ["Approved", "Rejected", "Suspended"].includes(p.status),
    );
    if (p.status === "Approved") {
      check(
        match,
        "Correct the roster or reject for resubmission before approving",
      );
      check(
        !s.leads.some(
          (x) =>
            x !== l &&
            x.crew === l.crew &&
            x.roll === l.roll &&
            x.status === "Approved",
        ),
        "Already assigned",
      );
      l.match = true;
    }
    l.status = p.status;
    note(s, now, l.id, "Practice access · " + l.status, l.email);
    audit(l.email + " " + l.status);
    return;
  }
  if (action === "settings") {
    check(admin);
    const grace = num(p.grace, 540);
    check(grace > 0, "Grace must be at least one minute");
    s.settings = {
      days: num(p.days, 365),
      grace,
      manual: p.manual === "on",
      repeat: p.repeat === "on",
    };
    audit("Updated booking rules");
    return;
  }
  if (action === "unblock") {
    check(admin && s.blocks.some((b) => b.id === p.id));
    s.blocks = s.blocks.filter((b) => b.id !== p.id);
    audit("Removed closure " + p.id);
    return;
  }
  const b = s.slots.find((x) => x.id === p.id);
  if (["book", "move", "block"].includes(action)) {
    const block = action === "block";
    check(action === "book" || admin);
    if (action === "move")
      check(b && ["Confirmed", "Pending"].includes(b.status));
    const crew = block
      ? -1
      : action === "move"
        ? b!.crew
        : admin || a.allCrews
          ? num(p.crew, 8)
          : me!.crew;
    const purpose = action === "move" ? b!.purpose : p.purpose?.trim()
    if (action === "book" && !admin)
      check(purpose && purpose.length <= 500, "Enter a booking reason (up to 500 characters).")
    const selected = block
      ? rooms.map((_, i) => i).filter((i) => p["r" + i] === "on")
      : [num(p.room, 2)];
    check(selected.length, "Choose a room");
    const clock = (v: string) => {
      check(/^([01]\d|2[0-3]):[0-5]\d$/.test(v));
      return +v.slice(0, 2) * 60 + +v.slice(3);
    };
    const from = clock(p.from),
      to = clock(p.to);
    check(
      from >= 600 && to <= 1140 && from < to,
      "Choose a valid interval between 10 am and 7 pm",
    );
    const day = (v: string) => {
      check(
        /^\d{4}-\d\d-\d\d$/.test(v) &&
          Number.isFinite(midnight(v)) &&
          dateOf(midnight(v)) === v,
      );
      return midnight(v);
    };
    const first = day(p.day),
      last = p.until ? day(p.until) : first;
    check(
      first >= midnight(dateOf(now)) &&
        last >= first &&
        last - first <= 365 * 1440,
      "Check the date range",
    );
    check(
      block || last <= midnight(dateOf(now)) + 1440 * s.settings.days,
      "Outside booking window",
    );
    check(
      block || last === first || (action === "book" && s.settings.repeat),
      "Recurring bookings disabled",
    );
    const series = last > first ? uid() : undefined;
    const additions: Booking[] = [],
      closures: Block[] = [],
      cancel = new Set<Booking>();
    for (
      let d = first;
      d <= last;
      d += 1440 * (block || p.interval === "daily" ? 1 : 7)
    )
      for (const room of selected) {
        const start = d + from,
          end = d + to;
        check(
          block || (eligible(crew, room) && start >= now),
          "Check room eligibility and start time",
        );
        const overlap = (x: Block | Booking) =>
          x.room === room && x.start < end && start < x.end;
        const conflict = "Unavailable on " + dateOf(d) + " · " + rooms[room];
        const shared = !block && room === 2 && (action === "move" ? !!b!.shared : p.shared === "on")
        check(!s.blocks.some(overlap), conflict);
        for (const x of s.slots.filter(
          (x) => active(x) && overlap(x) && !(action === "move" && x === b),
        )) {
          if (shared && x.shared && x.crew !== crew) continue
          check(block, conflict);
          const choice = p["resolve" + x.id];
          check(
            choice === "keep" || choice === "cancel",
            "Resolve conflicts for " + dateOf(d) + " first",
          );
          if (choice === "cancel") {
            check(!x.in, "Keep an active practice until checkout");
            cancel.add(x);
          }
        }
        if (block)
          closures.push({
            id: uid(),
            room,
            start,
            end,
            reason: String(p.reason || "").slice(0, 160),
          });
        else
          additions.push({
            id: action === "move" ? b!.id : uid(),
            start,
            end,
            room,
            crew,
            series,
            purpose: purpose?.slice(0,500),
            shared,
            status:
              action === "move"
                ? b!.status
                : admin || !s.settings.manual
                  ? "Confirmed"
                  : "Pending",
          });
      }
    for (const x of cancel) {
      x.status = x.status === "Pending" ? "Rejected" : "Cancelled";
      notify(s, x, now, x.status);
    }
    s.blocks.push(...closures);
    if (action === "move") s.slots = s.slots.filter((x) => x !== b);
    s.slots.push(...additions);
    for (const x of additions)
      notify(
        s,
        x,
        now,
        action === "move" ? "Rescheduled · " + x.status : x.status,
      );
    audit(
      action +
        " " +
        p.day +
        " " +
        p.from +
        "–" +
        p.to +
        " " +
        selected.map((i) => rooms[i]).join(", ") +
        " " +
        (crews[crew] || ""),
    );
    return;
  }
  check(b && active(b) && (admin || a.reviewer || a.allCrews || b.crew === me?.crew));
  if (action === "cancel" && !b.in) b.status = "Cancelled";
  else if (
    (admin || a.reviewer) &&
    b.status === "Pending" &&
    ["approve", "reject"].includes(action)
  )
    b.status = action === "approve" ? "Confirmed" : "Rejected";
  else if (
    action === "in" &&
    b.status === "Confirmed" &&
    now >= b.start &&
    now < b.end
  ) {
    b.in = now;
    b.status = "In practice";
  } else if (action === "out" && b.in) {
    b.out = now;
    b.status = "Completed";
  } else throw new Invalid("This action is no longer available");
  notify(s, b, now, b.status);
  audit(
    b.status +
      " " +
      crews[b.crew] +
      " " +
      dateOf(b.start) +
      " " +
      time(b.start),
  );
}
export function view(s: State, a: Actor, now: number) {
  const me = s.leads.find((l) => l.id === a.id),
    admin = a.admin;
  const access = admin || me?.status === "Approved";
  return {
    now,
    admin,
    reviewer: !!a.reviewer,
    allCrews: access && !!a.allCrews,
    me,
    email: a.email,
    settings: access ? s.settings : null,
    slots: a.reviewer ? s.slots.filter(b => b.status === "Pending") : !access
      ? []
      : admin
        ? s.slots
        : s.slots.flatMap<Booking>((b) =>
            a.allCrews || b.crew === me!.crew
              ? [b]
              : eligible(me!.crew, b.room) && active(b)
                ? [
                    {
                      id: b.id,
                      start: b.start,
                      end: b.end,
                      room: b.room,
                      status: b.status,
                      crew: b.crew,
                      shared: b.shared,
                    },
                  ]
                : [],
          ),
    blocks: !access
      ? []
      : admin
        ? s.blocks
        : s.blocks
            .filter((b) => a.allCrews || eligible(me!.crew, b.room))
            .map((b) => ({ ...b, reason: "" })),
    leads: admin ? s.leads : [],
    log: admin ? s.log.slice(-100) : [],
    notes: s.notes
      .filter((n) => n.user === a.id || (admin && n.user === "admins"))
      .slice(-100)
      .map(({ id, message, at, read }) => ({ id, message, at, read })),
  };
}
export type Snapshot = ReturnType<typeof view>;
