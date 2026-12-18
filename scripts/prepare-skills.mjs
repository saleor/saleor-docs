import { copyFile, mkdir, readdir, unlink } from "node:fs/promises";
import path from "node:path";

const destination = "public/.well-known/agent-skills";
await mkdir(destination, { recursive: true });
const skills = (await readdir("skills", { withFileTypes: true })).filter((entry) =>
  entry.isDirectory(),
);
const current = new Set(skills.map((entry) => `${entry.name}.txt`));
for (const file of await readdir(destination)) {
  if (file.endsWith(".txt") && !current.has(file)) await unlink(path.join(destination, file));
}
for (const entry of skills) {
  await copyFile(
    path.join("skills", entry.name, "SKILL.md"),
    path.join(destination, `${entry.name}.txt`),
  );
}
