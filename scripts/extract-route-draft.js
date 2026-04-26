const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const TESSERACT_PATH = "C:\\Program Files\\Tesseract-OCR\\tesseract.exe";
const PROJECT_ROOT = path.resolve(__dirname, "..");
const TESSDATA_PATH = path.join(PROJECT_ROOT, "tessdata");
const OCR_OUTPUT_DIR = path.join(PROJECT_ROOT, "data", "ocr");
const ROUTES_OUTPUT_DIR = path.join(PROJECT_ROOT, "data", "routes");

function usage() {
  console.log("Usage: node scripts/extract-route-draft.js <pages/page-XX.jpg> [--overwrite]");
}

function convertBanglaDigits(input) {
  const digitMap = {
    "০": "0",
    "১": "1",
    "২": "2",
    "৩": "3",
    "৪": "4",
    "৫": "5",
    "৬": "6",
    "৭": "7",
    "৮": "8",
    "৯": "9",
  };

  return input.replace(/[০-৯]/g, (char) => digitMap[char] || char);
}

function cleanupWhitespace(input) {
  return input.replace(/\s+/g, " ").trim();
}

function slugify(input) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function normalizeRouteCode(rawCode) {
  const normalized = convertBanglaDigits(rawCode).replace(/\s+/g, "");
  return normalized
    .replace(/^এ-?/u, "A-")
    .replace(/^e-?/i, "E-")
    .replace(/^a-?/i, "A-")
    .replace(/^([AE])(\d)/, "$1-$2");
}

function parseDecimal(line) {
  const converted = convertBanglaDigits(line).replace(/,/g, "");
  const match = converted.match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

function extractRouteLine(lines) {
  return (
    lines.find((line) => line.includes("হতে") && line.includes("রুট")) ||
    lines.find((line) => line.includes("হতে"))
  );
}

function extractRouteNameBn(routeLine) {
  if (!routeLine) {
    return "";
  }

  const cleaned = routeLine
    .replace(/^ঢাকা মেট্রো যাত্রী ও পণ্য পরিবহন কমিটি\s*/u, "")
    .replace(/\([^)]*\)\s*রুটের.*$/u, "")
    .replace(/রুটের.*$/u, "")
    .replace(/ডিজেল চালিত বাস ভাড়ার চার্ট.*$/u, "")
    .trim();

  return cleanupWhitespace(cleaned);
}

function extractRouteCode(routeLine) {
  if (!routeLine) {
    return "";
  }

  const codeMatch = routeLine.match(/\(([^)]*?)([A-Za-zএ]-?\s*[০-৯0-9]{2,4})(?:[^)]*)\)/u);
  if (!codeMatch) {
    return "";
  }

  return normalizeRouteCode(codeMatch[2]);
}

function extractFareRate(lines) {
  const line = lines.find((item) => item.includes("প্রতি যাত্রী প্রতি কিলোমিটার"));
  return line ? parseDecimal(line) : null;
}

function extractTotalDistance(lines) {
  const line = lines.find((item) => item.includes("রুটের মোট দূরত্ব"));
  return line ? parseDecimal(line) : null;
}

function isLikelyStopLine(line) {
  if (!/[ঀ-৿]/u.test(line)) {
    return false;
  }

  if (line.includes("বিঃ দ্রঃ") || line.includes("ভাড়ার হার") || line.includes("রুটের মোট দূরত্ব")) {
    return false;
  }

  const converted = convertBanglaDigits(line);
  const symbolHeavy = (converted.match(/[\[\]|]/g) || []).length >= 2;
  const alphaPart = line.replace(/[0-9০-৯.\-()[\]|]/g, "").trim();

  return alphaPart.length >= 3 || symbolHeavy;
}

function sanitizeStopName(line) {
  return cleanupWhitespace(
    line
      .replace(/^[\[\]()|.\-০-৯0-9\s]+/u, "")
      .replace(/[^\p{Script=Bengali}A-Za-z0-9()\/\-\s]/gu, " ")
  );
}

function extractStopCandidates(lines) {
  const stops = [];
  const seen = new Set();

  for (const line of lines) {
    if (!isLikelyStopLine(line)) {
      continue;
    }

    const distance = parseDecimal(line);
    const name = sanitizeStopName(line);

    if (!name || seen.has(name)) {
      continue;
    }

    seen.add(name);
    stops.push({
      order: stops.length + 1,
      name_bn: name,
      name_en: "",
      distance_km: distance ?? null,
    });
  }

  return stops;
}

function main() {
  const args = process.argv.slice(2);
  const overwrite = args.includes("--overwrite");
  const imageArg = args.find((arg) => !arg.startsWith("--"));

  if (!imageArg) {
    usage();
    process.exit(1);
  }

  const imagePath = path.resolve(PROJECT_ROOT, imageArg);
  if (!fs.existsSync(imagePath)) {
    console.error(`Image not found: ${imageArg}`);
    process.exit(1);
  }

  if (!fs.existsSync(TESSERACT_PATH)) {
    console.error(`Tesseract not found: ${TESSERACT_PATH}`);
    process.exit(1);
  }

  const env = { ...process.env };
  if (fs.existsSync(TESSDATA_PATH)) {
    env.TESSDATA_PREFIX = TESSDATA_PATH;
  }

  const rawText = execFileSync(
    TESSERACT_PATH,
    [imagePath, "stdout", "-l", "ben+eng", "--psm", "6"],
    { encoding: "utf8", env }
  );

  const cleanedText = rawText
    .replace(/^Using params model of the primary language\s*$/gmu, "")
    .trim();

  const lines = cleanedText
    .split(/\r?\n/)
    .map((line) => cleanupWhitespace(line))
    .filter(Boolean);

  const routeLine = extractRouteLine(lines);
  const routeCode = extractRouteCode(routeLine) || path.basename(imageArg, path.extname(imageArg)).toUpperCase();
  const routeNameBn = extractRouteNameBn(routeLine);
  const fareRate = extractFareRate(lines) ?? 2.53;
  const totalDistance = extractTotalDistance(lines);
  const stops = extractStopCandidates(lines);

  const imageBaseName = path.basename(imageArg, path.extname(imageArg));
  const outputSlug = slugify(`${imageBaseName}-${routeCode}`);
  const routeOutputPath = path.join(ROUTES_OUTPUT_DIR, `${outputSlug}.json`);
  const ocrOutputPath = path.join(OCR_OUTPUT_DIR, `${imageBaseName}.txt`);

  if (!overwrite && fs.existsSync(routeOutputPath)) {
    console.error(`Draft route file already exists: ${routeOutputPath}`);
    process.exit(1);
  }

  fs.mkdirSync(ROUTES_OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(OCR_OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(ocrOutputPath, `${cleanedText}\n`, "utf8");

  const payload = {
    route_code: routeCode,
    route_name_bn: routeNameBn,
    route_name_en: "",
    source_pdf: "fb94d969-9720-4dc6-9589-64d61937f43e.pdf",
    source_page_image: imageArg.replace(/\\/g, "/"),
    fare_rate_per_km: fareRate,
    minimum_fare: 10.0,
    total_distance_km: totalDistance,
    notes: [
      `OCR draft created from ${imageArg}.`,
      `Review raw OCR text in data/ocr/${imageBaseName}.txt before importing.`,
      "Stop candidates are OCR-derived and may be incomplete or out of order.",
      "Fare cells are not extracted automatically from the triangular table and must be filled manually.",
    ],
    ocr_route_line: routeLine || "",
    ocr_raw_text_file: `data/ocr/${imageBaseName}.txt`,
    stops,
    fares: [],
  };

  fs.writeFileSync(routeOutputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  console.log(`Created draft route file: ${path.relative(PROJECT_ROOT, routeOutputPath)}`);
  console.log(`Saved OCR text: ${path.relative(PROJECT_ROOT, ocrOutputPath)}`);
}

main();
