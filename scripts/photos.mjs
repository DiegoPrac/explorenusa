import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import sharp from "sharp";
mkdirSync("public", { recursive: true });
for (const [i, { file }] of JSON.parse(readFileSync("lib/photos.json", "utf8")).entries()) {
  const name = file.replaceAll(" ", "_");
  const hash = createHash("md5").update(name).digest("hex"); // Commons storage path convention
  const path = hash[0] + "/" + hash.slice(0, 2) + "/" + encodeURIComponent(name);
  const out = "public/" + i + ".webp";
  if (existsSync(out)) continue;
  for (const url of ["thumb/" + path + "/1280px-" + encodeURIComponent(name), path]) {
    try {
      const res = await fetch("https://upload.wikimedia.org/wikipedia/commons/" + url, {
        headers: { "User-Agent": "ExploreNusa/1.0 (https://github.com/DiegoPrac/explorenusa)" },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw Error(String(res.status));
      writeFileSync(
        out,
        await sharp(Buffer.from(await res.arrayBuffer()))
          .resize({ width: i ? 800 : 1440 })
          .webp({ quality: 81 })
          .toBuffer(),
      );
      console.log("Photo ready:", name);
      break;
    } catch (e) {
      console.warn(name, e.message);
    }
  }
}
