import { useState } from "react";
import type { Place, State } from "../lib/travel";
import type { Write } from "./Planner";
export default function Admin({ db, write }: { db: State; write: Write }) {
  const [p, edit] = useState<Place>();
  const reviews = db.places.flatMap((x) => x.reviews.map((r) => ({ ...r, title: x.name })));
  return (
    <section>
      <h1>Manage catalogue</h1>
      <p>
        {db.places.length} places · {db.users.length} accounts · {reviews.length} reviews
      </p>
      <div className="split">
        <div>
          <h2>Destinations</h2>
          <select
            aria-label="Edit destination"
            value={p?.id ?? ""}
            onChange={(e) => edit(db.places.find((x) => x.id === +e.target.value))}
          >
            <option value="">New destination</option>
            {db.places.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <form
            key={p?.id ?? 0}
            onSubmit={async (e) => {
              e.preventDefault();
              const v = Object.fromEntries(new FormData(e.currentTarget));
              if (
                await write("places", {
                  ...v,
                  id: p?.id,
                  lat: +v.lat,
                  lng: +v.lng,
                  fee: v.fee === "" ? null : +v.fee,
                  checked: v.checked || null,
                })
              )
                edit(undefined);
            }}
          >
            {(
              [
                "name",
                "province",
                "description",
                "tip",
                "source",
                "lat",
                "lng",
                "fee",
                "checked",
                "facilities",
              ] as const
            ).map((k) => (
              <label key={k}>
                {k === "checked" ? "Fee verification date" : k}
                <input
                  name={k}
                  defaultValue={p?.[k] ?? ""}
                  type={
                    k === "checked"
                      ? "date"
                      : k === "source"
                        ? "url"
                        : ["lat", "lng", "fee"].includes(k)
                          ? "number"
                          : "text"
                  }
                  step="any"
                  required={!["checked", "facilities", "fee"].includes(k)}
                />
              </label>
            ))}
            <label>
              Category
              <select name="category" defaultValue={p?.category}>
                {db.categories.map((x) => (
                  <option key={x.name}>{x.name}</option>
                ))}
              </select>
            </label>
            <button>Publish destination</button>
            {p && (
              <button
                type="button"
                onClick={async () => {
                  if (
                    confirm("Delete place, reviews and saves?") &&
                    (await write("places", { id: p.id }, "DELETE"))
                  )
                    edit(undefined);
                }}
              >
                Delete place
              </button>
            )}
          </form>
        </div>
        <div>
          <h2>Categories</h2>
          <button
            onClick={() => {
              const name = prompt("New category");
              if (name) void write("category", { name });
            }}
          >
            Add category
          </button>
          {db.categories.map(({ name }) => (
            <div className="row" key={name}>
              {name}
              <button
                className="light"
                onClick={() => {
                  const n = prompt("Rename", name);
                  if (n) void write("category", { name: n, previous: name });
                }}
              >
                Rename
              </button>
              <button
                onClick={() =>
                  confirm("Delete empty category?") && write("category", { name }, "DELETE")
                }
              >
                Delete
              </button>
            </div>
          ))}
          <h2>Members</h2>
          {db.users
            .filter((a) => a.id !== db.me?.id)
            .map((a) => (
              <div className="row" key={a.id}>
                {a.name}
                <button onClick={() => write("users", { id: a.id, disabled: !a.disabled })}>
                  {a.disabled ? "Enable" : "Suspend"}
                </button>
              </div>
            ))}
          <h2>Moderation</h2>
          {reviews.map((r) => (
            <p key={r.pid + "-" + r.uid}>
              {r.title} · {r.body}{" "}
              <button onClick={() => write("review", { uid: r.uid, pid: r.pid }, "DELETE")}>
                Remove
              </button>
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
