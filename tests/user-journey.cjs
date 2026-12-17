const { execFileSync, spawn } = require("node:child_process");
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");

const docker = (...args) =>
  execFileSync("docker", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
const password = randomBytes(24).toString("hex");
let container, server, browser;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  try {
    container = docker(
      "run",
      "--rm",
      "-d",
      "-p",
      "127.0.0.1::5432",
      "-e",
      "POSTGRES_PASSWORD=" + password,
      "postgres:18",
    );
    const port = docker("port", container, "5432/tcp").split(":").pop();
    const env = {
      ...process.env,
      DATABASE_URL:
        "postgresql://postgres:" +
        password +
        "@127.0.0.1:" +
        port +
        "/postgres",
      PORT: "3029",
      ADMIN_PASSWORD: password,
      NODE_OPTIONS:
        "--require=" + JSON.stringify(process.cwd() + "/tests/fake-time.cjs"),
    };
    for (let i = 0; i < 30; i++) {
      try {
        docker("exec", container, "pg_isready", "-U", "postgres");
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
        const response = await fetch("http://127.0.0.1:3029/api/meals");
        if (response.ok) break;
      } catch {}
      if (i === 39) throw Error("Le serveur de test ne démarre pas");
      await wait(500);
    }
    browser = await chromium.launch({ headless: true });
    const client = await browser.newPage({
      viewport: { width: 320, height: 700 },
      locale: "fr-FR",
    });
    const owner = await browser.newPage({
      viewport: { width: 390, height: 844 },
      locale: "fr-FR",
    });
    await client.clock.install({ time: new Date("2026-12-17T06:30:00Z") });
    await client.goto("http://127.0.0.1:3029/", {
      waitUntil: "domcontentloaded",
    });
    await client.getByRole("heading", { name: "Cari poulet" }).waitFor();
    assert.equal(await client.getByText("Espace responsable").count(), 0);
    assert.equal(
      await client.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    const dish = client.locator(".dish").filter({ hasText: "Cari poulet" });
    await dish.getByRole("button", { name: "Ajouter Cari poulet" }).click();
    await client.getByRole("button", { name: /Voir le panier/ }).click();
    await client.getByLabel("Heure souhaitée pour le repas").fill("12:15");
    await client.getByLabel("Prénom").fill("Sarah");
    await client.getByLabel("Téléphone").fill("0600000000");
    await client.getByLabel("Grain", { exact: true }).check();
    await client.getByRole("button", { name: "Envoyer ma commande" }).click();
    await client.getByRole("heading", { name: "Commande envoyée" }).waitFor();
    assert.match(await client.locator(".receipt").innerText(), /12:15/);
    await client.getByRole("button", { name: "Retour à la carte" }).click();
    await client.getByRole("button", { name: "Mes commandes" }).click();
    await client.getByText("En attente", { exact: true }).waitFor();
    await owner.goto("http://127.0.0.1:3029/responsable");
    await owner.getByLabel("Mot de passe").fill(password);
    await owner.getByRole("button", { name: "Se connecter" }).click();
    const ticket = owner.locator(".ticket").filter({ hasText: "Sarah" });
    await ticket.getByText("Heure souhaitée · 12:15").waitFor();
    assert.match(await ticket.innerText(), /avec grain/);
    await ticket.getByRole("button", { name: "Valider" }).click();
    await ticket.getByText("Statut · Validée").waitFor();
    await client.getByRole("button", { name: "Actualiser" }).click();
    await client.getByText("Validée", { exact: true }).waitFor();
    await client
      .getByRole("button", { name: "Retour à la carte", exact: true })
      .click();
    await client
      .locator(".dish")
      .filter({ hasText: "Cari poulet" })
      .getByRole("button", { name: "Ajouter Cari poulet" })
      .click();
    await client.getByRole("button", { name: /Voir le panier/ }).click();
    await client.getByLabel("Heure souhaitée pour le repas").fill("12:30");
    await client.getByLabel("Prénom").fill("Michel");
    await client.getByLabel("Téléphone").fill("0600000001");
    await client.getByRole("button", { name: "Envoyer ma commande" }).click();
    await client.getByRole("heading", { name: "Commande envoyée" }).waitFor();
    await owner.getByRole("button", { name: "Repas", exact: true }).click();
    await owner.getByRole("button", { name: "Commandes", exact: true }).click();
    const refused = owner.locator(".ticket").filter({ hasText: "Michel" });
    await refused.getByLabel("Message en cas de refus").fill("Complet");
    await refused.getByRole("button", { name: "Refuser" }).click();
    await refused.getByText("Statut · Refusée").waitFor();
    await client
      .getByRole("button", { name: "Retour à la carte", exact: true })
      .click();
    await client.getByRole("button", { name: "Mes commandes" }).click();
    const clientRefused = client
      .locator(".ticket")
      .filter({ hasText: "Refusée" });
    await clientRefused.getByText("Complet").waitFor();
    await owner.getByRole("button", { name: "Repas", exact: true }).click();
    await owner.getByLabel("Rechercher un repas").fill("rougail");
    assert.equal(await owner.locator(".manage").count(), 1);
    const meal = owner.locator(".manage").filter({ hasText: "Rougail" });
    await meal.getByRole("switch", { name: /Disponible/ }).click();
    await meal.getByText("Épuisé").waitFor();
    console.log("Parcours client et responsable vérifiés dans Chromium.");
  } finally {
    await browser?.close();
    if (server) {
      server.kill();
      await new Promise((resolve) => server.once("exit", resolve));
    }
    if (container) docker("stop", container);
  }
}
main().catch((error) => {
  console.error(error.message.replaceAll(password, "[secret]"));
  process.exitCode = 1;
});
