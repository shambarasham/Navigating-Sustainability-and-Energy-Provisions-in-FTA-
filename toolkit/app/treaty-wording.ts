import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import { readTreatyArticles } from "./read-treaty-articles.mjs";

GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

const treatyDocuments = {
  "20.-Environment-Chapter.pdf": { path: "cptpp-environment.pdf", firstPage: 1 },
  "MEEPA_-_Main_Agreement.pdf": { path: "meepa-main-agreement.pdf", firstPage: 72, lastPage: 84 },
  // WTI mirrors the published provisional text in a single PDF.
  "a-eu-fta-chapter-12-energy-resources.pdf": { path: "australia-eu-provisional.pdf", firstPage: 215, lastPage: 228 },
  "a-eu-fta-chapter-18-trade-sustainable-development.pdf": { path: "australia-eu-provisional.pdf", firstPage: 306, lastPage: 324 },
};

type TreatyDocument = { path: string; firstPage: number; lastPage?: number };
const chapters = new Map<string, Promise<Map<string, string>>>();
async function readChapter({ path, firstPage, lastPage }: TreatyDocument, chapter: string) {
  if (path === "meepa-main-agreement.pdf") {
    try {
      const response = await fetch("/treaty-documents/meepa-articles.json");
      if (response.ok) return new Map<string, string>(Object.entries(await response.json()));
    } catch {
      // The source PDF remains available if the prepared wording is unavailable.
    }
  }
  const response = await fetch(`/treaty-documents/${path}`);
  if (!response.ok) throw new Error(`Treaty PDF request failed (${response.status})`);
  const loading = getDocument({
    data: new Uint8Array(await response.arrayBuffer()),
    enableXfa: false,
  });
  try {
    return await readTreatyArticles(await loading.promise, { firstPage, lastPage, chapter });
  } finally {
    await loading.destroy();
  }
}

export async function getTreatyWording(sourceUrl: string, article: string) {
  const filename = new URL(sourceUrl).pathname.split("/").at(-1);
  const document = filename ? (treatyDocuments as Record<string, TreatyDocument | undefined>)[filename] : undefined;
  if (!filename || !document) throw new Error("Unknown treaty document");

  let pending = chapters.get(filename);
  if (!pending) {
    pending = readChapter(document, article.split(".")[0]).catch((error: unknown) => {
      chapters.delete(filename);
      throw error;
    });
    chapters.set(filename, pending);
  }

  const text = (await pending).get(article);
  if (!text) throw new Error("Article heading was not found in the treaty PDF");
  return text;
}
