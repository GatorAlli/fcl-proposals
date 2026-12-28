/* eslint-disable @typescript-eslint/no-require-imports */
const { existsSync } = require("node:fs");
const { createServer } = require("node:http");
const { join } = require("node:path");

const activeServer = join(__dirname, ".cpanel-deploy/current/server.js");
if (existsSync(activeServer)) {
  require(activeServer);
} else {
  const next = require("next");
  process.chdir(__dirname);
  const app = next({ dev: false });
  const handle = app.getRequestHandler();

  app
    .prepare()
    .then(() => {
      createServer((req, res) => handle(req, res)).listen(
        process.env.PORT || 3000,
      );
    })
    .catch((error) => {
      console.error("Failed to start the application:", error);
      process.exit(1);
    });
}
