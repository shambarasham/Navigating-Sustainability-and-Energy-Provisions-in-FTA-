import { execFile } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readTreatyArticles } from "../app/read-treaty-articles.mjs";

const clauses = JSON.parse(await readFile(new URL("../data/clauses.json", import.meta.url), "utf8"))
  .filter(({ agreement }) => agreement === "MEEPA");
const source = new URL(clauses[0].sourceUrl);
source.hash = "";
const officialEftaCopy = "https://www.efta.int/sites/default/files/uploads/2025-06/EFTA-MY%20FTA%20-%20Main%20Agreement.pdf";

function download(url) {
  return promisify(execFile)("curl", [
    "--fail", "--silent", "--show-error", "--location", "--max-time", "30", "--retry", "2", url,
  ], { encoding: "buffer", maxBuffer: 2 * 1024 * 1024 });
}

const { stdout } = await download(source.href).catch(() => {
  console.warn("MITI treaty PDF unavailable during build. Checking the official EFTA copy.");
  return download(officialEftaCopy);
});
const loading = getDocument({ data: new Uint8Array(stdout), enableXfa: false });
try {
  const articles = await readTreatyArticles(await loading.promise, { firstPage: 72, lastPage: 84, chapter: "12" });
  const expected = clauses.map(({ article }) => article);
  if (articles.size !== expected.length || expected.some((article) => !articles.has(article))) {
    throw new Error("Prepared MEEPA wording does not cover the complete clause bank");
  }
  const directory = new URL("../public/treaty-documents/", import.meta.url);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL("meepa-articles.json", directory), JSON.stringify(Object.fromEntries(articles)));
  console.log(`Prepared inline wording for ${articles.size} MEEPA articles.`);
} finally {
  await loading.destroy();
}
