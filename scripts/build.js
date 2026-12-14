const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const { catalog } = require("../src/tools");
fs.writeFileSync(
  path.join(root, "catalog.json"),
  JSON.stringify(catalog, null, 2),
);
require("esbuild").buildSync({
  absWorkingDir: root,
  entryPoints: ["src/runtime/worker.js"],
  platform: "node",
  bundle: true,
  outfile: "dist/worker.js",
  minify: true,
  legalComments: "external",
  target: "node22",
});

require("esbuild").buildSync({
  absWorkingDir: root,
  entryPoints: ["webview/app.js"],
  platform: "browser",
  bundle: true,
  outfile: "webview/app.bundle.js",
  target: "chrome120",
});
