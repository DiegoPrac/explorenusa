import { test, expect, type APIRequestContext } from "@playwright/test";
const headers = { "X-Nusa": "1" };
const reg = (api: APIRequestContext) =>
  api.post("/api/register", {
    headers,
    data: {
      email: crypto.randomUUID() + "@example.test",
      name: "Guest",
      password: crypto.randomUUID(),
    },
  });
test("sessions, saved places, ownership, reviews and trips", async ({ request, playwright }) => {
  const other = await playwright.request.newContext({ baseURL: "http://localhost:3000" });
  const post = (a: string, data: object) => request.post("/api/" + a, { headers, data });
  expect((await post("save", { pid: 1 })).status()).toBe(401);
  expect((await request.delete("/api/register", { headers, data: {} })).status()).toBe(405);
  expect((await reg(request)).status()).toBe(201);
  expect((await reg(other)).status()).toBe(201);
  expect((await post("category", { name: "Hikes" })).status()).toBe(403);
  expect((await post("save", { pid: 1 })).ok()).toBeTruthy();
  expect((await (await request.get("/api/catalog")).json()).saved).toContain(1);
  expect((await post("review", { pid: 1, body: "Enjoyed the hike", stars: 9 })).status()).toBe(400);
  expect((await post("review", { pid: 1, body: "Enjoyed the hike", stars: 4 })).ok()).toBeTruthy();
  const plan = {
    title: "Test",
    start: "2027-01-01",
    end: "2027-01-03",
    people: 2,
    ride: 0,
    food: 0,
    room: 0,
    extra: 0,
    stops: [],
  };
  const { id } = await (await post("trips", { plan })).json();
  expect(id).toBeTruthy();
  expect((await other.delete("/api/trips", { headers, data: { id } })).status()).toBe(404);
  expect((await post("trips", { id, plan: { ...plan, title: "Updated" } })).status()).toBe(200);
  expect((await request.delete("/api/trips", { headers, data: { id } })).ok()).toBeTruthy();
  await post("logout", {});
  expect((await post("save", { pid: 2 })).status()).toBe(401);
  expect(
    (
      await post("login", { email: "admin@example.test", password: process.env.DEMO_PASSWORD })
    ).status(),
  ).toBe(200);
  expect((await post("category", { name: "Hikes" })).ok()).toBeTruthy();
  await other.dispose();
});
for (const [width, height] of [
  [1920, 1080],
  [1366, 768],
  [768, 1024],
  [390, 844],
  [360, 800],
]) {
  test("guide " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(
      page.locator(".catalog").first().getByText("Mount Bromo", { exact: true }),
    ).toBeVisible();
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBeTruthy();
    await page.screenshot({ path: "screenshots/" + width + ".jpg", quality: 85 });
    await page.getByLabel("Search destinations").fill("nomatchhere");
    await expect(page.getByText(/No matches/)).toBeVisible();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await page.getByRole("button", { name: "Explore the map" }).click();
    await expect(page.locator(".leaflet-marker-pane")).toBeAttached();
    await expect(page.locator(".leaflet-interactive")).toHaveCount(30);
    expect(errors.filter((x) => !x.includes("Failed to load resource"))).toEqual([]);
  });
}
