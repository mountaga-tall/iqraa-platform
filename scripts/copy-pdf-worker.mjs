import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const workerPath = require.resolve("pdfjs-dist/legacy/build/pdf.worker.min.mjs");
mkdirSync("public", { recursive: true });
copyFileSync(workerPath, "public/pdf.worker.min.mjs");
console.log("[IQRAA] PDF.js worker copied to public/pdf.worker.min.mjs");
