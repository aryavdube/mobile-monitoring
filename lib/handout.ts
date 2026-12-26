import type { Lesson } from "./model";
export const breathing =
  "Find a comfortable position. Notice your natural breath. If it feels good, allow an easy, slightly slower exhale. Return to your usual breathing. No deep breaths, holds or fixed pace are needed. Stop if uncomfortable and try grounding instead if you prefer.";
export const questions = [
  "What would I like to try?",
  "When might I try it?",
  "What could get in the way?",
  "What could help me remember?",
  "One thing I want to remember",
];
export async function generateHandout(c: Lesson, flag: boolean) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold),
    regular = await pdf.embedFont(StandardFonts.Helvetica),
    serif = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const ink = rgb(0.07, 0.19, 0.26),
    teal = rgb(0.03, 0.38, 0.36),
    white = rgb(1, 1, 1),
    mist = rgb(0.9, 0.95, 0.94);
  let page = pdf.addPage([612, 792]),
    y = 0;
  function start() {
    page.drawRectangle({ x: 0, y: 695, width: 612, height: 97, color: ink });
    page.drawText("VETERAN WELLNESS     /     PEER COACHING", {
      x: 42,
      y: 750,
      size: 11,
      font: bold,
      color: white,
    });
    page.drawText("Take-home guide     /     Optional practice", {
      x: 42,
      y: 718,
      size: 16,
      font: regular,
      color: white,
    });
    page.drawText("DEMO     /     FOR STAKEHOLDER REVIEW", {
      x: 42,
      y: 28,
      size: 10,
      font: bold,
      color: teal,
    });
    page.drawText(String(pdf.getPageCount()), {
      x: 555,
      y: 28,
      size: 11,
      font: bold,
      color: teal,
    });
    y = 642;
  }
  function room(h: number) {
    if (y - h < 42) {
      page = pdf.addPage([612, 792]);
      start();
    }
  }
  function paragraph(text: string, size = 15, font = regular, color = ink) {
    const allowed = new Set(font.getCharacterSet());
    let line = "";
    function flush() {
      room(size * 1.45);
      page.drawText(line, { x: 42, y, font, size, color });
      y -= size * 1.45;
      line = "";
    }
    for (const word of text.split(/\s+/)) {
      if (
        line &&
        font.widthOfTextAtSize(
          line +
            " " +
            Array.from(word)
              .filter((c) => allowed.has(c.codePointAt(0)!))
              .join(""),
          size,
        ) > 520
      )
        flush();
      for (const ch of (line ? " " : "") + word) {
        if (!allowed.has(ch.codePointAt(0)!))
          throw Error(
            "Use Print handout for characters not supported by this PDF font.",
          );
        if (font.widthOfTextAtSize(line + ch, size) > 520) flush();
        line += ch;
      }
    }
    flush();
    y -= 10;
  }
  start();
  paragraph(flag ? "A Moment to Reset" : c.title, 29, serif);
  paragraph(c.handout);
  if (flag) {
    paragraph("Comfortable breathing", 18, bold, teal);
    paragraph(breathing);
    paragraph("Grounding with your senses", 18, bold, teal);
    paragraph(c.exercise);
    room(90);
    ["3   SEE", "2   FEEL", "1   HEAR"].forEach((v, i) => {
      const x = 42 + i * 179;
      page.drawRectangle({ x, y: y - 65, width: 166, height: 78, color: mist });
      page.drawText(v, {
        x: x + 12,
        y: y - 18,
        font: bold,
        size: 18,
        color: teal,
      });
      page.drawText(
        ["Objects around you", "Feet, chair or clothing", "Sounds near or far"][
          i
        ],
        { x: x + 12, y: y - 43, font: regular, size: 13, color: ink },
      );
    });
    y -= 96;
  }
  paragraph(
    "Stop if uncomfortable. Notice what feels useful to you. You can always choose a different option or skip the activity.",
  );
  page = pdf.addPage([612, 792]);
  start();
  paragraph("My Practice Plan", 29, serif);
  paragraph("Choose what feels useful. You can skip any question.");
  for (const q of questions) {
    paragraph(q, 15, bold, teal);
    for (let j = 0; j < 2; j++) {
      page.drawLine({
        start: { x: 42, y },
        end: { x: 565, y },
        color: rgb(0.67, 0.73, 0.73),
        thickness: 0.8,
      });
      y -= 32;
    }
  }
  return pdf.save();
}
