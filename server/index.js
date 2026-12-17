import "dotenv/config";
import helmet from "helmet";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import express from "express";
import crypto from "node:crypto";
import { anonymizeExpiredOrders } from "./retention.js";
import { registerRoutes as registerSettings } from "./routes/settings.js";
import { registerRoutes as registerMeals } from "./routes/meals.js";
import { registerRoutes as registerOrders } from "./routes/orders.js";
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
const runRetention = () =>
  anonymizeExpiredOrders(db).catch(() =>
    console.error("Échec de l’anonymisation des commandes"),
  );
runRetention();
const retentionTimer = setInterval(runRetention, 6 * 60 * 60 * 1000);
retentionTimer.unref();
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
app.get("/responsable", (req, res) =>
  res.sendFile(fileURLToPath(new URL("../dist/index.html", import.meta.url))),
);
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
// Limites par adresse IP et par instance, avec expiration des compteurs.
const requestLimits = new Map();
function rateLimit(scope, maximum, windowMs) {
  return (req, res, next) => {
    const now = Date.now(),
      key = scope + ":" + req.ip;
    let state = requestLimits.get(key);
    if (!state || state.expires <= now)
      state = { count: 0, expires: now + windowMs };
    state.count++;
    requestLimits.set(key, state);
    if (state.count > maximum) {
      res.set("Retry-After", String(Math.ceil((state.expires - now) / 1000)));
      return res
        .status(429)
        .json({ error: "Trop de requêtes. Réessayez plus tard." });
    }
    next();
  };
}
const cleanupLimits = setInterval(() => {
  const now = Date.now();
  for (const [key, value] of requestLimits)
    if (value.expires <= now) requestLimits.delete(key);
  for (const [key, value] of attempts)
    if (value.until <= now) attempts.delete(key);
  for (const [key, value] of sessions) if (value <= now) sessions.delete(key);
}, 60000);
cleanupLimits.unref();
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
  a.count++;
  attempts.set(ip, a);
  const received = await digest(req.body.password);
  if (!crypto.timingSafeEqual(received, expected)) {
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
app.get("/api/session", guard, (req, res) => res.json({ ok: true }));
// Les routes partagent la base et les protections définies ci-dessus.
registerSettings(app, { db, guard, rateLimit });
registerMeals(app, { db, guard, rateLimit });
registerOrders(app, { db, guard, rateLimit });
app.use((err, req, res, next) => {
  if (err.status === 400 || err.status === 413)
    return res
      .status(err.status)
      .json({ error: "Données invalides ou trop volumineuses" });
  console.error(err.message);
  res.status(500).json({ error: "Le service est momentanément indisponible" });
});
app.listen(
  process.env.PORT || 3000,
  onRender ? "0.0.0.0" : process.env.HOST || "127.0.0.1",
  () => console.log("Serveur démarré"),
);
