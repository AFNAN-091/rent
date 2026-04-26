const fs = require("fs");
const path = require("path");

function usage() {
  console.log(
    "Usage: node scripts/create-route-template.js <page-number> <route-code> <output-slug> [route-name-bn] [route-name-en]"
  );
  console.log(
    'Example: node scripts/create-route-template.js 2 E-105 duaripara-to-chakrabarti "দুয়ারীপাড়া হতে চক্রবর্তী" "Duaripara to Chakrabarti"'
  );
}

const [, , pageArg, routeCode, outputSlug, routeNameBn = "", routeNameEn = ""] = process.argv;

if (!pageArg || !routeCode || !outputSlug) {
  usage();
  process.exit(1);
}

const pageNumber = Number(pageArg);

if (!Number.isInteger(pageNumber) || pageNumber <= 0) {
  console.error("Page number must be a positive integer.");
  process.exit(1);
}

const paddedPage = String(pageNumber).padStart(2, "0");
const sourcePdf = "fb94d969-9720-4dc6-9589-64d61937f43e.pdf";
const sourcePageImage = `pages/page-${paddedPage}.jpg`;
const routeFileName = `${outputSlug}.json`;
const outputPath = path.join("data", "routes", routeFileName);

if (!fs.existsSync(sourcePageImage)) {
  console.error(`Page image not found: ${sourcePageImage}`);
  process.exit(1);
}

if (fs.existsSync(outputPath)) {
  console.error(`Route template already exists: ${outputPath}`);
  process.exit(1);
}

const template = {
  route_code: routeCode,
  route_name_bn: routeNameBn,
  route_name_en: routeNameEn,
  source_pdf: sourcePdf,
  source_page_image: sourcePageImage,
  fare_rate_per_km: 2.53,
  minimum_fare: 10.0,
  total_distance_km: null,
  notes: [
    `Template created from ${sourcePageImage}.`,
    "Fill route names, total distance, stops, and fares from the scanned fare table.",
    "Keep stop order aligned with the left-column labels in the page image.",
  ],
  stops: [
    {
      order: 1,
      name_bn: "",
      name_en: "",
      distance_km: 0.0,
    },
  ],
  fares: [
    {
      from_order: 1,
      to_order: 2,
      fare: 10.0,
    },
  ],
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(template, null, 2)}\n`, "utf8");

console.log(`Created route template: ${outputPath}`);
console.log(`Source page image: ${sourcePageImage}`);
