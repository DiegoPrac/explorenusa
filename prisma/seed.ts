import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import places from "./places.json" with { type: "json" };
const db = new PrismaClient();
try {
  for (const place of places) {
    await db.category.upsert({
      where: { name: place.category },
      create: { name: place.category },
      update: {},
    });
    await db.place.upsert({ where: { name: place.name }, create: place, update: {} });
  }
  if (
    process.env.SEED_DEMO === "yes" &&
    process.env.NODE_ENV !== "production" &&
    process.env.APP_ENV === "local"
  ) {
    const secret = process.env.DEMO_PASSWORD;
    if (!secret || secret.length < 12 || Buffer.byteLength(secret) > 72)
      throw Error("Choose a 12–72 byte DEMO_PASSWORD");
    for (const name of ["admin", "traveler"]) {
      const email = name + "@example.test";
      await db.user.upsert({
        where: { email },
        update: {},
        create: { email, name, admin: name === "admin", password: await bcrypt.hash(secret, 12) },
      });
    }
  }
} finally {
  await db.$disconnect();
}
