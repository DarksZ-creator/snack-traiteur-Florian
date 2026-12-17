// Disponibilité globale des accompagnements.
export function registerRoutes(app, { db, guard, rateLimit }) {
  app.get("/api/settings", async (req, res, next) => {
    try {
      res.json(
        await db.settings.upsert({
          where: { id: "global" },
          create: {},
          update: {},
        }),
      );
    } catch (e) {
      next(e);
    }
  });
  app.put("/api/settings", guard, async (req, res, next) => {
    try {
      if (
        typeof req.body.piment !== "boolean" ||
        typeof req.body.grain !== "boolean"
      )
        return res.sendStatus(400);
      res.json(
        await db.settings.upsert({
          where: { id: "global" },
          create: { piment: req.body.piment, grain: req.body.grain },
          update: { piment: req.body.piment, grain: req.body.grain },
        }),
      );
    } catch (e) {
      next(e);
    }
  });
  // Les jetons restent dans les en-têtes et ne figurent plus dans les URL.
}
