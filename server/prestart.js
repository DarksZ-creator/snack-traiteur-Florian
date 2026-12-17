import { execFileSync } from "node:child_process";

// Only the hosted service owns deployment migrations. Local databases use db push.
if (process.env.RENDER === "true") {
  execFileSync(
    process.execPath,
    [process.env.npm_execpath, "run", "db:deploy"],
    {
      stdio: "inherit",
    },
  );
}
