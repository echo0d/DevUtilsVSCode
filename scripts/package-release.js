const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const manifest = require(path.join(root, "package.json"));
const targets = ["universal", "darwin-arm64", "darwin-x64", "win32-x64", "win32-arm64", "linux-x64", "linux-arm64"];
const output = path.join(root, "release");
const vscePackage = require.resolve("@vscode/vsce/package.json");
const vsce = path.resolve(path.dirname(vscePackage), require(vscePackage).bin.vsce);

function run(nodeArguments) {
  const result = spawnSync(process.execPath, nodeArguments, { cwd: root, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}

const tag = process.env.RELEASE_TAG;
if (tag && tag !== "v" + manifest.version) {
  throw new Error(`版本标签 ${tag} 与 package.json 的 v${manifest.version} 不一致`);
}

fs.mkdirSync(output, { recursive: true });
run([path.join(__dirname, "build.js")]);
const checksums = [];
for (const target of targets) {
  const filename = `${manifest.name}-${manifest.version}-${target}.vsix`;
  const destination = path.join(output, filename);
  const packageArguments = [vsce, "package", "--no-dependencies", "--allow-missing-repository", "--out", destination];
  if (target !== "universal") packageArguments.push("--target", target);
  run(packageArguments);
  const hash = crypto.createHash("sha256").update(fs.readFileSync(destination)).digest("hex");
  checksums.push(`${hash}  ${filename}`);
}
fs.writeFileSync(path.join(output, "SHA256SUMS.txt"), checksums.join("\n") + "\n");
console.log(`已生成 ${targets.length} 个 VSIX，输出目录为 ${output}`);
