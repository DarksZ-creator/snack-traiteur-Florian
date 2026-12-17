import "dotenv/config";
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
// Données de démonstration du prototype, réservées au développement local.
if (
  process.env.NODE_ENV === "production" ||
  !["localhost", "127.0.0.1"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw Error("Base locale requise");
try {
  await db.$transaction(async (tx) => {
    for (const [name, price, allergens, image, available] of [
      ["Cari poulet", 850, "soja", "poulet", true],
      ["Rougail saucisse", 900, "sulfites", "saucisse", true],
      ["Cari crevettes", 1100, "crustacés", "crevettes", true],
      ["Cari de légumes", 750, "céleri", "legumes", false],
    ]) {
      const photo =
        "data:image/jpeg;base64," +
        readFileSync(
          new URL("./photos/" + image + ".jpg", import.meta.url),
          "base64",
        );
      const meal = await tx.meal.findFirst({
        where: { name: { equals: name, mode: "insensitive" } },
      });
      if (!meal)
        await tx.meal.create({
          data: { name, price, allergens, photo, available },
        });
      else if (!meal.photo)
        await tx.meal.update({ where: { id: meal.id }, data: { photo } });
    }
  });
} finally {
  await db.$disconnect();
}
