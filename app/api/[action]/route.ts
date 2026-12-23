import { PrismaClient, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { days } from "../../../lib/travel";
const db = new PrismaClient();
const id = z.number().int().positive().max(2147483647);
const short = z.string().trim().min(1).max(90);
const amount = z.number().int().min(0).max(1000000000);
const plan = z
  .object({
    title: short,
    start: z.iso.date(),
    end: z.iso.date(),
    people: id.max(100),
    ride: amount,
    room: amount,
    food: amount,
    extra: amount,
    stops: z
      .array(
        z.object({
          id,
          day: id,
          note: z.string().max(500),
          minutes: amount.max(1440),
          entry: amount.nullable(),
        }),
      )
      .max(100),
  })
  .refine((p) => days(p) >= 1 && days(p) <= 90 && p.stops.every((s) => s.day <= days(p)));
const place = z
  .object({
    name: short,
    province: short,
    category: short,
    description: z.string().trim().min(5).max(1200),
    tip: short.or(z.string().min(1).max(400)),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    source: z.url({ protocol: /^https$/ }),
    facilities: z.string().max(250).nullable(),
    fee: amount.nullable(),
    checked: z.iso.date().nullable(),
  })
  .refine((p) => p.fee === null || !!p.checked);
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const error = (message: string, status = 400) => json({ error: message }, status);
type Context = { params: Promise<{ action: string }> };
const attempts = new Map<string, { expires: number; count: number }>();
async function route(req: NextRequest, ctx: Context) {
  try {
    const { action } = await ctx.params;
    if (
      req.method === "DELETE" &&
      !["trips", "category", "places", "save", "review"].includes(action)
    )
      return error("Unsupported method", 405);
    const token = digest(req.cookies.get("nusa")?.value ?? "");
    const session = await db.session.findUnique({ where: { token }, include: { user: true } });
    const u =
      session && session.expires > new Date() && !session.user.disabled ? session.user : null;
    if (req.method === "GET") {
      if (action !== "catalog") return error("Unknown resource", 404);
      const places = await db.place.findMany({
        orderBy: { id: "asc" },
        include: {
          reviews: { include: { user: { select: { name: true } } } },
          _count: { select: { saves: true } },
        },
      });
      const categories = await db.category.findMany({ orderBy: { name: "asc" } });
      const me = u
        ? { id: u.id, name: u.name, email: u.email, favorite: u.favorite, admin: u.admin }
        : null;
      return json({
        places,
        categories,
        me,
        saved: u ? (await db.save.findMany({ where: { uid: u.id } })).map((s) => s.pid) : [],
        trips: u ? await db.trip.findMany({ where: { uid: u.id }, orderBy: { id: "desc" } }) : [],
        users: u?.admin
          ? await db.user.findMany({ select: { id: true, name: true, disabled: true } })
          : [],
      });
    }
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      req.headers.get("x-nusa") !== "1" ||
      (req.headers.has("origin") && req.headers.get("origin") !== process.env.APP_ORIGIN)
    )
      return error("Request rejected", 403);
    const raw = await req.text();
    if (raw.length > 100000) return error("Request too large", 413);
    const b = z.record(z.string(), z.unknown()).parse(JSON.parse(raw));
    if (action === "register" || action === "login") {
      const { email, password } = z
        .object({
          email: z.email().max(200).toLowerCase(),
          password: z
            .string()
            .min(12)
            .refine((x) => Buffer.byteLength(x) <= 72),
        })
        .parse(b);
      const now = Date.now();
      for (const [k, v] of attempts) if (v.expires <= now) attempts.delete(k);
      const a = attempts.get(email) ?? { count: 0, expires: now + 60000 };
      attempts.set(email, a);
      if (++a.count > 8 || attempts.size > 5000) return error("Try again later", 429);
      const user =
        action === "register"
          ? await db.user.create({
              data: { email, name: short.parse(b.name), password: await bcrypt.hash(password, 12) },
            })
          : await db.user.findUnique({ where: { email } });
      if (!user || user.disabled || !(await bcrypt.compare(password, user.password)))
        return error("Check your login details", 401);
      const key = randomBytes(32).toString("hex");
      const expires = new Date(now + 7 * 86400000);
      await db.$transaction([
        db.session.deleteMany({ where: { OR: [{ token }, { expires: { lt: new Date() } }] } }),
        db.session.create({ data: { uid: user.id, token: digest(key), expires } }),
      ]);
      const res = json({ ok: true }, action === "register" ? 201 : 200);
      res.cookies.set("nusa", key, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.APP_ORIGIN?.startsWith("https://"),
        expires,
        path: "/",
      });
      return res;
    }
    if (!u) return error("Please sign in first", 401);
    const uid = u.id;
    if (action === "logout") {
      await db.session.deleteMany({ where: { token } });
      const res = json({ ok: true });
      res.cookies.delete("nusa");
      return res;
    }
    if (action === "profile")
      await db.user.update({
        where: { id: uid },
        data: { name: short.parse(b.name), favorite: z.string().max(90).parse(b.favorite) },
      });
    else if (action === "save") {
      const pid = id.parse(b.pid);
      if (req.method === "DELETE") await db.save.deleteMany({ where: { uid, pid } });
      else
        await db.save.upsert({
          where: { uid_pid: { uid, pid } },
          create: { uid, pid },
          update: {},
        });
    } else if (action === "review") {
      const pid = id.parse(b.pid);
      if (req.method === "DELETE")
        await db.review.delete({
          where: { uid_pid: { uid: u.admin && b.uid ? id.parse(b.uid) : uid, pid } },
        });
      else {
        const data = z
          .object({ stars: id.max(5), body: z.string().trim().min(2).max(800) })
          .parse(b);
        await db.review.upsert({
          where: { uid_pid: { uid, pid } },
          create: { uid, pid, ...data },
          update: data,
        });
      }
    } else if (action === "trips") {
      if (req.method === "DELETE") await db.trip.delete({ where: { id: id.parse(b.id), uid } });
      else {
        const data = plan.parse(b.plan);
        const ids = [...new Set(data.stops.map((s) => s.id))];
        if ((await db.place.count({ where: { id: { in: ids } } })) !== ids.length)
          return error("Remove unavailable stops");
        const trip = b.id
          ? await db.trip.update({ where: { id: id.parse(b.id), uid }, data: { plan: data } })
          : await db.trip.create({ data: { uid, plan: data } });
        return json({ id: trip.id }, b.id ? 200 : 201);
      }
    } else {
      if (!u.admin) return error("Administrator required", 403);
      if (action === "category") {
        const name = short.parse(b.name);
        if (req.method === "DELETE") await db.category.delete({ where: { name } });
        else if (b.previous)
          await db.category.update({ where: { name: short.parse(b.previous) }, data: { name } });
        else await db.category.create({ data: { name } });
      } else if (action === "places") {
        if (req.method === "DELETE") await db.place.delete({ where: { id: id.parse(b.id) } });
        else if (b.id)
          await db.place.update({ where: { id: id.parse(b.id) }, data: place.parse(b) });
        else await db.place.create({ data: place.parse(b) });
      } else if (action === "users") {
        const target = id.parse(b.id);
        await db.$transaction([
          db.user.update({
            where: { id: target, admin: false },
            data: { disabled: z.boolean().parse(b.disabled) },
          }),
          db.session.deleteMany({ where: { uid: target } }),
        ]);
      } else return error("Unknown resource", 404);
    }
    return json({ ok: true });
  } catch (e) {
    if (e instanceof SyntaxError || e instanceof z.ZodError)
      return error("Check the fields, dates and allowed values");
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2025") return error("Resource unavailable", 404);
      if (["P2002", "P2003"].includes(e.code))
        return error("Already registered or still in use", 409);
    }
    return error("Service unavailable. Try again shortly.", 503);
  }
}
export { route as GET, route as POST, route as DELETE };
