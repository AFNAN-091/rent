const fs = require("fs");
const path = require("path");

const pdfPath = process.argv[2];
const outputDir = process.argv[3] || "pages";

if (!pdfPath) {
  console.error("Usage: node scripts/extract-pdf-images.js <pdf-path> [output-dir]");
  process.exit(1);
}

const pdfBuffer = fs.readFileSync(pdfPath);
const pdfText = pdfBuffer.toString("latin1");

fs.mkdirSync(outputDir, { recursive: true });

let searchFrom = 0;
let imageIndex = 0;

while (true) {
  const imageMarker = pdfText.indexOf("/Subtype/Image", searchFrom);

  if (imageMarker === -1) {
    break;
  }

  const streamMarker = pdfText.indexOf("stream", imageMarker);
  const endStreamMarker = pdfText.indexOf("endstream", streamMarker);
  const header = pdfText.slice(Math.max(0, imageMarker - 300), imageMarker + 300);

  const eolLength =
    pdfText[streamMarker + 6] === "\r" && pdfText[streamMarker + 7] === "\n" ? 2 : 1;

  if (header.includes("/DCTDecode")) {
    imageIndex += 1;

    const start = streamMarker + 6 + eolLength;
    const fileName = `page-${String(imageIndex).padStart(2, "0")}.jpg`;
    const outputPath = path.join(outputDir, fileName);

    fs.writeFileSync(outputPath, pdfBuffer.slice(start, endStreamMarker));
  }

  searchFrom = endStreamMarker;
}

console.log(`Extracted ${imageIndex} embedded page images to ${outputDir}`);
