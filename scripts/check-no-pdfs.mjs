import { execFileSync } from "node:child_process";

const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
const pdfs = tracked.filter((path) => /\.pdf$/i.test(path));

if (pdfs.length) {
  console.error("PDF files must never be committed to IQRAA:");
  for (const path of pdfs) console.error(` - ${path}`);
  process.exit(1);
}

console.log("No tracked PDF files found.");
