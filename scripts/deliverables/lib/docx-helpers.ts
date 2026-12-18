/**
 * Small building blocks on top of the `docx` package: headings, rich paragraphs, bullet lists,
 * tables with shaded headers, figures and numbered captions.
 */
import { readFileSync } from "node:fs";
import {
  AlignmentType,
  BorderStyle,
  Bookmark,
  HeadingLevel,
  ImageRun,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { pngSize } from "./data";

export type Block = Paragraph | Table;

export const NAVY = "0B1F3A";
export const ACCENT = "0F766E";
/** A4 width (11906 twips) minus 2 × 2.5 cm margins (2 × 1418 twips). */
export const CONTENT_WIDTH = 9070;

const counters = { figure: 0, table: 0, list: 0 };

/** Parses **bold** and `code` inline markup into text runs. */
export function rich(text: string, base: { size?: number; bold?: boolean; color?: string } = {}): TextRun[] {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`|\{\{[^}]+\}\})/)
    .filter((part) => part.length > 0)
    .map((part) => {
      // {{text}} marks a detail the team still has to confirm: highlighted so it is easy to find.
      if (part.startsWith("{{") && part.endsWith("}}")) {
        return new TextRun({ text: `[${part.slice(2, -2)}]`, size: base.size, bold: base.bold, color: "9A3412", highlight: "yellow" });
      }
      if (part.startsWith("**") && part.endsWith("**")) {
        return new TextRun({ text: part.slice(2, -2), bold: true, size: base.size, color: base.color });
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return new TextRun({
          text: part.slice(1, -1),
          font: "Consolas",
          size: base.size ? base.size - 2 : 20,
          color: base.color,
          bold: base.bold,
        });
      }
      return new TextRun({ text: part, size: base.size, bold: base.bold, color: base.color });
    });
}

/** Every heading written so far, with the bookmark the table of contents links to. */
export interface HeadingEntry {
  level: 1 | 2 | 3;
  title: string;
  bookmark: string;
}
export const headings: HeadingEntry[] = [];

const HEADING_LEVELS = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 } as const;

function heading(level: 1 | 2 | 3, text: string): Paragraph {
  const bookmark = `_Toc_onboard_${headings.length + 1}`;
  headings.push({ level, title: text, bookmark });
  return new Paragraph({
    heading: HEADING_LEVELS[level],
    pageBreakBefore: level === 1,
    children: [new Bookmark({ id: bookmark, children: [new TextRun(text)] })],
  });
}

export const h1 = (text: string) => heading(1, text);
export const h2 = (text: string) => heading(2, text);
export const h3 = (text: string) => heading(3, text);

/** Restarts figure, table, list and heading numbering (the document is laid out more than once). */
export function resetNumbering(): void {
  counters.figure = 0;
  counters.table = 0;
  counters.list = 0;
  headings.length = 0;
}

export function p(text: string, opts: { italic?: boolean; align?: "center" | "left" | "both" } = {}): Paragraph {
  const runs = opts.italic ? [new TextRun({ text: text.replace(/\*\*/g, ""), italics: true })] : rich(text);
  return new Paragraph({
    children: runs,
    alignment: opts.align === "center" ? AlignmentType.CENTER : opts.align === "left" ? AlignmentType.LEFT : AlignmentType.JUSTIFIED,
    spacing: { after: 120, line: 276 },
  });
}

/** Paragraph for the team to complete, highlighted so it is easy to find. */
export function placeholder(text: string): Paragraph {
  return new Paragraph({
    children: [new TextRun({ text: `[Team input: ${text}]`, italics: true, color: "9A3412", highlight: "yellow" })],
    spacing: { after: 120 },
  });
}

export function bullets(items: string[], level = 0): Paragraph[] {
  return items.map((item) => new Paragraph({ children: rich(item), bullet: { level }, spacing: { after: 60 } }));
}

export function numbered(items: string[]): Paragraph[] {
  counters.list += 1;
  const instance = counters.list;
  return items.map(
    (item) => new Paragraph({ children: rich(item), numbering: { reference: "steps", level: 0, instance }, spacing: { after: 60 } }),
  );
}

export function code(text: string): Paragraph[] {
  return text.split("\n").map(
    (line, i, all) =>
      new Paragraph({
        children: [new TextRun({ text: line.length > 0 ? line : " ", font: "Consolas", size: 17 })],
        shading: { type: ShadingType.CLEAR, color: "auto", fill: "F1F5F9" },
        spacing: { after: i === all.length - 1 ? 160 : 0, line: 240 },
      }),
  );
}

function caption(label: "Figure" | "Table", text: string): Paragraph {
  const n = label === "Figure" ? ++counters.figure : ++counters.table;
  return new Paragraph({
    style: "Caption",
    keepNext: label === "Table",
    alignment: label === "Figure" ? AlignmentType.CENTER : AlignmentType.LEFT,
    children: [new TextRun({ text: `${label} ${n}. `, bold: true }), new TextRun(text)],
  });
}

const border = { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" };
const borders = { top: border, bottom: border, left: border, right: border };

/**
 * Table with a shaded, repeated header row. `weights` are relative column widths.
 * Cells accept inline markup (**bold**, `code`) and "\n" for line breaks.
 */
export function table(captionText: string, headers: string[], rows: string[][], weights?: number[], fontSize = 18): Block[] {
  const w = weights ?? headers.map(() => 1);
  const total = w.reduce((a, b) => a + b, 0);
  const widths = w.map((x) => Math.floor((x / total) * CONTENT_WIDTH));
  const cell = (text: string, i: number, header: boolean) =>
    new TableCell({
      width: { size: widths[i]!, type: WidthType.DXA },
      borders,
      shading: header ? { type: ShadingType.CLEAR, color: "auto", fill: NAVY } : undefined,
      margins: { top: 60, bottom: 60, left: 90, right: 90 },
      children: text.split("\n").map(
        (line) =>
          new Paragraph({
            children: rich(line, { size: fontSize, bold: header, color: header ? "FFFFFF" : undefined }),
            spacing: { after: 20 },
          }),
      ),
    });
  return [
    caption("Table", captionText),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: widths,
      rows: [
        new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, i, true)) }),
        ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, i, false)) })),
      ],
    }),
    new Paragraph({ spacing: { after: 120 }, children: [] }),
  ];
}

const PX_PER_CM = 96 / 2.54;

/** Image scaled to fit within maxWidthCm × maxHeightCm, followed by a numbered caption. */
export function figure(file: string, captionText: string, maxWidthCm = 16, maxHeightCm = 19): Block[] {
  const { width, height } = pngSize(file);
  const scale = Math.min((maxWidthCm * PX_PER_CM) / width, (maxHeightCm * PX_PER_CM) / height);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 120, after: 60 },
      children: [
        new ImageRun({
          type: "png",
          data: readFileSync(file),
          transformation: { width: Math.round(width * scale), height: Math.round(height * scale) },
          altText: { name: captionText, title: captionText, description: captionText },
        }),
      ],
    }),
    caption("Figure", captionText),
  ];
}

export const pageBreak = () => new Paragraph({ pageBreakBefore: true, children: [] });
