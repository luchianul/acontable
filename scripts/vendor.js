// Copies the PDF reader and the offline OCR engine + language data into www/vendor,
// so the app works without internet. Run automatically by the build scripts.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const nm = p => path.join(root, "node_modules", p);
const out = p => path.join(root, "www", "vendor", p);

function copy(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

copy(nm("pdfjs-dist/build/pdf.min.js"), out("pdf.min.js"));
copy(nm("pdfjs-dist/build/pdf.worker.min.js"), out("pdf.worker.min.js"));

copy(nm("tesseract.js/dist/tesseract.min.js"), out("tesseract/tesseract.min.js"));
copy(nm("tesseract.js/dist/worker.min.js"), out("tesseract/worker.min.js"));

const core = nm("tesseract.js-core");
for (const f of fs.readdirSync(core)) {
  if (/^tesseract-core(-simd|-relaxedsimd)?-lstm\.(js|wasm|wasm\.js)$/.test(f)) copy(path.join(core, f), out("tesseract-core/" + f));
}

// small "best_int" models: French, Dutch, English (~2 MB in total)
for (const lang of ["fra", "nld", "eng"]) {
  copy(nm(`@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`), out(`tessdata/${lang}.traineddata.gz`));
}
console.log("vendor files copied to www/vendor");
