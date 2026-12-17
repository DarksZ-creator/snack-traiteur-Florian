import "dotenv/config";
import helmet from "helmet";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import express from "express";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

if (!process.env.DATABASE_URL || !process.env.ADMIN_PASSWORD)
  throw new Error("DATABASE_URL et ADMIN_PASSWORD sont requis");
const app = express();
// Render termine la connexion HTTPS avant de transmettre la requête.
const onRender = process.env.RENDER === "true";
if (onRender) app.set("trust proxy", 1);
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
const sessions = new Map(),
  attempts = new Map();
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "upgrade-insecure-requests":
          onRender || process.env.NODE_ENV === "production" ? [] : null,
      },
    },
  }),
);
app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
app.get("/responsable", (req,res) => res.sendFile(fileURLToPath(new URL("../dist/index.html", import.meta.url))));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use(express.json({ limit: "2mb" }));
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  res.set("Referrer-Policy", "no-referrer");
  if (
    ["POST", "PUT", "DELETE"].includes(req.method) &&
    req.get("origin") &&
    req.get("origin") !== `${req.protocol}://${req.get("host")}` &&
    req.get("origin") !== process.env.FRONTEND_ORIGIN
  )
    return res.status(403).json({ error: "Origine non autorisée" });
  next();
});
const guard = (req, res, next) => {
  const token = req.headers.cookie
    ?.split("; ")
    .find((x) => x.startsWith("session="))
    ?.slice(8);
  const expires = sessions.get(token);
  if (!expires || expires < Date.now()) {
    sessions.delete(token);
    return res
      .status(401)
      .json({ error: "Connectez-vous pour accéder à la gestion" });
  }
  next();
};
const salt = crypto.randomBytes(16);
const digest = (password) =>
  promisify(crypto.argon2)("argon2id", {
    message: password,
    nonce: salt,
    parallelism: 1,
    tagLength: 32,
    memory: 65536,
    passes: 3,
  });
const expected = await digest(process.env.ADMIN_PASSWORD);
delete process.env.ADMIN_PASSWORD;
app.post("/api/login", async (req, res) => {
  if (typeof req.body?.password !== "string" || req.body.password.length > 512)
    return res.sendStatus(400);
  const ip = req.ip,
    a = attempts.get(ip) || { count: 0, until: Date.now() + 600000 };
  if (a.until < Date.now()) {
    a.count = 0;
    a.until = Date.now() + 600000;
  }
  if (a.count >= 5)
    return res
      .status(429)
      .json({ error: "Trop de tentatives. Réessayez plus tard." });
  const received = await digest(req.body.password);
  if (!crypto.timingSafeEqual(received, expected)) {
    a.count++;
    attempts.set(ip, a);
    return res.status(401).json({ error: "Mot de passe incorrect" });
  }
  attempts.delete(ip);
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, Date.now() + 8 * 3600000);
  res.setHeader(
    "Set-Cookie",
    `session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${onRender || process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
  );
  res.json({ ok: true });
});
app.get("/api/session", guard, (req,res)=>res.json({ok:true}));
app.get("/api/settings", async (req,res,next)=>{try { res.json(await db.settings.upsert({where:{id:"global"},create:{},update:{}})); } catch(e){next(e)}});
app.put("/api/settings", guard, async (req,res,next)=>{try {if(typeof req.body.piment!=="boolean"||typeof req.body.grain!=="boolean")return res.sendStatus(400);res.json(await db.settings.upsert({where:{id:"global"},create:{piment:req.body.piment,grain:req.body.grain},update:{piment:req.body.piment,grain:req.body.grain}}));}catch(e){next(e)}});
app.get("/api/my-orders/:token", async (req,res,next)=>{try {const order=await db.order.findFirst({where:{accessToken:req.params.token},include:{items:true}});if(!order)return res.sendStatus(404);res.json(order)}catch(e){next(e)}});
app.put("/api/orders/:id/status", guard, async (req,res,next)=>{try {const {status,message}=req.body;if(!["accepted","rejected"].includes(status)||typeof message!=="string"||message.length>500)return res.sendStatus(400);res.json(await db.order.update({where:{id:req.params.id},data:{status,message:status==="rejected"?message.trim():""}}))}catch(e){next(e)}});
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
    res
      .status(201)
      .json(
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
app.post("/api/orders", async (req, res, next) => {
  try {
    const { name, phone, pickupTime, items } = req.body || {};
    if (
      typeof pickupTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(pickupTime) ||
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
      return res
        .status(400)
        .json({
          error: "Les commandes sont ouvertes de 9 h à 11 h et de 17 h à 19 h",
        });
    const order = await db.$transaction(async (tx) => {
      const meals = await tx.meal.findMany({
        where: { id: { in: items.map((x) => x.id) } },
      });
      if (meals.length !== items.length || meals.some((x) => !x.available || !x.enabled))
        throw new Error("INDISPONIBLE");
      if (
        items.some(
          (x) =>
            x.price !== undefined &&
            x.price !== meals.find((m) => m.id === x.id).price,
        )
      )
        throw Error("PRIX");
      const settings=await tx.settings.upsert({where:{id:"global"},create:{},update:{}});
      if(items.some(x=>(x.piment && !settings.piment)||(x.grain && !settings.grain))) throw Error("PIMENT");
      const lines = items.map((x) => {
        const meal = meals.find((m) => m.id === x.id);
        return { name: meal.name, price: meal.price, quantity: x.quantity, piment: x.piment === true, grain: x.grain === true };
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
    if (e.message === "PIMENT") return res.status(409).json({error:"Le grain ou le piment est désormais indisponible."});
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
});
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
app.use((err, req, res, next) => {
  if (err.status === 400 || err.status === 413)
    return res
      .status(err.status)
      .json({ error: "Données invalides ou trop volumineuses" });
  console.error(err.message);
  res.status(500).json({ error: "Le service est momentanément indisponible" });
});
app.listen(process.env.PORT || 3000, onRender ? "0.0.0.0" : process.env.HOST || "127.0.0.1", () =>
  console.log("Serveur démarré"),
);


