import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";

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
const articleHeading = /^article\s+(\d+\.\d+)(?:\s*:\s*.+)?$/i;
const nextSection = /^(?:annex\s+\d+-[a-z](?:\s*:\s*.+)?|chapter\s+\d+)$/i;

async function readChapter({ path, firstPage, lastPage }: TreatyDocument, chapter: string) {
  // Fetch the small source PDF in one request so extraction does not rely on
  // the upstream host handling PDF.js range requests consistently.
  const response = await fetch(`/treaty-documents/${path}`);
  if (!response.ok) throw new Error(`Treaty PDF request failed (${response.status})`);
  const loading = getDocument({
    data: new Uint8Array(await response.arrayBuffer()),
    enableXfa: false,
  });
  try {
    const pdf = await loading.promise;
    const texts = new Map<string, string>();
    let currentArticle = "";
    let lines: string[] = [];

    function storeArticle() {
      if (currentArticle && lines.length > 1) texts.set(currentArticle, lines.join("\n").trim());
    }

    function readLine(line: string) {
      const clean = line.trim().replace(/\s+/g, " ");
      const heading = clean.match(articleHeading);
      if (heading?.[1].startsWith(`${chapter}.`)) {
        storeArticle();
        currentArticle = heading[1];
        lines = [clean];
      } else if (currentArticle && nextSection.test(clean)) {
        return false;
      } else if (currentArticle && clean) {
        lines.push(clean);
      }
      return true;
    }

    pages:
    for (let pageNumber = firstPage; pageNumber <= Math.min(lastPage ?? pdf.numPages, pdf.numPages); pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageHeight = page.getViewport({ scale: 1 }).height;
      let line = "";
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const text = item.str;
        const y = item.transform[5];
        if ((y < 55 || y > pageHeight - 45) && /^\s*(?:\d+-)?\d+\s*$/.test(text)) continue;
        line += text;
        if (!item.hasEOL) continue;

        if (!readLine(line)) break pages;
        line = "";
      }
      if (!readLine(line)) break;
    }

    storeArticle();
    return texts;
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
