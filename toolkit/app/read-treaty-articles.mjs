const articleHeading = /^article\s+(\d+\.\d+)(?:\s*:\s*.+)?$/i;
const nextSection = /^(?:annex\s+\d+-[a-z](?:\s*:\s*.+)?|chapter\s+\d+)$/i;

/** @param {import("pdfjs-dist").PDFDocumentProxy} pdf
 * @param {{ firstPage: number, lastPage?: number, chapter: string }} options
 */
export async function readTreatyArticles(pdf, { firstPage, lastPage, chapter }) {
  const texts = new Map();
  let currentArticle = "";
  let lines = [];

  function storeArticle() {
    if (currentArticle && lines.length > 1) texts.set(currentArticle, lines.join("\n").trim());
  }

  function readLine(line) {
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
}
