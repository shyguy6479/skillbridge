import { checkResume } from './journey.mjs';

const charLimit = 80_000;
const pageLimit = 15;
const xmlLimit = 3 * 1024 * 1024;
const pdfDeadlineMs = 12_000;
const docPath = 'word/document.xml';
const wordNamespaces = [
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main'
];

function result(format, text = '', truncated = false, reason = '') {
  const cleaned = text.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
    .replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return { text: cleaned.slice(0, charLimit), format, truncated: truncated || cleaned.length > charLimit, reason };
}

async function extractPdf(file) {
  let pdfjs;
  try { pdfjs = await import('./vendor/pdf/pdf.mjs'); }
  catch { return result('pdf', '', false, 'PDF text reader is unavailable. Paste your résumé text to compare it.'); }
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf/pdf.worker.mjs', import.meta.url).href;

  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    useWasm: false,
    useSystemFonts: false,
    disableFontFace: true,
    disableRange: true,
    disableStream: true,
    disableAutoFetch: true,
    enableXfa: false,
    cMapUrl: new URL('./vendor/pdf/cmaps/', import.meta.url).href,
    cMapPacked: true,
    standardFontDataUrl: new URL('./vendor/pdf/standard_fonts/', import.meta.url).href,
    verbosity: 0
  });
  let timer;
  let protectedFile = false;
  let timedOut = false;
  task.onPassword = () => {
    protectedFile = true;
    void task.destroy().catch(() => {});
  };

  async function extract() {
    const pdf = await task.promise;
    const pages = [];
    let chars = 0;
    let i = 1;
    for (; i <= Math.min(pdf.numPages, pageLimit) && chars < charLimit; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const parts = [];
      for (const item of content.items) {
        if (typeof item.str !== 'string') continue;
        parts.push(item.str, item.hasEOL ? '\n' : ' ');
        chars += item.str.length + 1;
        if (chars >= charLimit) break;
      }
      pages.push(parts.join(''));
      page.cleanup();
    }
    const text = pages.join('\n\n');
    return result('pdf', text, i <= pdf.numPages || chars >= charLimit,
      text.trim() ? '' : 'No selectable text was found. Scanned or image-only PDFs need pasted text.');
  }

  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => { timedOut = true; reject(new Error('PDF time limit')); }, pdfDeadlineMs);
    });
    return await Promise.race([extract(), deadline]);
  } catch {
    const reason = protectedFile ? 'This PDF is password-protected. Paste its text or choose an unlocked copy.'
      : timedOut ? 'This PDF took too long to read. Paste its text to continue.'
      : 'Could not read text from this PDF. Paste its text to continue.';
    return result('pdf', '', false, reason);
  } finally {
    clearTimeout(timer);
    void task.destroy().catch(() => {});
  }
}

async function extractDocx(file) {
  try {
    const { unzipSync } = await import('./vendor/fflate.mjs');
    const bytes = new Uint8Array(await file.arrayBuffer());
    let selected = 0, oversized = false;
    const files = unzipSync(bytes, {
      filter(entry) {
        if (entry.name !== docPath) return false;
        selected++;
        if (selected > 1 || entry.originalSize > xmlLimit) {
          oversized ||= entry.originalSize > xmlLimit;
          return false;
        }
        return true;
      }
    });
    if (oversized || selected !== 1 || !files[docPath] || files[docPath].length > xmlLimit)
      return result('docx', '', false, 'Could not read this Word file safely. Paste its text to continue.');
    const xml = new TextDecoder('utf-8', { fatal: true }).decode(files[docPath]);
    if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml)) return result('docx', '', false, 'Could not read this Word file safely. Paste its text to continue.');
    if (typeof DOMParser !== 'function') return result('docx', '', false, 'This browser cannot read the Word document. Paste its text to continue.');
    const document = new DOMParser().parseFromString(xml, 'application/xml');
    if (document.getElementsByTagName('parsererror').length)
      return result('docx', '', false, 'Could not read this Word file. Paste its text to continue.');
    const namespace = wordNamespaces.find(ns => document.documentElement.namespaceURI === ns);
    if (!namespace) return result('docx', '', false, 'Could not find résumé text in this Word file.');
    const paragraphs = document.getElementsByTagNameNS(namespace, 'p');
    const lines = [];
    let count = 0;
    for (const paragraph of paragraphs) {
      const pieces = [];
      for (const element of paragraph.getElementsByTagNameNS(namespace, '*')) {
        let container = element.parentElement;
        while (container && !(container.namespaceURI === namespace && container.localName === 'p'))
          container = container.parentElement;
        if (container !== paragraph) continue;
        if (element.localName === 't') pieces.push(element.textContent || '');
        if (element.localName === 'tab') pieces.push('\t');
        if (element.localName === 'br' || element.localName === 'cr') pieces.push('\n');
      }
      const line = pieces.join('');
      if (line.trim()) lines.push(line);
      count += line.length + 1;
      if (count >= charLimit) break;
    }
    const text = lines.join('\n');
    return result('docx', text, count >= charLimit,
      text.trim() ? '' : 'No readable text was found. Paste your résumé text to compare it.');
  } catch {
    return result('docx', '', false, 'Could not read this Word document. Paste its text to continue.');
  }
}

/** Extract plain text locally. The caller should let the user review/edit before comparing. */
export async function readResume(file) {
  const format = file?.name?.split('.').pop().toLowerCase() || 'unknown';
  try {
    const error = await checkResume(file);
    if (error) return result(format, '', false, error);
    if (format === 'pdf') return await extractPdf(file);
    if (format === 'docx') return await extractDocx(file);
    if (format === 'txt') {
      const upTo = Math.min(file.size, charLimit * 4);
      const data = await file.slice(0, upTo).arrayBuffer();
      const text = new TextDecoder('utf-8', { fatal: true }).decode(data, { stream: upTo < file.size });
      return result('txt', text, upTo < file.size, text.trim() ? '' : 'This text file is empty. Paste your résumé text to continue.');
    }
    return result(format, '', false, 'Choose a supported résumé or paste your résumé text.');
  } catch {
    return result(format, '', false, 'This file could not be read. Paste your résumé text to continue.');
  }
}

