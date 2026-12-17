// Suivi, décisions du responsable et création des commandes.
export function registerRoutes(app, { db, guard, rateLimit }) {
  app.get(
    "/api/my-orders",
    rateLimit("tracking", 60, 60000),
    async (req, res, next) => {
      try {
        const token = req.get("X-Order-Token");
        if (
          typeof token !== "string" ||
          !/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/i.test(token)
        )
          return res.sendStatus(404);
        const order = await db.order.findFirst({
          where: { accessToken: token },
          include: { items: true },
        });
        if (!order) return res.sendStatus(404);
        const { accessToken, ...safe } = order;
        res.json(safe);
      } catch (e) {
        next(e);
      }
    },
  );
  app.put("/api/orders/:id/status", guard, async (req, res, next) => {
    try {
      const { status, message } = req.body;
      if (
        !["accepted", "rejected"].includes(status) ||
        typeof message !== "string" ||
        message.length > 500
      )
        return res.sendStatus(400);
      res.json(
        await db.order.update({
          where: { id: req.params.id },
          data: {
            status,
            message: status === "rejected" ? message.trim() : "",
          },
        }),
      );
    } catch (e) {
      next(e);
    }
  });
  app.post(
    "/api/orders",
    rateLimit("orders", 10, 60000),
    async (req, res, next) => {
      try {
        const { name, phone, pickupTime, items } = req.body || {};
        if (
          typeof pickupTime !== "string" ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(pickupTime) ||
          typeof name !== "string" ||
          !name.trim() ||
          name.length > 60 ||
          typeof phone !== "string" ||
          !/^\+?[\d .-]+$/.test(phone) ||
          phone.replace(/\D/g, "").length < 6 ||
          phone.length > 30 ||
          !Array.isArray(items) ||
          !items.length ||
          items.length > 50 ||
          items.some(
            (x) =>
              !x ||
              typeof x.id !== "string" ||
              !Number.isInteger(x.quantity) ||
              x.quantity < 1 ||
              x.quantity > 50,
          ) ||
          new Set(items.map((x) => x.id)).size !== items.length
        )
          return res
            .status(400)
            .json({ error: "Vérifiez votre panier et vos coordonnées" });
        const time = new Intl.DateTimeFormat("fr-FR", {
          timeZone: "Indian/Reunion",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        }).format(new Date());
        const [h, m] = time.split(":").map(Number);
        const minutes = h * 60 + m;
        if (!(
          (minutes >= 540 && minutes < 660) ||
          (minutes >= 1020 && minutes < 1140)
        ))
          return res.status(400).json({
            error:
              "Les commandes sont ouvertes de 9 h à 11 h et de 17 h à 19 h",
          });
        // Prix et disponibilité sont vérifiés dans la même transaction.
      const order = await db.$transaction(async (tx) => {
          const meals = await tx.meal.findMany({
            where: { id: { in: items.map((x) => x.id) } },
          });
          if (
            meals.length !== items.length ||
            meals.some((x) => !x.available || !x.enabled)
          )
            throw new Error("INDISPONIBLE");
          if (
            items.some(
              (x) =>
                x.price !== undefined &&
                x.price !== meals.find((m) => m.id === x.id).price,
            )
          )
            throw Error("PRIX");
          const settings = await tx.settings.upsert({
            where: { id: "global" },
            create: {},
            update: {},
          });
          if (
            items.some(
              (x) =>
                (x.piment && !settings.piment) || (x.grain && !settings.grain),
            )
          )
            throw Error("PIMENT");
          const lines = items.map((x) => {
            const meal = meals.find((m) => m.id === x.id);
            return {
              name: meal.name,
              price: meal.price,
              quantity: x.quantity,
              piment: x.piment === true,
              grain: x.grain === true,
            };
          });
          return tx.order.create({
            include: { items: true },
            data: {
              name: name.trim(),
              phone: phone.trim(),
              pickupTime,
              total: lines.reduce((s, x) => s + x.price * x.quantity, 0),
              items: { create: lines },
            },
          });
        });
        res.status(201).json(order);
      } catch (e) {
        if (e.message === "PIMENT")
          return res
            .status(409)
            .json({
              error: "Le grain ou le piment est désormais indisponible.",
            });
        if (e.message === "PRIX")
          return res
            .status(409)
            .json({ error: "Le prix a changé. Vérifiez le nouveau total." });
        if (e.message === "INDISPONIBLE")
          return res
            .status(409)
            .json({ error: "Un repas est indisponible. Actualisez la carte." });
        next(e);
      }
    },
  );
  app.get("/api/orders", guard, async (req, res, next) => {
    try {
      const date = new Date();
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Indian/Reunion",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(date);
      const start = new Date(parts + "T00:00:00+04:00");
      res.json(
        await db.order.findMany({
          where: {
            createdAt: { gte: start, lt: new Date(start.getTime() + 86400000) },
          },
          include: { items: true },
          orderBy: { createdAt: "desc" },
        }),
      );
    } catch (e) {
      next(e);
    }
  });
}
