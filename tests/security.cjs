const { execFileSync, spawn } = require("node:child_process"),
  assert = require("node:assert/strict");
const docker = (...args) =>
  execFileSync("docker", args, { encoding: "utf8" }).trim();
const password = require("crypto").randomBytes(20).toString("hex");
const id = docker(
  "run",
  "--rm",
  "-d",
  "-p",
  "127.0.0.1::5432",
  "-e",
  "POSTGRES_PASSWORD=" + password,
  "postgres:18",
);
let server;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  try {
    const port = docker("port", id, "5432/tcp").split(":").pop();
    const env = {
      ...process.env,
      DATABASE_URL:
        "postgresql://postgres:" +
        password +
        "@127.0.0.1:" +
        port +
        "/postgres",
      PORT: "3028",
      ADMIN_PASSWORD: password,
      NODE_OPTIONS:
        "--require=" + JSON.stringify(process.cwd() + "/tests/fake-time.cjs"),
    };
    for (let i = 0; i < 30; i++) {
      try {
        docker("exec", id, "pg_isready", "-U", "postgres");
        break;
      } catch {
        if (i === 29) throw Error("PostgreSQL indisponible");
        await wait(1000);
      }
    }
    execFileSync(
      process.execPath,
      ["node_modules/prisma/build/index.js", "migrate", "deploy"],
      { env, stdio: "inherit" },
    );
    execFileSync(process.execPath, ["prisma/seed.js"], {
      env,
      stdio: "inherit",
    });
    server = spawn(process.execPath, ["server/index.js"], {
      env,
      stdio: "inherit",
    });
    for (let i = 0; i < 40; i++) {
      try {
        const response = await fetch("http://127.0.0.1:3028/api/meals");
        if (response.ok) break;
      } catch {}
      if (i === 39) throw Error("Le serveur de test ne démarre pas");
      await wait(500);
    }
    const base = "http://127.0.0.1:3028";
    async function req(path, opts = {}) {
      return fetch(base + path, {
        ...opts,
        headers: { "Content-Type": "application/json", ...opts.headers },
      });
    }
    const meals = await (await req("/api/meals")).json();
    assert.equal((await req("/api/orders")).status, 401);
    assert.equal(
      (await req("/api/meals", { method: "POST", body: "{}" })).status,
      401,
    );
    assert.equal(
      (
        await req("/api/login", {
          method: "POST",
          headers: { Origin: "https://example.org" },
          body: JSON.stringify({ password }),
        })
      ).status,
      403,
    );
    let login = await req("/api/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie").split(";")[0];
    const m = meals.find((x) => x.available);
    const data = {
      name: "Test",
      phone: "0600000000",
      pickupTime: "12:00",
      items: [
        { id: m.id, quantity: 2, price: m.price, grain: false, piment: false },
      ],
    };
    let bad = await req("/api/orders", {
      method: "POST",
      body: JSON.stringify({ ...data, pickupTime: "25:00" }),
    });
    assert.equal(bad.status, 400);
    let placed = await req("/api/orders", {
      method: "POST",
      body: JSON.stringify(data),
    });
    assert.equal(placed.status, 201);
    let order = await placed.json();
    assert.equal(order.total, m.price * 2);
    assert.equal(order.pickupTime, "12:00");
    assert.equal(
      (await req("/api/my-orders/" + order.accessToken)).status,
      404,
    );
    assert.equal((await req("/api/my-orders")).status, 404);
    let tracking = await req("/api/my-orders", {
      headers: { "X-Order-Token": order.accessToken },
    });
    assert.equal(tracking.status, 200);
    let found = await tracking.json();
    assert.equal(found.id, order.id);
    assert.equal(found.accessToken, undefined);
    let rejected = await req("/api/orders/" + order.id + "/status", {
      method: "PUT",
      headers: { Cookie: cookie },
      body: JSON.stringify({ status: "rejected", message: "Complet" }),
    });
    assert.equal(rejected.status, 200);
    assert.equal(
      (
        await (
          await req("/api/my-orders", {
            headers: { "X-Order-Token": order.accessToken },
          })
        ).json()
      ).message,
      "Complet",
    );
    for (let i = 0; i < 58; i++)
      await req("/api/my-orders", { headers: { "X-Order-Token": "invalid" } });
    assert.equal(
      (await req("/api/my-orders", { headers: { "X-Order-Token": "invalid" } }))
        .status,
      429,
    );
    for (let i = 0; i < 8; i++)
      await req("/api/orders", { method: "POST", body: "{}" });
    assert.equal(
      (await req("/api/orders", { method: "POST", body: "{}" })).status,
      429,
    );
    const { Client } = require("pg");
    const sql = new Client({ connectionString: env.DATABASE_URL });
    await sql.connect();
    await sql.query('UPDATE "Order" SET "createdAt" = $1 WHERE id = $2', [
      new Date("2026-11-01T00:00:00Z"),
      order.id,
    ]);
    await sql.end();
    const { PrismaClient } = require("@prisma/client"),
      { PrismaPg } = require("@prisma/adapter-pg");
    const db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
    });
    const { anonymizeExpiredOrders } = await import("../server/retention.js");
    await anonymizeExpiredOrders(db, new Date("2026-12-17T06:30:00Z"));
    const cleaned = await db.order.findUnique({
      where: { id: order.id },
      include: { items: true },
    });
    assert.equal(cleaned.name, "Anonymisé");
    assert.equal(cleaned.phone, "");
    assert.equal(cleaned.message, "");
    assert.equal(cleaned.accessToken, null);
    assert.equal(cleaned.items.length, 1);
    await db.$disconnect();
    console.log("Tests API, parcours, limites et anonymisation OK");
  } finally {
    server?.kill();
    docker("stop", id);
  }
})().catch((e) => {
  console.error(e.message.replaceAll(password, "[secret]"));
  process.exitCode = 1;
});
