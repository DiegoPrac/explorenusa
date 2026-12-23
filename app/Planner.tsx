import { costs, days, money, type State, type Plan } from "../lib/travel";
import { useState } from "react";
export const blank = (): Plan => ({
  title: "My island trip",
  start: new Date().toISOString().slice(0, 10),
  end: new Date().toISOString().slice(0, 10),
  people: 1,
  ride: 0,
  food: 0,
  room: 0,
  extra: 0,
  stops: [],
});
export function Summary({ plan }: { plan: Plan }) {
  const { items, total, each, unknown } = costs(plan);
  return (
    <aside>
      <small>ESTIMATED TOTAL · {days(plan) || 0} DAYS</small>
      <h2>{money(total)}</h2>
      <p>{money(each)} per person</p>
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <div className="row between">
            <span>{k}</span>
            <b>{money(v)}</b>
          </div>
          <meter min={0} max={total || 1} value={v} aria-label={k} />
        </div>
      ))}
      {unknown > 0 && <p>{unknown} unknown admission cost(s) excluded.</p>}
      <p>Travel time · {plan.stops.reduce((s, a) => s + a.minutes, 0)} min</p>
      <button className="light" onClick={() => window.print()}>
        Print itinerary
      </button>
    </aside>
  );
}
export type Write = (action: string, data: object, method?: string) => Promise<boolean>;
export default function Planner({
  db,
  initial,
  write,
}: {
  db: State;
  initial: { id?: number; plan: Plan };
  write: Write;
}) {
  const [p, set] = useState(initial.plan),
    [id, select] = useState(initial.id);
  function update(v: Partial<Plan>) {
    set({ ...p, ...v });
  }
  function change(i: number, v: Partial<Plan["stops"][number]>) {
    update({ stops: p.stops.map((x, j) => (j === i ? { ...x, ...v } : x)) });
  }
  function move(i: number, dir: number) {
    const stops = [...p.stops],
      j = i + dir;
    if (!stops[j] || stops[i].day !== stops[j].day) return;
    [stops[i], stops[j]] = [stops[j], stops[i]];
    update({ stops });
  }
  return (
    <section>
      <h1>Trip planner</h1>
      <div className="row controls">
        <button
          onClick={() => {
            set(blank());
            select(undefined);
          }}
        >
          New trip
        </button>
        {db.trips.map((t) => (
          <button
            key={t.id}
            className="light"
            onClick={() => {
              set(t.plan);
              select(t.id);
            }}
          >
            {t.plan.title}
          </button>
        ))}
      </div>
      <div className="split">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await write("trips", { plan: p, id })) {
              const res: State = await (await fetch("/api/catalog")).json();
              select(id ?? res.trips[0]?.id);
            }
          }}
        >
          <label>
            Trip name
            <input value={p.title} required onChange={(e) => update({ title: e.target.value })} />
          </label>
          <div className="row">
            {(["start", "end"] as const).map((k) => (
              <label key={k}>
                {k === "start" ? "Start date" : "End date"}
                <input
                  type="date"
                  required
                  value={p[k]}
                  min={k === "end" ? p.start : undefined}
                  onChange={(e) => update({ [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <h2>Daily stops</h2>
          <label className="controls">
            Add a destination
            <select
              value=""
              onChange={(e) => {
                const a = db.places.find((x) => x.id === +e.target.value);
                if (a)
                  update({
                    stops: [
                      ...p.stops,
                      {
                        id: a.id,
                        note: "",
                        minutes: 0,
                        entry: a.fee,
                        day: p.stops.at(-1)?.day ?? 1,
                      },
                    ],
                  });
              }}
            >
              <option value="">Choose a place</option>
              {db.places.map((a) => (
                <option value={a.id} key={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          {p.stops.length === 0 && <p>No stops yet. Choose your first place above.</p>}
          {p.stops.map((s, i) => (
            <fieldset key={i}>
              <legend>
                Day {s.day} · {db.places.find((a) => a.id === s.id)?.name ?? "Unavailable"}
              </legend>
              <div className="row">
                <label>
                  Day
                  <input
                    type="number"
                    min="1"
                    max={days(p) || 1}
                    required
                    value={s.day}
                    onChange={(e) => {
                      const stops = p.stops.slice();
                      stops[i] = { ...s, day: +e.target.value };
                      update({ stops: stops.sort((a, b) => a.day - b.day) });
                    }}
                  />
                </label>
                <label>
                  Transit (min)
                  <input
                    type="number"
                    min="0"
                    max="1440"
                    value={s.minutes}
                    onChange={(e) => change(i, { minutes: +e.target.value })}
                  />
                </label>
                <label>
                  Entry / person
                  <input
                    type="number"
                    min="0"
                    placeholder="Unknown"
                    value={s.entry ?? ""}
                    onChange={(e) =>
                      change(i, { entry: e.target.value === "" ? null : +e.target.value })
                    }
                  />
                </label>
              </div>
              <label>
                Activity notes
                <input value={s.note} onChange={(e) => change(i, { note: e.target.value })} />
              </label>
              <div className="row controls">
                <button
                  type="button"
                  disabled={p.stops[i - 1]?.day !== s.day}
                  onClick={() => move(i, -1)}
                >
                  Up
                </button>
                <button
                  type="button"
                  disabled={p.stops[i + 1]?.day !== s.day}
                  onClick={() => move(i, 1)}
                >
                  Down
                </button>
                <button
                  type="button"
                  onClick={() => update({ stops: p.stops.filter((_, j) => j !== i) })}
                >
                  Remove
                </button>
              </div>
            </fieldset>
          ))}
          <h2>Budget in rupiah</h2>
          <div className="row">
            {(["people", "ride", "room", "food", "extra"] as const).map((k, i) => (
              <label key={k}>
                {
                  [
                    "Travelers",
                    "Transport · group",
                    "Rooms · group / night",
                    "Meals · person / day",
                    "Extras · group",
                  ][i]
                }
                <input
                  type="number"
                  min={i ? 0 : 1}
                  required
                  value={p[k]}
                  onChange={(e) => update({ [k]: +e.target.value })}
                />
              </label>
            ))}
          </div>
          <div className="row controls">
            <button>Save trip</button>
            {id && (
              <button
                type="button"
                className="light"
                onClick={async () => {
                  if (confirm("Delete this trip?") && (await write("trips", { id }, "DELETE"))) {
                    set(blank());
                    select(undefined);
                  }
                }}
              >
                Delete trip
              </button>
            )}
          </div>
        </form>
        <Summary plan={p} />
      </div>
    </section>
  );
}
