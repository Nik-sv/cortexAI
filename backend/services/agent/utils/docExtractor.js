import fs from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
import axios from "axios";
import { PDFParse } from "pdf-parse";

function decodeXmlEntities(text) {
  return String(text || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * Extracts word/document.xml from a DOCX ZIP buffer using Central Directory records
 * so entries with data-descriptor flags (bit 3) are handled reliably.
 */
export function extractTextFromDocxBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) {
    throw new Error("Invalid DOCX buffer");
  }

  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minOffset; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("DOCX archive end-of-central-directory not found");
  }

  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  let cursor = cdOffset;
  const cdEnd = cdOffset + cdSize;

  while (cursor + 46 <= cdEnd && cursor + 46 <= buffer.length) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) break;
    const compression = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const nameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);
    const entryName = buffer.toString("utf8", cursor + 46, cursor + 46 + nameLen);

    if (entryName === "word/document.xml") {
      if (buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
        throw new Error("Invalid DOCX local file header");
      }
      const localNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
      const xmlBuffer =
        compression === 0
          ? compressed
          : compression === 8
          ? zlib.inflateRawSync(compressed)
          : null;
      if (!xmlBuffer) {
        throw new Error(`Unsupported DOCX compression method: ${compression}`);
      }
      const xml = xmlBuffer.toString("utf8");
      const withParagraphBreaks = xml
        .replace(/<\/w:p>/g, "\n")
        .replace(/<w:tab\/>/g, "\t")
        .replace(/<w:br[^>]*\/>/g, "\n")
        .replace(/<[^>]+>/g, "");
      return decodeXmlEntities(withParagraphBreaks)
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    }

    cursor += 46 + nameLen + extraLen + commentLen;
  }

  throw new Error("word/document.xml not found inside DOCX");
}

export async function extractTextFromFile({ filePath, buffer, originalname = "", mimetype = "" }) {
  const fileBuffer = buffer || (filePath ? await fs.readFile(filePath) : null);
  if (!fileBuffer) {
    throw new Error("No file buffer or path provided");
  }

  const ext = path.extname(originalname || filePath || "").toLowerCase();
  if (mimetype === "application/pdf" || ext === ".pdf") {
    const pdf = new PDFParse({ data: fileBuffer });
    const parsed = await pdf.getText();
    return String(parsed?.text || "").trim();
  }

  if (
    ext === ".docx" ||
    mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return extractTextFromDocxBuffer(fileBuffer);
  }

  return fileBuffer.toString("utf8").trim();
}

export function stripHtmlToText(html = "") {
  const titleMatch = String(html).match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeXmlEntities(titleMatch[1].replace(/<[^>]+>/g, "")).trim() : "";

  const cleaned = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|br)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { title, text: decodeXmlEntities(cleaned) };
}

function extractSameOriginLinks(html, baseUrl) {
  const base = new URL(baseUrl);
  const links = new Set();
  const hrefRegex = /href=["']([^"'#]+)["']/gi;
  let match;
  while ((match = hrefRegex.exec(html)) !== null) {
    try {
      const resolved = new URL(match[1], base);
      if (
        (resolved.protocol === "http:" || resolved.protocol === "https:") &&
        resolved.origin === base.origin
      ) {
        links.add(resolved.toString());
      }
    } catch {
      // ignore invalid URLs
    }
  }
  return [...links];
}

export async function crawlWebPage(startUrl, { maxPages = 1 } = {}) {
  const normalized = String(startUrl || "").trim();
  if (!/^https?:\/\//i.test(normalized)) {
    throw new Error("Crawler URL must start with http:// or https://");
  }

  const cap = Math.min(5, Math.max(1, Number(maxPages) || 1));
  const visited = new Set();
  const queue = [normalized];
  const pages = [];

  while (queue.length > 0 && pages.length < cap) {
    const url = queue.shift();
    if (visited.has(url)) continue;
    visited.add(url);

    const res = await axios.get(url, {
      timeout: 12000,
      headers: { "User-Agent": "CortexAI-Studio-Crawler/1.0" },
      responseType: "text",
    });

    const html = typeof res.data === "string" ? res.data : JSON.stringify(res.data);
    const { title, text } = stripHtmlToText(html);
    if (text) {
      pages.push({ url, title: title || url, text });
    }

    if (pages.length < cap) {
      for (const nextUrl of extractSameOriginLinks(html, url)) {
        if (!visited.has(nextUrl)) queue.push(nextUrl);
      }
    }
  }

  return pages;
}

export function formatFaqsAsText(faqsInput) {
  if (Array.isArray(faqsInput)) {
    return faqsInput
      .map((item) => {
        const q = String(item?.question ?? item?.q ?? "").trim();
        const a = String(item?.answer ?? item?.a ?? "").trim();
        return q || a ? `Q: ${q}\nA: ${a}` : "";
      })
      .filter(Boolean)
      .join("\n\n");
  }

  const raw = String(faqsInput || "").trim();
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return formatFaqsAsText(parsed);
    }
  } catch {
    // treat as plain Q/A text
  }
  return raw;
}
