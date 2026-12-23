export type Review = {
  pid: number;
  uid: number;
  stars: number;
  body: string;
  user: { name: string };
};
export type Place = {
  id: number;
  name: string;
  province: string;
  category: string;
  description: string;
  tip: string;
  lat: number;
  lng: number;
  source: string;
  photo: number | null;
  fee: number | null;
  checked: string | null;
  facilities: string | null;
  reviews: Review[];
  _count: { saves: number };
};
export type Plan = {
  title: string;
  start: string;
  end: string;
  people: number;
  ride: number;
  room: number;
  food: number;
  extra: number;
  stops: { id: number; day: number; note: string; minutes: number; entry: number | null }[];
};
export type State = {
  places: Place[];
  categories: { name: string }[];
  me: null | { id: number; name: string; email: string; favorite: string; admin: boolean };
  saved: number[];
  trips: { id: number; plan: Plan }[];
  users: { id: number; name: string; disabled: boolean }[];
};
export const days = (p: Plan) =>
  Math.round((Date.parse(p.end) - Date.parse(p.start)) / 86400000) + 1;
export const money = (v: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(v);
export function costs(p: Plan) {
  const n = Math.max(1, days(p) || 1);
  const items = {
    Transport: p.ride,
    Lodging: p.room * (n - 1),
    Meals: p.food * n * p.people,
    Admission: p.stops.reduce((s, x) => s + (x.entry ?? 0), 0) * p.people,
    Extras: p.extra,
  };
  const total = Object.values(items).reduce((a, b) => a + b, 0);
  return {
    items,
    total,
    each: total / Math.max(1, p.people),
    unknown: p.stops.filter((x) => x.entry === null).length,
  };
}
export function rating(p: Place) {
  return p.reviews.reduce((s, r) => s + r.stars, 0) / (p.reviews.length || 1);
}
export function distance(a: Place, b: Place) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function rank(p: Place, favorite: string, origin?: Place, limit?: number) {
  return (
    (favorite === p.category ? 4 : 0) +
    (origin ? 3 / (1 + distance(origin, p) / 50) : 0) +
    (limit !== undefined && p.fee !== null && p.fee <= limit ? 2 : 0) +
    rating(p) / 5
  );
}
