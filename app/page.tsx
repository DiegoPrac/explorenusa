"use client";
import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { Compass, Heart, MapPinned, Search, ArrowUpRight, Menu } from "lucide-react";
import { distance, money, rank, rating, type Place, type State } from "../lib/travel";
import photos from "../lib/photos.json";
import Planner, { blank, type Write } from "./Planner";
import Admin from "./Admin";
const MapView = dynamic(() => import("./Map"), {
  ssr: false,
  loading: () => <div className="map skeleton" />,
});
const first = { q: "", province: "", category: "", min: "", max: "", sort: "Recommended", page: 0 };
function Photo({ p }: { p: Place }) {
  return p.photo !== null ? (
    <img src={"/" + p.photo + ".webp"} alt={p.name} />
  ) : (
    <div className="poster">
      <Compass size={70} />
      <span>{p.province}</span>
    </div>
  );
}
export default function Home() {
  const [db, set] = useState<State>(),
    [view, screen] = useState("Discover"),
    [msg, say] = useState(""),
    [selected, pick] = useState(0),
    [filter, update] = useState(first),
    [menu, toggle] = useState(false),
    [initial, prepare] = useState({ plan: blank() }),
    [list, layout] = useState(false),
    [busy, lock] = useState(false);
  const go = useCallback((v: string) => {
    screen(v);
    say("");
    toggle(false);
    window.scrollTo(0, 0);
  }, []);
  const open = useCallback(
    (p: Place) => {
      pick(p.id);
      go("Detail");
    },
    [go],
  );
  async function refresh() {
    const r = await fetch("/api/catalog");
    if (!r.ok) throw Error("Catalogue unavailable. Retry shortly.");
    set(await r.json());
  }
  useEffect(() => {
    refresh().catch((e) => say(e.message));
  }, []);
  const write: Write = async (action, data, method = "POST") => {
    if (busy) return false;
    if (!db?.me && !["login", "register"].includes(action)) {
      go("Sign in");
      return false;
    }
    lock(true);
    try {
      const res = await fetch("/api/" + action, {
        method,
        headers: { "Content-Type": "application/json", "X-Nusa": "1" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      await refresh();
      say(method === "DELETE" ? "Removed" : "Saved");
      return true;
    } catch (e) {
      say(e instanceof Error ? e.message : "Please retry");
      return false;
    } finally {
      lock(false);
    }
  };
  if (!db)
    return (
      <main>
        <h1>ExploreNusa</h1>
        {msg ? (
          <button onClick={() => location.reload()}>{msg}</button>
        ) : (
          <div className="skeleton">Loading destinations…</div>
        )}
      </main>
    );
  const { places, me, saved, categories } = db;
  const p = places.find((x) => x.id === selected),
    mine = p?.reviews.find((r) => r.uid === me?.id);
  const edit = (f: Partial<typeof first>) => update({ ...filter, page: 0, ...f });
  const wish = (a: Place) => (
    <button
      className="wish"
      aria-label={(saved.includes(a.id) ? "Unsave " : "Save ") + a.name}
      onClick={() => write("save", { pid: a.id }, saved.includes(a.id) ? "DELETE" : "POST")}
    >
      <Heart size={18} fill={saved.includes(a.id) ? "currentColor" : "none"} />
    </button>
  );
  const cards = (all: Place[]) => (
    <div className={list ? "catalog vertical" : "catalog"}>
      {all.map((a) => (
        <article key={a.id}>
          <button className="picture" onClick={() => open(a)}>
            <Photo p={a} />
          </button>
          {wish(a)}
          <div>
            <small>
              {a.province} · {a.category}
            </small>
            <button className="title" onClick={() => open(a)}>
              {a.name}
              <ArrowUpRight size={20} />
            </button>
            <p>
              {a.reviews.length
                ? rating(a).toFixed(1) + " / 5 · " + a.reviews.length + " reviews"
                : "No reviews yet"}
              {a.fee !== null ? " · Est. " + money(a.fee) + " (" + a.checked + ")" : ""}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
  const results = places.filter(
    (a) =>
      (view !== "Saved" || saved.includes(a.id)) &&
      (!filter.province || filter.province === a.province) &&
      (!filter.category || filter.category === a.category) &&
      rating(a) >= +filter.min &&
      (!filter.max || (a.fee !== null && a.fee <= +filter.max)) &&
      [a.name, a.province, a.category, a.description]
        .join(" ")
        .toLowerCase()
        .includes(filter.q.trim().toLowerCase()),
  );
  const score = (a: Place) =>
    rank(
      a,
      me?.favorite ?? "",
      places.find((x) => saved.includes(x.id)),
      filter.max ? +filter.max : undefined,
    );
  results.sort((a, b) =>
    filter.sort === "Name"
      ? a.name.localeCompare(b.name)
      : filter.sort === "Rating"
        ? rating(b) - rating(a)
        : filter.sort === "Most saved"
          ? b._count.saves - a._count.saves
          : score(b) - score(a),
  );
  const start = filter.page * 6;
  const clean = JSON.stringify(first) === JSON.stringify(filter);
  const controls = (
    <div className="filters">
      <label className="search">
        <Search size={19} />
        <input
          aria-label="Search destinations"
          placeholder="Try Bali or Borobudur"
          value={filter.q}
          onChange={(e) => edit({ q: e.target.value })}
        />
      </label>
      {(["province", "category", "sort"] as const).map((k) => (
        <select
          aria-label={k}
          key={k}
          value={filter[k]}
          onChange={(e) => edit({ [k]: e.target.value })}
        >
          {k !== "sort" && (
            <option value="">{k === "province" ? "All provinces" : "All experiences"}</option>
          )}
          {(k === "province"
            ? [...new Set(places.map((a) => a.province))].sort()
            : k === "category"
              ? categories.map((c) => c.name)
              : ["Recommended", "Most saved", "Rating", "Name"]
          ).map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      ))}
      <select
        aria-label="Minimum rating"
        value={filter.min}
        onChange={(e) => edit({ min: e.target.value })}
      >
        <option value="">Any rating</option>
        <option value="3">3+ stars</option>
        <option value="4">4+ stars</option>
        <option value="5">5 stars</option>
      </select>
      <input
        aria-label="Max fee"
        type="number"
        min={0}
        placeholder="Max fee (IDR)"
        value={filter.max}
        onChange={(e) => edit({ max: e.target.value })}
      />
      <button onClick={() => update(first)}>Reset</button>
    </div>
  );
  const nav = [
    "Discover",
    "Map",
    "Saved",
    "Planner",
    ...(me?.admin ? ["Admin"] : []),
    me ? "Profile" : "Sign in",
  ];
  return (
    <>
      <header>
        <button
          className="brand"
          onClick={() => {
            update(first);
            go("Discover");
          }}
        >
          <Compass />
          ExploreNusa
        </button>
        <button
          className="mobile"
          aria-label="Navigation"
          aria-expanded={menu}
          onClick={() => toggle(!menu)}
        >
          <Menu />
        </button>
        <nav className={menu ? "expanded" : ""}>
          {nav.map((v) => (
            <button
              key={v}
              aria-current={v === view ? "page" : undefined}
              onClick={() => {
                update(first);
                go(!me && ["Saved", "Planner"].includes(v) ? "Sign in" : v);
              }}
            >
              {v}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {(busy || msg) && (
          <button className="notice" role="status" onClick={() => say("")}>
            {busy ? "Saving…" : msg}
          </button>
        )}
        {view === "Discover" && (
          <div className="hero">
            <small>FIELD GUIDE &nbsp; / &nbsp; INDONESIA</small>
            <h1>
              Discover Indonesia.
              <br />
              <em>Plan meaningful journeys.</em>
            </h1>
            <button onClick={() => go("Map")}>
              <MapPinned size={17} />
              Explore the map
            </button>
            <span>01 &nbsp; / &nbsp; Mount Bromo, East Java</span>
          </div>
        )}
        {["Discover", "Map", "Saved"].includes(view) && (
          <>
            <div className="row between">
              <h2>
                {view === "Discover"
                  ? clean
                    ? "Featured places"
                    : "Search results"
                  : view === "Saved"
                    ? "Saved places"
                    : "Island atlas"}
              </h2>
              <button className="light" onClick={() => layout(!list)}>
                {list ? "Grid" : "List"} view
              </button>
            </div>
            {controls}
            <p>
              {results.length} places {filter.max ? " · Unknown fees excluded" : ""}
            </p>
            {view === "Map" && <MapView places={results} open={open} />}
            {!results.length && (
              <h3>
                {view === "Saved"
                  ? "Save a place using its heart button, or clear the filters."
                  : "No matches. Try another region or reset filters."}
              </h3>
            )}
            {cards(results.slice(start, start + 6))}
            <div className="row">
              <button disabled={!start} onClick={() => edit({ page: filter.page - 1 })}>
                Previous
              </button>
              Page {filter.page + 1} of {Math.max(1, Math.ceil(results.length / 6))}
              <button
                disabled={start + 6 >= results.length}
                onClick={() => edit({ page: filter.page + 1 })}
              >
                Next
              </button>
            </div>
            {clean && view === "Discover" && (
              <>
                <h2>Browse by experience</h2>
                <div className="row">
                  {categories.map((c) => (
                    <button
                      key={c.name}
                      className="light"
                      onClick={() => edit({ category: c.name })}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
                {places.some((a) => a._count.saves > 0) && (
                  <>
                    <h2>Popular with travelers</h2>
                    {cards(
                      [...places]
                        .filter((x) => x._count.saves)
                        .sort((a, b) => b._count.saves - a._count.saves)
                        .slice(0, 3),
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}
        {view === "Detail" && p && (
          <>
            <button className="light" onClick={() => go("Discover")}>
              ← Back to places
            </button>
            <div className="split">
              <div>
                <h1>{p.name}</h1>
                <small>
                  {p.category} · {p.province}
                </small>
                <p>{p.description}</p>
                <p>{p.tip}</p>
                <p>
                  {p.fee === null
                    ? "Admission unverified"
                    : money(p.fee) + " estimated · " + p.checked}{" "}
                  · {p.facilities || "Check facilities and access before travel."}
                </p>
                <p>
                  Planning suggestion ·{" "}
                  {["Wildlife", "Volcano"].includes(p.category)
                    ? "Reserve half a day for an initial visit."
                    : "Start with a two-hour visit."}{" "}
                  Adjust for your route and local advice. This is a planning allowance, not a
                  verified tour duration.
                </p>
                <button className="light" onClick={() => go("Credits")}>
                  Explore the Indonesia photo journal
                </button>{" "}
                <a href={p.source} target="_blank" rel="noreferrer">
                  Location reference ↗
                </a>
                <div className="row">
                  {wish(p)}
                  <button
                    onClick={() => {
                      prepare({
                        plan: {
                          ...blank(),
                          title: p.name + " trip",
                          stops: [{ id: p.id, day: 1, entry: p.fee, note: "", minutes: 0 }],
                        },
                      });
                      go(me ? "Planner" : "Sign in");
                    }}
                  >
                    Plan a trip here
                  </button>
                </div>
              </div>
              <Photo p={p} />
            </div>
            <MapView places={[p]} open={open} />
            <p>Approximate area only. Confirm access and travel times locally.</p>
            <h2>Traveler reviews {p.reviews.length ? rating(p).toFixed(1) + "/5" : ""}</h2>
            {p.reviews.map((r) => (
              <blockquote key={r.uid}>
                {r.stars}/5 · {r.user.name}
                <p>{r.body}</p>
                {(me?.admin || me?.id === r.uid) && (
                  <button onClick={() => write("review", { pid: p.id, uid: r.uid }, "DELETE")}>
                    Delete review
                  </button>
                )}
              </blockquote>
            ))}
            {me ? (
              <form
                key={p.id + "-" + mine?.body}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  void write("review", {
                    pid: p.id,
                    stars: Number(f.get("stars")),
                    body: f.get("body"),
                  });
                }}
              >
                <label>
                  Rating
                  <select name="stars" defaultValue={mine?.stars ?? 5}>
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Review
                  <textarea minLength={2} required name="body" defaultValue={mine?.body} />
                </label>
                <button>{mine ? "Update" : "Post"} review</button>
              </form>
            ) : (
              <button onClick={() => go("Sign in")}>Sign in to review</button>
            )}
            <h2>Closest in this guide</h2>
            {cards(
              places
                .filter((a) => a.id !== p.id)
                .sort((a, b) => distance(a, p) - distance(b, p))
                .slice(0, 3),
            )}
          </>
        )}
        {["Sign in", "Register", "Profile"].includes(view) && (
          <section className="account">
            <h1>{view}</h1>
            <form
              key={view}
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  await write(
                    me ? "profile" : view === "Register" ? "register" : "login",
                    Object.fromEntries(new FormData(e.currentTarget)),
                  )
                )
                  go("Discover");
              }}
            >
              {view !== "Sign in" && (
                <label>
                  Name
                  <input name="name" required defaultValue={me?.name} />
                </label>
              )}
              {me ? (
                <label>
                  Preferred experience
                  <select name="favorite" defaultValue={me.favorite}>
                    <option value="">No preference</option>
                    {categories.map((c) => (
                      <option key={c.name}>{c.name}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <>
                  <label>
                    Email
                    <input type="email" name="email" required />
                  </label>
                  <label>
                    Password · 12–72 bytes
                    <input name="password" type="password" minLength={12} maxLength={72} required />
                  </label>
                </>
              )}
              <button>{me ? "Update profile" : view}</button>
            </form>
            {me ? (
              <>
                <button
                  className="light"
                  onClick={async () => {
                    if (await write("logout", {})) {
                      prepare({ plan: blank() });
                      go("Discover");
                    }
                  }}
                >
                  Sign out
                </button>
                <h2>My library</h2>
                <div className="row">
                  <button onClick={() => go("Saved")}>{saved.length} saved</button>
                  <button onClick={() => go("Planner")}>{db.trips.length} trips</button>
                </div>
                <h2>Review history</h2>
                {places
                  .filter((a) => a.reviews.some((r) => r.uid === me.id))
                  .map((a) => (
                    <button key={a.id} onClick={() => open(a)}>
                      {a.name}
                    </button>
                  ))}
              </>
            ) : (
              <button
                className="light"
                onClick={() => go(view === "Register" ? "Sign in" : "Register")}
              >
                {view === "Register" ? "Sign in" : "Create account"}
              </button>
            )}
          </section>
        )}
        {view === "Planner" && me && <Planner db={db} write={write} initial={initial} />}
        {view === "Admin" && me?.admin && <Admin db={db} write={write} />}
        {view === "Credits" && (
          <>
            <h1>Photo journal</h1>
            <button className="light" onClick={() => go("Discover")}>
              Back to places
            </button>
            <div className="catalog">
              {photos.map((a, i) => (
                <div key={a.file}>
                  <img src={"/" + i + ".webp"} alt={a.file} />
                  {places
                    .filter((place) => place.photo === i)
                    .map((place) => (
                      <button key={place.id} onClick={() => open(place)}>
                        {place.name}
                      </button>
                    ))}{" "}
                  <a href={a.url}>{a.author}</a> · <a href={a.terms}>{a.license}</a> · resized
                </div>
              ))}
            </div>
          </>
        )}
      </main>
      <footer>
        ExploreNusa · Independent travel guide
        <button onClick={() => go("Credits")}>Photo credits</button>
        <a href="https://www.indonesia.travel/id/en/destination">Wonderful Indonesia ↗</a>
      </footer>
    </>
  );
}
