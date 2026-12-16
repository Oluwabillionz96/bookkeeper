import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
  decodePDFRawStream,
} from "pdf-lib";

function pdfNameText(value: unknown) {
  return value instanceof PDFName
    ? value.toString().replace(/^\//, "")
    : null;
}

function resolveObject(doc: PDFDocument, value: unknown) {
  return value instanceof PDFRef ? doc.context.lookup(value) : value;
}

function decodeUtf16Hex(hex: string) {
  let result = "";

  for (let index = 0; index + 4 <= hex.length; index += 4) {
    result += String.fromCharCode(
      Number.parseInt(hex.slice(index, index + 4), 16),
    );
  }

  return result;
}

function parseToUnicodeCMap(cmap: string) {
  const mapping = new Map<string, string>();
  const bfcharBlocks = /beginbfchar([\s\S]*?)endbfchar/g;
  let block: RegExpExecArray | null;

  while ((block = bfcharBlocks.exec(cmap))) {
    const pairPattern = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
    let pair: RegExpExecArray | null;

    while ((pair = pairPattern.exec(block[1]))) {
      mapping.set(pair[1].toUpperCase(), decodeUtf16Hex(pair[2]));
    }
  }

  const bfrangeBlocks = /beginbfrange([\s\S]*?)endbfrange/g;

  while ((block = bfrangeBlocks.exec(cmap))) {
    const rangePattern =
      /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
    let range: RegExpExecArray | null;

    while ((range = rangePattern.exec(block[1]))) {
      const start = Number.parseInt(range[1], 16);
      const end = Number.parseInt(range[2], 16);
      const unicodeStart = Number.parseInt(range[3], 16);

      for (let code = start; code <= end; code += 1) {
        const codeHex = code
          .toString(16)
          .toUpperCase()
          .padStart(range[1].length, "0");
        mapping.set(
          codeHex,
          String.fromCharCode(unicodeStart + (code - start)),
        );
      }
    }
  }

  return mapping;
}

function streamText(stream: PDFRawStream) {
  return Buffer.from(decodePDFRawStream(stream).decode()).toString("utf8");
}

function parseFontMap(doc: PDFDocument, fontObject: unknown) {
  const fontDict = resolveObject(doc, fontObject);

  if (!(fontDict instanceof PDFDict)) {
    return null;
  }

  const cmapObject = resolveObject(
    doc,
    fontDict.get(PDFName.of("ToUnicode")),
  );

  if (!(cmapObject instanceof PDFRawStream)) {
    return null;
  }

  return parseToUnicodeCMap(streamText(cmapObject));
}

function getPageFontMaps(doc: PDFDocument, pageIndex: number) {
  const page = doc.getPages()[pageIndex];
  const resources = resolveObject(
    doc,
    page.node.get(PDFName.of("Resources")),
  );
  const maps = new Map<string, Map<string, string>>();

  if (!(resources instanceof PDFDict)) {
    return maps;
  }

  const fontDictionary = resolveObject(
    doc,
    resources.get(PDFName.of("Font")),
  );

  if (!(fontDictionary instanceof PDFDict)) {
    return maps;
  }

  for (const [key, value] of fontDictionary.entries()) {
    const name = pdfNameText(key);
    const mapping = parseFontMap(doc, value);

    if (name && mapping) {
      maps.set(name, mapping);
    }
  }

  return maps;
}

function getPageContent(doc: PDFDocument, pageIndex: number) {
  const page = doc.getPages()[pageIndex];
  const resolved = resolveObject(
    doc,
    page.node.get(PDFName.of("Contents")),
  );
  const objects =
    resolved instanceof PDFArray
      ? resolved.asArray()
      : resolved
        ? [resolved]
        : [];
  let content = "";

  for (const item of objects) {
    const stream = resolveObject(doc, item);

    if (stream instanceof PDFRawStream) {
      content += `${streamText(stream)}\n`;
    }
  }

  return content;
}

export async function extractPdfText(buffer: Uint8Array) {
  const doc = await PDFDocument.load(buffer, { updateMetadata: false });
  const lines: string[] = [];
  const tokenPattern =
    /\/([^\s/]+)\s+[-\d.]+\s+Tf|<([0-9A-Fa-f]+)>\s*Tj/g;

  for (let pageIndex = 0; pageIndex < doc.getPageCount(); pageIndex += 1) {
    const fontMaps = getPageFontMaps(doc, pageIndex);
    const content = getPageContent(doc, pageIndex);
    let activeMap = new Map<string, string>();
    let token: RegExpExecArray | null;

    while ((token = tokenPattern.exec(content))) {
      if (token[1]) {
        activeMap = fontMaps.get(token[1]) ?? new Map<string, string>();
        continue;
      }

      if (token[2]) {
        const hex = token[2].toUpperCase();
        let line = "";

        for (let index = 0; index + 4 <= hex.length; index += 4) {
          line += activeMap.get(hex.slice(index, index + 4)) ?? "";
        }

        lines.push(line);
      }
    }
  }

  return lines.join("\n");
}

export function normalizePdfText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}
