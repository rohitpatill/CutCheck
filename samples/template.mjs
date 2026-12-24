export const inr = (amount) => amount.toLocaleString("en-IN", { minimumFractionDigits: 2 });
export const rows = (items) => items.join("\n");

export const page = (title, css, body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>
@page { size: A4; margin: 16mm 16mm 18mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #1a1a1a; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
table { width: 100%; border-collapse: collapse; }
tr, h2, h3 { break-inside: avoid; } h2, h3 { break-after: avoid; }
.n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.sample { margin-top: 9mm; font-size: 7.5pt; color: #6b6b6b; }
${css}</style></head><body>${body}
<p class="sample">Sample document for CutCheck. The insurer, hospital and people named here are fictional.</p>
</body></html>`;
