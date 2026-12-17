// Consultation et mise à jour des fiches repas.
export function registerRoutes(app, { db, guard, rateLimit }) {
  app.get("/api/meals", async (req, res, next) => {
    try {
      res.json(await db.meal.findMany({ orderBy: { id: "asc" } }));
    } catch (e) {
      next(e);
    }
  });
  function validImage(photo) {
    if (!photo) return true;
    const [type, raw] = photo.split(",");
    const bytes = Buffer.from(raw, "base64");
    if (bytes.length > 1000000 || bytes.length < 12) return false;
    if (type.includes("jpeg")) return bytes.readUIntBE(0, 3) === 0xffd8ff;
    if (type.includes("png"))
      return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    return (
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP"
    );
  }
  function validMeal(m) {
    return (
      m &&
      typeof m.name === "string" &&
      m.name.trim().length > 0 &&
      m.name.length <= 100 &&
      Number.isSafeInteger(m.price) &&
      m.price > 0 &&
      m.price <= 100000 &&
      typeof m.allergens === "string" &&
      m.allergens.trim().length > 0 &&
      m.allergens.length <= 200 &&
      typeof m.available === "boolean" &&
      typeof m.enabled === "boolean" &&
      typeof m.photo === "string" &&
      (m.photo === "" ||
        /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(m.photo)) &&
      m.photo.length < 1400000 &&
      validImage(m.photo)
    );
  }
  app.post("/api/meals", guard, async (req, res, next) => {
    try {
      const m = req.body;
      if (!validMeal(m))
        return res
          .status(400)
          .json({ error: "Vérifiez les informations du repas" });
      res.status(201).json(
        await db.meal.create({
          data: {
            name: m.name.trim(),
            price: m.price,
            allergens: m.allergens.trim(),
            photo: m.photo,
            available: m.available,
            enabled: m.enabled,
          },
        }),
      );
    } catch (e) {
      next(e);
    }
  });
  app.put("/api/meals/:id", guard, async (req, res, next) => {
    try {
      const m = req.body;
      if (!validMeal(m))
        return res
          .status(400)
          .json({ error: "Vérifiez les informations du repas" });
      res.json(
        await db.meal.update({
          where: { id: req.params.id },
          data: {
            name: m.name.trim(),
            price: m.price,
            allergens: m.allergens.trim(),
            photo: m.photo,
            available: m.available,
            enabled: m.enabled,
          },
        }),
      );
    } catch (e) {
      next(e);
    }
  });
}
