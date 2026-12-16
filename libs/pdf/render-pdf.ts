import { readFileSync } from "node:fs";
import path from "node:path";

import fontkit from "@pdf-lib/fontkit";
import {
  PDFDocument,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";

import type {
  PdfDocumentModel,
  PdfTable,
  PdfTableRow,
} from "@/libs/pdf/document-model";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 48;
const MARGIN_TOP = 48;
const MARGIN_BOTTOM = 54;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const CELL_PADDING = 8;

const COLORS = {
  text: rgb(0.09, 0.11, 0.13),
  muted: rgb(0.38, 0.42, 0.46),
  accent: rgb(0.11, 0.2, 0.28),
  line: rgb(0.79, 0.81, 0.84),
  lightLine: rgb(0.89, 0.91, 0.93),
  band: rgb(0.95, 0.96, 0.97),
  sectionBand: rgb(0.92, 0.94, 0.96),
  subtotalBand: rgb(0.97, 0.975, 0.98),
};

type FontBytes = {
  regular: Uint8Array;
  bold: Uint8Array;
};

let cachedFontBytes: FontBytes | null = null;

function loadFontBytes(): FontBytes {
  if (!cachedFontBytes) {
    const fontDirectory = path.join(process.cwd(), "assets", "fonts");

    cachedFontBytes = {
      regular: new Uint8Array(
        readFileSync(path.join(fontDirectory, "NotoSans-Regular.ttf")),
      ),
      bold: new Uint8Array(
        readFileSync(path.join(fontDirectory, "NotoSans-Bold.ttf")),
      ),
    };
  }

  return cachedFontBytes;
}

function wrapText(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();

  if (!normalized) {
    return [""];
  }

  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;

    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = "";
    }

    if (font.widthOfTextAtSize(word, size) <= maxWidth) {
      current = word;
      continue;
    }

    let chunk = "";

    for (const character of Array.from(word)) {
      const attempt = chunk + character;

      if (chunk && font.widthOfTextAtSize(attempt, size) > maxWidth) {
        lines.push(chunk);
        chunk = character;
      } else {
        chunk = attempt;
      }
    }

    current = chunk;
  }

  if (current) {
    lines.push(current);
  }

  return lines.length > 0 ? lines : [""];
}

function truncateText(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
) {
  if (font.widthOfTextAtSize(text, size) <= maxWidth) {
    return text;
  }

  const characters = Array.from(text);

  while (characters.length > 0) {
    characters.pop();
    const candidate = `${characters.join("")}...`;

    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      return candidate;
    }
  }

  return "";
}

class ReportPdfRenderer {
  private readonly doc: PDFDocument;
  private readonly regular: PDFFont;
  private readonly bold: PDFFont;
  private readonly model: PdfDocumentModel;
  private readonly pages: PDFPage[] = [];
  private page: PDFPage;
  private y = 0;

  constructor(
    doc: PDFDocument,
    regular: PDFFont,
    bold: PDFFont,
    model: PdfDocumentModel,
  ) {
    this.doc = doc;
    this.regular = regular;
    this.bold = bold;
    this.model = model;
    this.page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.pages.push(this.page);
    this.drawFirstPageHeader();
  }

  render() {
    this.renderSummary();
    this.renderTables();
    this.renderNotes();
    this.drawFooters();
  }

  private getMetaLines() {
    return [
      this.model.periodLabel,
      ...this.model.details,
      `Currency: ${this.model.currencyLabel}`,
      `Generated: ${this.model.generatedAt}`,
    ];
  }

  private drawFirstPageHeader() {
    this.y = PAGE_HEIGHT - MARGIN_TOP;
    const nameLines = wrapText(
      this.model.businessName,
      this.bold,
      18,
      CONTENT_WIDTH,
    );

    for (const line of nameLines) {
      this.y -= 23;
      this.page.drawText(line, {
        x: MARGIN_X,
        y: this.y,
        size: 18,
        font: this.bold,
        color: COLORS.text,
      });
    }

    this.y -= 4;
    this.y -= 18;
    this.page.drawText(this.model.title, {
      x: MARGIN_X,
      y: this.y,
      size: 15,
      font: this.bold,
      color: COLORS.accent,
    });
    this.y -= 8;

    for (const line of this.getMetaLines()) {
      for (const part of wrapText(line, this.regular, 9.2, CONTENT_WIDTH)) {
        this.y -= 12.5;
        this.page.drawText(part, {
          x: MARGIN_X,
          y: this.y,
          size: 9.2,
          font: this.regular,
          color: COLORS.muted,
        });
      }
    }

    this.y -= 9;
    this.page.drawLine({
      start: { x: MARGIN_X, y: this.y },
      end: { x: MARGIN_X + CONTENT_WIDTH, y: this.y },
      thickness: 0.9,
      color: COLORS.line,
    });
    this.y -= 18;
  }

  private drawContinuationHeader() {
    this.y = PAGE_HEIGHT - MARGIN_TOP;
    const left = truncateText(
      this.model.businessName,
      this.bold,
      9,
      CONTENT_WIDTH * 0.55,
    );
    const right = truncateText(
      this.model.title,
      this.bold,
      9,
      CONTENT_WIDTH * 0.4,
    );

    this.y -= 10;
    this.page.drawText(left, {
      x: MARGIN_X,
      y: this.y,
      size: 9,
      font: this.bold,
      color: COLORS.text,
    });
    this.page.drawText(right, {
      x: MARGIN_X + CONTENT_WIDTH - this.bold.widthOfTextAtSize(right, 9),
      y: this.y,
      size: 9,
      font: this.bold,
      color: COLORS.muted,
    });

    for (const line of this.getMetaLines()) {
      for (const part of wrapText(line, this.regular, 8.2, CONTENT_WIDTH)) {
        this.y -= 10.5;
        this.page.drawText(part, {
          x: MARGIN_X,
          y: this.y,
          size: 8.2,
          font: this.regular,
          color: COLORS.muted,
        });
      }
    }

    this.y -= 8;
    this.page.drawLine({
      start: { x: MARGIN_X, y: this.y },
      end: { x: MARGIN_X + CONTENT_WIDTH, y: this.y },
      thickness: 0.6,
      color: COLORS.line,
    });
    this.y -= 14;
  }

  private addPage() {
    this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.pages.push(this.page);
    this.drawContinuationHeader();
  }

  private ensureSpace(height: number) {
    if (this.y - height < MARGIN_BOTTOM) {
      this.addPage();
    }
  }

  private drawSectionTitle(title: string, gapAfter: number) {
    this.y -= 11;
    this.page.drawText(title, {
      x: MARGIN_X,
      y: this.y,
      size: 11.5,
      font: this.bold,
      color: COLORS.text,
    });
    this.y -= gapAfter;
  }

  private renderSummary() {
    const { summary } = this.model;

    if (summary.length === 0) {
      return;
    }

    const rowHeight = 21;
    const boxHeight = summary.length * rowHeight;

    this.ensureSpace(19 + boxHeight + 20);
    this.drawSectionTitle("Summary", 9);
    const top = this.y;

    this.page.drawRectangle({
      x: MARGIN_X,
      y: top - boxHeight,
      width: CONTENT_WIDTH,
      height: boxHeight,
      color: COLORS.band,
      borderColor: COLORS.line,
      borderWidth: 0.75,
    });

    summary.forEach((item, index) => {
      const rowTop = top - index * rowHeight;
      const baseline = rowTop - 14;

      if (index > 0) {
        this.page.drawLine({
          start: { x: MARGIN_X, y: rowTop },
          end: { x: MARGIN_X + CONTENT_WIDTH, y: rowTop },
          thickness: 0.5,
          color: COLORS.lightLine,
        });
      }

      const label = truncateText(
        item.label,
        this.regular,
        9.5,
        CONTENT_WIDTH * 0.58,
      );
      const value = truncateText(
        item.value,
        this.bold,
        9.5,
        CONTENT_WIDTH * 0.36,
      );

      this.page.drawText(label, {
        x: MARGIN_X + 12,
        y: baseline,
        size: 9.5,
        font: this.regular,
        color: COLORS.muted,
      });
      this.page.drawText(value, {
        x:
          MARGIN_X +
          CONTENT_WIDTH -
          12 -
          this.bold.widthOfTextAtSize(value, 9.5),
        y: baseline,
        size: 9.5,
        font: this.bold,
        color: COLORS.text,
      });
    });

    this.y = top - boxHeight - 20;
  }

  private renderTables() {
    for (const table of this.model.tables) {
      this.renderTable(table);
    }
  }

  private renderTable(table: PdfTable) {
    const totalWeight = table.columns.reduce(
      (sum, column) => sum + column.width,
      0,
    );
    const widths = table.columns.map(
      (column) => (CONTENT_WIDTH * column.width) / totalWeight,
    );
    const xPositions: number[] = [];
    let runningX = MARGIN_X;

    for (const width of widths) {
      xPositions.push(runningX);
      runningX += width;
    }

    const headerHeight = 24;

    this.ensureSpace((table.heading ? 22 : 0) + headerHeight + 38);

    if (table.heading) {
      this.drawSectionTitle(table.heading, 8);
    }

    const drawTableHeader = () => {
      const top = this.y;

      this.page.drawRectangle({
        x: MARGIN_X,
        y: top - headerHeight,
        width: CONTENT_WIDTH,
        height: headerHeight,
        color: COLORS.band,
        borderColor: COLORS.line,
        borderWidth: 0.75,
      });

      table.columns.forEach((column, index) => {
        const label = truncateText(
          column.label,
          this.bold,
          8.4,
          widths[index] - CELL_PADDING * 2,
        );
        const labelWidth = this.bold.widthOfTextAtSize(label, 8.4);
        const x =
          column.align === "right"
            ? xPositions[index] + widths[index] - CELL_PADDING - labelWidth
            : xPositions[index] + CELL_PADDING;

        this.page.drawText(label, {
          x,
          y: top - 15.5,
          size: 8.4,
          font: this.bold,
          color: COLORS.text,
        });
      });

      this.y = top - headerHeight;
    };

    drawTableHeader();

    if (table.rows.length === 0) {
      const message = table.emptyMessage ?? "No data to show.";
      const lines = wrapText(
        message,
        this.regular,
        9,
        CONTENT_WIDTH - CELL_PADDING * 2,
      );
      const rowHeight = Math.max(34, lines.length * 12 + 20);

      if (this.y - rowHeight < MARGIN_BOTTOM) {
        this.addPage();
        drawTableHeader();
      }

      const top = this.y;

      lines.forEach((line, index) => {
        this.page.drawText(line, {
          x: MARGIN_X + CELL_PADDING,
          y: top - 18 - index * 12,
          size: 9,
          font: this.regular,
          color: COLORS.muted,
        });
      });
      this.drawRowBorder(top - rowHeight);
      this.y = top - rowHeight;
      this.y -= 16;
      return;
    }

    for (const row of table.rows) {
      this.renderTableRow({
        row,
        table,
        widths,
        xPositions,
        drawTableHeader,
      });
    }

    this.y -= 16;
  }

  private renderTableRow({
    row,
    table,
    widths,
    xPositions,
    drawTableHeader,
  }: {
    row: PdfTableRow;
    table: PdfTable;
    widths: number[];
    xPositions: number[];
    drawTableHeader: () => void;
  }) {
    if (row.kind === "section") {
      const labelLines = wrapText(
        row.label,
        this.bold,
        8.6,
        CONTENT_WIDTH - CELL_PADDING * 2,
      );
      const rowHeight = Math.max(22, labelLines.length * 11 + 11);

      if (this.y - rowHeight < MARGIN_BOTTOM) {
        this.addPage();
        drawTableHeader();
      }

      const top = this.y;

      this.page.drawRectangle({
        x: MARGIN_X,
        y: top - rowHeight,
        width: CONTENT_WIDTH,
        height: rowHeight,
        color: COLORS.sectionBand,
      });

      labelLines.forEach((line, index) => {
        this.page.drawText(line, {
          x: MARGIN_X + CELL_PADDING,
          y: top - 14 - index * 11,
          size: 8.6,
          font: this.bold,
          color: COLORS.text,
        });
      });
      this.drawRowBorder(top - rowHeight);
      this.y = top - rowHeight;
      return;
    }

    const isSubtotal = row.kind === "subtotal";
    const isTotal = row.kind === "total";
    const bold = isSubtotal || isTotal;
    const font = bold ? this.bold : this.regular;
    const fontSize = 8.8;
    const lineHeight = 11.4;
    const paddingY = 5.5;
    const cellLines = row.cells.map((cell, index) =>
      wrapText(
        cell,
        font,
        fontSize,
        Math.max(widths[index] - CELL_PADDING * 2, 12),
      ),
    );
    const maxLines = Math.max(1, ...cellLines.map((lines) => lines.length));
    const rowHeight = Math.max(22, paddingY * 2 + maxLines * lineHeight);

    if (this.y - rowHeight < MARGIN_BOTTOM) {
      this.addPage();
      drawTableHeader();
    }

    const top = this.y;

    if (isTotal || isSubtotal) {
      this.page.drawRectangle({
        x: MARGIN_X,
        y: top - rowHeight,
        width: CONTENT_WIDTH,
        height: rowHeight,
        color: isTotal ? COLORS.band : COLORS.subtotalBand,
      });
    }

    if (isTotal) {
      this.page.drawLine({
        start: { x: MARGIN_X, y: top },
        end: { x: MARGIN_X + CONTENT_WIDTH, y: top },
        thickness: 0.9,
        color: COLORS.text,
      });
    }

    cellLines.forEach((lines, columnIndex) => {
      const column = table.columns[columnIndex];
      const cellX = xPositions[columnIndex];

      lines.forEach((line, lineIndex) => {
        if (!line) {
          return;
        }

        const textWidth = font.widthOfTextAtSize(line, fontSize);
        const x =
          column.align === "right"
            ? cellX + widths[columnIndex] - CELL_PADDING - textWidth
            : cellX + CELL_PADDING;
        const baseline =
          top - paddingY - fontSize * 0.82 - lineIndex * lineHeight;

        this.page.drawText(line, {
          x,
          y: baseline,
          size: fontSize,
          font,
          color: COLORS.text,
        });
      });
    });

    this.drawRowBorder(top - rowHeight);
    this.y = top - rowHeight;
  }

  private drawRowBorder(y: number) {
    this.page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: MARGIN_X + CONTENT_WIDTH, y },
      thickness: 0.5,
      color: COLORS.lightLine,
    });
  }

  private renderNotes() {
    if (this.model.notes.length === 0) {
      return;
    }

    this.ensureSpace(34);
    this.drawSectionTitle("Notes", 7);

    for (const note of this.model.notes) {
      const lines = wrapText(
        note,
        this.regular,
        8.5,
        CONTENT_WIDTH - 12,
      );

      lines.forEach((line, index) => {
        if (this.y - 11.5 < MARGIN_BOTTOM) {
          this.addPage();
        }

        this.y -= 11.5;

        if (index === 0) {
          this.page.drawText("•", {
            x: MARGIN_X,
            y: this.y,
            size: 8.5,
            font: this.regular,
            color: COLORS.muted,
          });
        }

        this.page.drawText(line, {
          x: MARGIN_X + 11,
          y: this.y,
          size: 8.5,
          font: this.regular,
          color: COLORS.muted,
        });
      });

      this.y -= 5;
    }
  }

  private drawFooters() {
    const total = this.pages.length;

    this.pages.forEach((page, index) => {
      const footerY = 34;

      page.drawLine({
        start: { x: MARGIN_X, y: footerY + 10 },
        end: { x: MARGIN_X + CONTENT_WIDTH, y: footerY + 10 },
        thickness: 0.5,
        color: COLORS.line,
      });

      const left = truncateText(
        `${this.model.businessName} | ${this.model.title}`,
        this.regular,
        8,
        CONTENT_WIDTH - 80,
      );
      const right = `Page ${index + 1} of ${total}`;

      page.drawText(left, {
        x: MARGIN_X,
        y: footerY,
        size: 8,
        font: this.regular,
        color: COLORS.muted,
      });
      page.drawText(right, {
        x:
          MARGIN_X +
          CONTENT_WIDTH -
          this.regular.widthOfTextAtSize(right, 8),
        y: footerY,
        size: 8,
        font: this.regular,
        color: COLORS.muted,
      });
    });
  }
}

export async function renderReportPdf(
  model: PdfDocumentModel,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);

  const fontBytes = loadFontBytes();
  const regular = await doc.embedFont(fontBytes.regular, { subset: true });
  const bold = await doc.embedFont(fontBytes.bold, { subset: true });

  doc.setTitle(`${model.title} - ${model.businessName}`);
  doc.setAuthor(model.businessName);
  doc.setSubject(`${model.title} for ${model.businessName}`);
  doc.setCreator("Bookkeeper");
  doc.setProducer("Bookkeeper");
  doc.setCreationDate(new Date());

  const renderer = new ReportPdfRenderer(doc, regular, bold, model);
  renderer.render();

  return doc.save();
}
