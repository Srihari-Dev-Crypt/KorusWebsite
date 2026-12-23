"use client";
function Challenge(){
  const box=useRef<HTMLDivElement>(null)
  const key=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  useEffect(()=>{
    if(!key||!box.current)return
    const root=box.current
    const script=document.createElement('script')
    script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    const api=window as unknown as {turnstile?:{render:(el:HTMLElement,options:object)=>string,remove:(id:string)=>void}}
    let id:string|undefined
    function render(){id=api.turnstile?.render(root,{sitekey:key,action:'practice',size:'flexible'})}
    if(api.turnstile)render()
    else {script.onload=render;document.head.appendChild(script)}
    return ()=>{script.onload=null;script.remove();if(id)api.turnstile?.remove(id)}
  },[key])
  return key?<div ref={box}/>:null
}
import { useEffect, useState, useRef, type FormEvent } from "react";
import {
  Bell,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  AudioLines,
  Footprints,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  type Snapshot,
  type Booking,
  rooms,
  crews,
  eligible,
  active,
  dateOf,
  midnight,
  label,
  time,
} from "@/lib/practice";
import "./practice.css";

const pretty = (m: number) =>
  new Date(m * 60000).toLocaleDateString("en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const crewSelect = (
  <label>
    Crew
    <select name="crew">
      {crews.map((c, i) => (
        <option key={c} value={i}>
          {c}
        </option>
      ))}
    </select>
  </label>
);
type Fields = Record<string, string>;
export default function Practice() {
  const [data, set] = useState<Snapshot | null>(),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [changeRequired, requireChange] = useState(false);
  const [tab, go] = useState("Schedule"),
    [date, pick] = useState(""),
    [filter, choose] = useState(-1),
    [edit, open] = useState<Booking>(),
    [room, select] = useState(0),
    [crew, assign] = useState(0);
  const seq = useRef(0);
  async function load(p?: Fields) {
    const id = ++seq.current;
    try {
      if (process.env.NODE_ENV==='development' && location.hostname==='127.0.0.1'){
        location.replace('http://localhost:'+location.port+location.pathname);return
      }
      const r = await fetch('/api/practice',
        p
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(p),
            }
          : { cache: "no-store" },
      );
      const result = await r.json().catch(() => ({error:"Request failed. Please refresh and try again."}));
      if (r.ok && result?.error) throw new Error(result.error);
      if (id !== seq.current) return;
      if (!r.ok) {
        if (r.status===429||r.status===503||r.status===400)throw new Error(result?.error||'Please retry')
        if (r.status === 403 || p?.action==='login') return location.replace('/');
        throw new Error(result.error || "Try again");
      }
      if(result?.reload)return location.replace('/practice')
      const loginPage=location.pathname.endsWith('/login')
      if(!result&&(!loginPage||p?.action==='logout'))return location.replace('/')
      if(result?.settings&&loginPage)return location.replace('/practice')
      if(result?.changeRequired&&!loginPage)return location.replace('/practice/login')
      requireChange(!!result?.changeRequired);
      set(result?.changeRequired?null:result);
      if(p&&['login','change','logout'].includes(p.action)){nav('Schedule');return}
      if (p) {
        say(
          p.action === "book"
            ? result?.mailWarning || "Reservation saved. Check its status in My bookings."
            : "Changes saved.",
        );
        if (["move", "book"].includes(p.action)) {
          open(undefined);
          go("My bookings");
        }
      }
    } catch (e) {
      say(e instanceof Error ? e.message : "Unable to connect");
    }
  }
  useEffect(() => {
    if (busy) return;
    load();
    const refresh = () => {
      if (!document.hidden && !busy) load();
    };
    const timer = setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [busy]);
  async function send(p: Fields) {
    if (busy) return;
    wait(true);
    say("");
    await load(p);
    wait(false);
  }
  function form(action: string, id = "") {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      send({
        ...(Object.fromEntries(new FormData(e.currentTarget)) as Fields),
        action,
        id,
      });
    };
  }
  function nav(t: string) {
    go(t);
    say("");
    open(undefined);
  }
  const d = data,
    admin = d?.admin,
    allCrews = admin || d?.allCrews,
    me = d?.me,
    settings = d?.settings;
  const today = d ? midnight(dateOf(d.now)) : 0,
    day = date ? midnight(date) : today;
  const visible = rooms
    .map((_, i) => i)
    .filter((i) => allCrews || (me && eligible(me.crew, i)));
  const slots = d?.slots || [];
  function book(i: number, b?: Booking) {
    nav("Reserve");
    open(b);
    select(i);
    assign(b?.crew ?? (allCrews ? undefined : me?.crew) ?? (i === 2 ? 4 : 0));
  }
  function row(b: Booking) {
    const own = d?.reviewer || allCrews || me?.crew === b.crew;
    const button = (action: string, title: string) => (
      <button
        onClick={() => {
          if (
            !["cancel", "reject", "out"].includes(action) ||
            confirm(title + " · " + crews[b.crew] + "?")
          )
            send({ action, id: b.id });
        }}
      >
        {title}
      </button>
    );
    return (
      <div className="ph-row" key={b.id}>
        <div>
          <strong>{crews[b.crew]}</strong>
          <small>
            {rooms[b.room]} · {pretty(b.start)} · {label(b.start)} –{" "}
            {label(b.end)}
          </small>
          {b.shared && <small>Shared dance floor</small>}
          {b.purpose && <p style={{overflowWrap:'anywhere'}}>{b.purpose}</p>}
          {b.in && (
            <small>
              Checked in {label(b.in)} {b.out ? " → " + label(b.out) : ""}{" "}
              {b.estimated ? " · Automatic checkout" : ""}
            </small>
          )}
        </div>
        <span className={"ph-state " + b.status}>{b.status}</span>
        {own && active(b) && (
          <div className="ph-tools">
            {(admin || d?.reviewer) && b.status === "Pending" && (
              <>
                {button("approve", "Approve")}
                {button("reject", "Reject")}
              </>
            )}
            {admin && !b.in && (
              <button onClick={() => book(b.room, b)}>Move</button>
            )}
            {!d?.reviewer && b.status === "Confirmed" &&
              d!.now >= b.start &&
              button("in", "Check in")}
            {!d?.reviewer && (b.in ? button("out", "Check out") : button("cancel", "Cancel"))}
          </div>
        )}
      </div>
    );
  }
  const list = (items: Booking[]) =>
    items.length ? (
      items
        .slice()
        .sort((a, b) => a.start - b.start)
        .map(row)
    ) : (
      <p>No reservations here.</p>
    );
  const mine = slots.filter((b) => allCrews || b.crew === me?.crew);
  const unread = d?.notes.filter((n) => !n.read).length;
  return (
    <div className="ph">
      <header>
        <div>
          <small>KSAC &nbsp; / &nbsp; 10 AM — 7 PM IST</small>
          <h1>Practice Hub</h1>
        </div>
        {(d || changeRequired) && <button disabled={busy} onClick={async()=>{
          if (process.env.NODE_ENV==='production'||d?.admin)await createClient().auth.signOut({scope:'local'})
          if(process.env.NODE_ENV==='development')await send({action:'logout'})
          else location.replace('/')
        }}>Sign out</button>}
        {settings && (
          <div className="ph-tools">
            <button
              aria-label="Notifications"
              onClick={() => {
                nav("Inbox");
                send({ action: "read" });
              }}
            >
              <Bell size={17} />
              {unread || 0}
            </button>
            <button className="ph-primary" onClick={() => book(visible[0])}>
              <Plus size={18} /> Book a slot
            </button>
          </div>
        )}
      </header>
      {msg && <p role="status">{msg}</p>}
      {d === undefined && !msg && <p>Loading schedule…</p>}
      {d===null&&<section className="ph-access">
        <small>01 / Crew leads & presidency</small>
        <h2>{changeRequired?'Choose a new password':'Practice sign in'}</h2>
        <p>{changeRequired?'Replace your temporary password before opening the schedule. Use a unique passphrase of 15–128 characters.':'Use your approved email address and password.'}</p>
        <form key={String(changeRequired)} onSubmit={async e=>{
          e.preventDefault()
          const f=new FormData(e.currentTarget),email=String(f.get('email')||'').trim().toLowerCase(),password=String(f.get('password'))
          if(changeRequired){
            if(password!==f.get('confirm'))return say('Passwords do not match.')
            return send({action:'change',password})
          }
          return send({action:'login',email,password,token:String(f.get('cf-turnstile-response')||'')})
        }}>
        {!changeRequired&&<label>Email address<input type="email" required autoComplete="username" name="email" placeholder="you@kiit.ac.in"/></label>}
        <label>{changeRequired?'New password':'Password'}<input name="password" type="password" required autoComplete={changeRequired?'new-password':'current-password'} minLength={changeRequired?15:1} maxLength={128}/></label>
        {!changeRequired&&<Challenge/>}
        {changeRequired&&<label>Confirm new password<input type="password" name="confirm" autoComplete="new-password" required/></label>}
        <button disabled={busy} className="ph-primary">{changeRequired?'Save and continue':'Sign in'} <ArrowUpRight size={18}/></button>
        </form>
        {!changeRequired&&<><p><a href="/login?step=forgot&next=practice">Forgot password?</a></p><p>First visit or temporary password expired? Ask your administrator for a temporary password.</p><a href="/login?next=practice">Administrator sign-in <ArrowUpRight size={16}/></a></>}
      </section>}
      {d?.reviewer && <fieldset disabled={busy}><section>
        <small>President / Vice President</small><h2>Booking requests</h2>
        <p>Review the crew, reason and time before approving a request.</p>
        {list(slots)}
      </section></fieldset>}
      {d && !d.reviewer && !settings && (
        <section>
          <h2>Lead application · {me?.status || "New"}</h2>
          <p>
            {d.email} {me && " · " + crews[me.crew]}{" "}
            {me?.status === "Pending" &&
              (me.match ? " · Awaiting approval" : " · Manual roster review")}
          </p>
          {(!me || me.status === "Rejected") && (
            <form onSubmit={form("apply")}>
              {crewSelect}
              <label>
                Roll number
                <input
                  name="roll"
                  required
                  placeholder={""}
                />
              </label>
              <button>Submit for approval</button>
            </form>
          )}
        </section>
      )}
      {d && settings && (
        <fieldset disabled={busy}>
          <nav>
            {[
              "Schedule",
              "My bookings",
              "History",
              ...(admin
                ? ["Requests", "Leads", "Closures", "Rules", "Analytics"]
                : []),
            ].map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => nav(t)}>
                {t}
                {t === "Requests"
                  ? " · " + slots.filter((b) => b.status === "Pending").length
                  : ""}
              </button>
            ))}
          </nav>
          {tab === "Schedule" && (
            <>
              <div className="ph-row">
                <h2>
                  {day === today ? "Today" : pretty(day)}{" "}
                  <small>{allCrews ? "All rooms" : crews[me!.crew]}</small>
                </h2>
                <div className="ph-tools">
                  <select
                    aria-label="Room filter"
                    value={filter}
                    onChange={(e) => choose(+e.target.value)}
                  >
                    <option value="-1">All rooms</option>
                    {visible.map((i) => (
                      <option key={i} value={i}>
                        {rooms[i]}
                      </option>
                    ))}
                  </select>
                  <button
                    aria-label="Previous week"
                    onClick={() => pick(dateOf(day - 10080))}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <input
                    type="date"
                    aria-label="Schedule date"
                    value={dateOf(day)}
                    onChange={(e) => pick(e.target.value)}
                  />
                  <button
                    aria-label="Next week"
                    onClick={() => pick(dateOf(day + 10080))}
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button onClick={() => pick("")}>Today</button>
                </div>
              </div>
              <div className="ph-week">
                {Array.from(
                  { length: 7 },
                  (_, k) =>
                    day +
                    (k - ((new Date(day * 60000).getUTCDay() + 6) % 7)) * 1440,
                ).map((m) => (
                  <button
                    key={m}
                    aria-pressed={m === day}
                    onClick={() => pick(dateOf(m))}
                  >
                    <small>{pretty(m).slice(0, 3)}</small>
                    {dateOf(m).slice(-2)}
                  </button>
                ))}
              </div>
              <div className="ph-grid">
                {visible
                  .filter((i) => filter < 0 || i === filter)
                  .map((i) => {
                    const holds = [...slots.filter(active), ...d.blocks]
                      .filter(
                        (b) =>
                          b.room === i &&
                          b.start >= day &&
                          b.start < day + 1440,
                      )
                      .sort((a, b) => a.start - b.start);
                    let free = Math.max(d.now, day + 600);
                    for (const x of holds)
                      if (!("shared" in x && x.shared && (allCrews || x.crew !== me?.crew)) && x.start <= free) free = Math.max(free, x.end);
                    return (
                      <section key={i}>
                        <small>
                          {i === 2 ? <Footprints /> : <AudioLines />}{" "}
                          {rooms[i].split(" · ")[1] || "Dance"}
                        </small>
                        <h3>{rooms[i].split(" · ")[0]}</h3>
                        <p>
                          {i === 2 && holds.some(x => "shared" in x && x.shared && x.start <= free && free < x.end && (allCrews || x.crew !== me?.crew))
                            ? "Shared practice · " + label(free)
                            : free >= day + 1140
                            ? "Closed for the day"
                            : free === d.now
                              ? "Available now"
                              : "Next opening · " + label(free)}
                        </p>
                        <div className="ph-track">
                          {holds.map((x) => (
                            <i
                              key={x.id}
                              title={label(x.start) + " – " + label(x.end)}
                              style={{
                                left: (x.start - day - 600) / 5.4 + "%",
                                width: (x.end - x.start) / 5.4 + "%",
                                background:
                                  "reason" in x
                                    ? "#777"
                                    : x.status === "Pending"
                                      ? "#ffc476"
                                      : "#d9f86b",
                              }}
                            />
                          ))}
                        </div>
                        <div className="ph-axis">
                          <span>10am</span>
                          <span>1pm</span>
                          <span>4pm</span>
                          <span>7pm</span>
                        </div>
                        <button onClick={() => book(i)}>
                          Reserve <ArrowUpRight size={16} />
                        </button>
                      </section>
                    );
                  })}
              </div>
              <small>
                Lime · Booked &nbsp; / &nbsp; Amber · Pending &nbsp; / &nbsp;
                Grey · Closed
              </small>
              <h2>Room schedule</h2>
              {d.blocks
                .filter(
                  (x) =>
                    x.start >= day &&
                    x.start < day + 1440 &&
                    (filter < 0 || filter === x.room),
                )
                .map((x) => (
                  <p key={x.id}>
                    {rooms[x.room]} closed · {label(x.start)} – {label(x.end)}
                  </p>
                ))}
              {list(
                slots.filter(
                  (b) =>
                    active(b) &&
                    b.start >= day &&
                    b.start < day + 1440 &&
                    (filter < 0 || b.room === filter),
                ),
              )}
            </>
          )}
          {tab === "Reserve" && (
            <section>
              <h2>{edit ? "Move reservation" : "Reserve a room"}</h2>
              <p>
                {settings.manual && !admin
                  ? "Requests hold the room until reviewed or practice starts."
                  : "Instant confirmation for new bookings."}{" "}
                Book through {dateOf(today + settings.days * 1440)}.
              </p>
              <form onSubmit={form(edit ? "move" : "book", edit?.id)}>
                {allCrews && !edit ? (
                  <label>
                    Crew
                    <select
                      name="crew"
                      value={crew}
                      onChange={(e) => {
                        assign(+e.target.value);
                        select(+e.target.value < 4 ? 0 : 2);
                      }}
                    >
                      {crews.map((c, i) => (
                        <option key={c} value={i}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <strong>{crews[crew]}</strong>
                )}
                <label>
                  Room
                  <select
                    name="room"
                    value={room}
                    onChange={(e) => select(+e.target.value)}
                  >
                    {rooms.map(
                      (r, i) =>
                        eligible(crew, i) && (
                          <option key={r} value={i}>
                            {r}
                          </option>
                        ),
                    )}
                  </select>
                </label>
                {!edit && <>
                  <label>Reason for booking{admin && " (optional)"}
                    <input name="purpose" required={!admin} maxLength={500} placeholder="e.g. Rehearsal for the annual showcase" />
                  </label>
                  {room === 2 && <label><span><input type="checkbox" name="shared" /> Share the dance floor with other crews</span>
                    <small>Other dance crews can join this time only if they also choose to share.</small>
                  </label>}
                </>}
                <Times day={edit?.start ?? Math.max(day, today)} b={edit} />
                {settings.repeat && !edit && (
                  <>
                    <label>
                      Repeat
                      <select name="interval">
                        <option value="weekly">Weekly</option>
                        <option value="daily">Daily</option>
                      </select>
                    </label>
                    <label>
                      Repeat until (optional)
                      <input type="date" name="until" />
                    </label>
                  </>
                )}
                <button className="ph-primary">
                  {edit ? "Save change" : "Submit reservation"}
                </button>
              </form>
            </section>
          )}
          {tab === "My bookings" && (
            <>
              <h2>{allCrews ? "All upcoming bookings" : "Crew bookings"}</h2>
              {list(mine.filter(active))}
            </>
          )}
          {tab === "History" && list(mine.filter((b) => !active(b)))}
          {tab === "Inbox" && (
            <>
              <h2>Notifications</h2>
              {!d.notes.length && <p>You’re caught up.</p>}
              {d.notes
                .slice()
                .reverse()
                .map((n) => (
                  <p key={n.id}>
                    {pretty(n.at)} · {time(n.at)} — {n.message}
                  </p>
                ))}
            </>
          )}
          {admin && (
            <>
              {tab === "Requests" &&
                list(slots.filter((b) => b.status === "Pending"))}
              {tab === "Leads" && (
                <>
                  <h2>Lead access</h2>
                  <p>
                    For manual review, verify the applicant and correct their
                    crew in <a href="/admin/members">Members</a> or reject for
                    resubmission.
                  </p>
                  {d.leads.map((l) => (
                    <div className="ph-row" key={l.id}>
                      <div>
                        {l.email} · {l.roll}
                        <small>
                          {l.crew === -1 ? "All crews" : crews[l.crew]} /{" "}
                          {l.match ? "Roster matched" : "Manual review"} /{" "}
                          {l.status}
                        </small>
                      </div>
                      <div className="ph-tools">
                        {(l.status === "Approved"
                          ? ["Suspended"]
                          : ["Approved", "Rejected"]
                        ).map((status) => (
                          <button
                            key={status}
                            onClick={() =>
                              send({ action: "lead", id: l.id, status })
                            }
                          >
                            {status === "Approved"
                              ? "Approve"
                              : status === "Rejected"
                                ? "Reject"
                                : "Suspend"}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </>
              )}
              {tab === "Rules" && (
                <section>
                  <h2>Booking rules</h2>
                  <form onSubmit={form("settings")}>
                    <label>
                      Advance days
                      <input
                        name="days"
                        type="number"
                        min={0}
                        max={365}
                        required
                        defaultValue={settings.days}
                      />
                    </label>
                    <label>
                      Check-in grace (min)
                      <input
                        name="grace"
                        type="number"
                        min={1}
                        max={540}
                        required
                        defaultValue={settings.grace}
                      />
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        name="manual"
                        defaultChecked={settings.manual}
                      />{" "}
                      Require approval
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        name="repeat"
                        defaultChecked={settings.repeat}
                      />{" "}
                      Allow recurring
                    </label>
                    <button>Save rules</button>
                  </form>
                </section>
              )}
              {tab === "Closures" && (
                <section>
                  <h2>Block rooms</h2>
                  <p>
                    Move affected bookings in My bookings first, or choose how
                    to handle each overlap below.
                  </p>
                  <form onSubmit={form("block")}>
                    {rooms.map((r, i) => (
                      <label key={r}>
                        <input type="checkbox" name={"r" + i} /> {r}
                      </label>
                    ))}
                    <Times day={Math.max(day, today)} block />
                    <label>
                      Through (optional)
                      <input type="date" name="until" />
                    </label>
                    <label>
                      Reason
                      <input name="reason" maxLength={160} />
                    </label>
                    {slots.filter(active).map((x) => (
                      <label key={x.id}>
                        {pretty(x.start)} · {time(x.start)}–{time(x.end)} ·{" "}
                        {rooms[x.room]} · {crews[x.crew]} · {x.status}
                        <select name={"resolve" + x.id}>
                          <option value="">If affected, ask me</option>
                          <option value="keep">Keep</option>
                          {!x.in && (
                            <option value="cancel">
                              {x.status === "Pending" ? "Reject" : "Cancel"}
                            </option>
                          )}
                        </select>
                      </label>
                    ))}
                    <button>Block selected rooms</button>
                  </form>
                  {d.blocks.map((b) => (
                    <div className="ph-row" key={b.id}>
                      {rooms[b.room]} · {pretty(b.start)} · {time(b.start)}–
                      {time(b.end)} {b.reason}
                      <button
                        onClick={() => send({ action: "unblock", id: b.id })}
                      >
                        Reopen
                      </button>
                    </div>
                  ))}
                </section>
              )}
              {tab === "Analytics" && <Reports d={d} />}
            </>
          )}
        </fieldset>
      )}
    </div>
  );
}
function Times({
  day,
  b,
  block,
}: {
  day: number;
  b?: Booking;
  block?: boolean;
}) {
  return (
    <>
      <label>
        Date
        <input type="date" name="day" required defaultValue={dateOf(day)} />
      </label>
      <label>
        From
        <input
          type="time"
          name="from"
          required
          min="10:00"
          max="18:59"
          defaultValue={b ? time(b.start) : "10:00"}
        />
      </label>
      <label>
        Until
        <input
          type="time"
          name="to"
          required
          min="10:01"
          max="19:00"
          defaultValue={b ? time(b.end) : block ? "19:00" : "11:00"}
        />
      </label>
    </>
  );
}
function Reports({ d }: { d: Snapshot }) {
  const [month, change] = useState(dateOf(d.now).slice(0, 7));
  const all = d.slots.filter((b) => dateOf(b.start).startsWith(month));
  const hours = (bs: Booking[], actual = false) =>
    (
      bs.reduce(
        (sum, b) =>
          sum + (actual ? (b.out ?? 0) - (b.in ?? 0) : b.end - b.start),
        0,
      ) / 60
    ).toFixed(1);
  return (
    <>
      <h2>Monthly activity</h2>
      <input
        type="month"
        aria-label="Report month"
        value={month}
        onChange={(e) => change(e.target.value)}
      />
      {[...crews, ...rooms].map((name, i) => {
        const group = all.filter((b) =>
          i < 9 ? b.crew === i : b.room === i - 9,
        );
        const booked = group.filter(
            (b) =>
              !["Pending", "Cancelled", "Rejected", "Expired"].includes(
                b.status,
              ),
          ),
          done = booked.filter((b) => b.out);
        return (
          <div className="ph-row" key={name}>
            <strong>{name}</strong>
            <div>
              {booked.length} bookings · {hours(booked)} h reserved ·{" "}
              {hours(
                done.filter((b) => !b.estimated),
                true,
              )}{" "}
              h reported ·{" "}
              {hours(
                done.filter((b) => b.estimated),
                true,
              )}{" "}
              h estimated
              <small>
                {group.filter((b) => b.status === "Cancelled").length} cancelled
                · {group.filter((b) => b.status === "No show").length} no shows
              </small>
            </div>
          </div>
        );
      })}
      <h2>Peak demand · bookings per hour</h2>
      <div className="ph-tools">
        {Array.from({ length: 9 }, (_, i) => 600 + i * 60).map((m) => (
          <span key={m}>
            {label(m)} ·{" "}
            {
              all.filter((b) => b.start % 1440 < m + 60 && b.end % 1440 > m)
                .length
            }
          </span>
        ))}
      </div>
      <h2>Recent activity</h2>
      {d.log
        .slice()
        .reverse()
        .map((l, i) => (
          <p key={i}>
            {pretty(l.at)} {time(l.at)} · {l.user} · {l.action}
          </p>
        ))}
    </>
  );
}
