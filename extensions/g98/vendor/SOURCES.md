# Offline parser distributions

All runtime URLs in the importer resolve to these self-hosted files; there are no CDN, remote font, telemetry, remote upload or OCR service calls.

- **SheetJS Community Edition 0.20.3**: `xlsx-0.20.3.full.min.js`, unmodified official full standalone distribution downloaded from `https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js`. Apache-2.0; included `SHEETJS-LICENSE.txt` from the same official package. Source and authoritative distribution guidance: https://docs.sheetjs.com/docs/getting-started/installation/standalone/ . The old npm `xlsx@0.18.5` distribution was deliberately NOT used. Loaded only inside the dedicated Excel worker after preflight.
- **Mozilla PDF.js / pdfjs-dist 5.4.624**, official pinned npm package `pdfjs-dist@5.4.624` from npm registry. Unmodified `legacy/build/pdf.min.mjs` and `legacy/build/pdf.worker.min.mjs`, renamed with version. Apache-2.0; included `PDFJS-LICENSE.txt`. Source: https://github.com/mozilla/pdf.js . Official npm provenance is documented by the project README. Only the legacy text extraction parser and worker are shipped, not viewer, fonts, WASM, cMaps, images or remote scripting. Loaded only on PDF selection.
- **fflate 0.8.3**, `umd/index.js` copied unmodified from the existing local npm/pnpm package into `fflate-0.8.3.min.js`. MIT; included `FFLATE-LICENSE.txt`. Package source: https://github.com/101arrowz/fflate . Used only to bounded-decompress XLSX XML during preflight before the full spreadsheet parser. No server or CDN usage at runtime.

SHA-256 checksums are stored in `SHA256SUMS` beside these distributions. Libraries are never used to evaluate formulas or navigate links. All imported source strings render through `textContent`.
