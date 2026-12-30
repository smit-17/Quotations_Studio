import { jsPDF } from "jspdf";
export type DiamondRow = {
  id: string;
  description: string;
  link: string;
  hsn: string;
  stone?: string;
  type: string;
  shape?: string;
  size: string;
  sizeUnit: string;
  colour: string;
  clarity: string;
  cps: string;
  certificate: string;
  fluorescence: string;
  wtPerPcs: string;
  pcs: string;
  pricePerCt: string;
  /** Manually entered total carat weight (not derived from wtPerPcs × pcs) */
  totalWt?: string;
  /** Separate selectors combined into `cps` / `certificate` for the quotation table */
  cut?: string;
  polish?: string;
  symmetry?: string;
  certLab?: string;
  certNo?: string;
};

export type Invoice = {
  id: string;
  customerName: string;
  customerAddress: string;
  invoiceNumber: string;
  docType?: string;
  invoiceDate: string;
  sellerName: string;
  currency: string;
  rows: DiamondRow[];
  discountType: "percent" | "fixed";
  discountValue: string;
  shipping: string;
  /** Optional free-text shipping partner (e.g. UPS, FedEx). Shown as "Shipping Charges (name)" when set. */
  shippingPartner?: string;
  otherLabel: string;
  otherCharges: string;
  showSecondary: boolean;
  secondaryCurrency: string;
  exchangeRate: string;
  terms: string;
  /** Company snapshot for this quotation. Missing on older quotations → built-in COMPANY is used. */
  company?: CompanyInfo;
  updatedAt: number;
};

export type CompanyInfo = {
  name: string;
  iec: string;
  gstin: string;
  mobile: string;
  address1: string;
  address2: string;
  /** Data URL of an uploaded logo; empty = original LEPDO logo */
  logo: string;
  /** Storage path of an uploaded logo; `logo` then holds a short-lived signed URL */
  logoPath?: string | undefined;
  logoW: number;
  logoH: number;
  website?: string;
  thanks1?: string;
  thanks2?: string;
};

export const combineCps = (r: DiamondRow) => [r.cut, r.polish, r.symmetry].map((x) => (x ?? "").trim()).filter(Boolean).join(" / ");
export const combineCert = (r: DiamondRow) => [r.certLab, r.certNo].map((x) => (x ?? "").trim()).filter(Boolean).join(" ");
export const websiteUrl = (w: string) => { const t = w.trim(); return t ? validUrl(/^https?:\/\//i.test(t) ? t : `https://${t}`) : ""; };

export const DEFAULT_TERMS = [
  "Kindly arrange 100% advance payment to confirm your order.",
  "Please allow 2–3 business days for preparation after payment is received.",
  "Estimated shipping time is 5–7 business days after dispatch.",
  "Please note that diamond dimensions and carat weight may vary slightly.",
  "We appreciate your understanding regarding any courier or customs delays.",
].join("\n");

export const COMPANY: CompanyInfo = {
  name: "LEPDO",
  logo: "",
  logoW: 1380,
  logoH: 596,
  website: "lepdodiamonds.com",
  thanks1: "Thank you for your trust in LEPDO.",
  thanks2: "Together, we grow through trust, quality and lasting partnerships.",
  iec: "NACPS0875L",
  gstin: "24NACPS0875L1Z2",
  mobile: "+91 9638551535",
  address1: "B-902 Pragati IT PARK - SURAT, INDIA",
  address2: "Elmwood Park, New Jersey, USA",
};

/** Legacy browser keys — read only once to import old local data into the cloud. */
export const DEFAULTS_KEY = "lepdo.company.default";
export type CompanyDefaults = { company: CompanyInfo; terms: string };
export const builtinDefaults = (): CompanyDefaults => ({ company: { ...COMPANY }, terms: DEFAULT_TERMS });
export const companyOf = (inv: Invoice): CompanyInfo => ({ ...COMPANY, ...inv.company });
/** Logo box (mm) fitted inside 44 × 22 keeping proportions */
export const logoBox = (c: CompanyInfo) => {
  const ar = c.logoW > 0 && c.logoH > 0 ? c.logoW / c.logoH : 1380 / 596;
  let w = 44, h = w / ar;
  if (h > 22) { h = 22; w = h * ar; }
  return { w, h };
};
export const validUrl = (u: string) => {
  try { const x = new URL(u.trim()); return x.protocol === "http:" || x.protocol === "https:" ? x.href : ""; } catch { return ""; }
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const newRow = (): DiamondRow => ({
  id: uid(),
  description: "",
  link: "",
  hsn: "71023910",
  stone: "Lab-Grown Diamond",
  type: "",
  shape: "",
  size: "",
  sizeUnit: "ct",
  colour: "",
  clarity: "",
  cps: "",
  certificate: "",
  fluorescence: "None",
  wtPerPcs: "",
  pcs: "1",
  totalWt: "",
  pricePerCt: "",
});

export const newInvoice = (d: CompanyDefaults = builtinDefaults()): Invoice => {
  return {
  id: uid(),
  customerName: "",
  customerAddress: "",
  invoiceNumber: `LEP-Q-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
  invoiceDate: todayISO(),
  sellerName: "LEPDO",
  currency: "USD",
  rows: [newRow()],
  discountType: "percent",
  discountValue: "",
  shipping: "",
  otherLabel: "Insurance / Certification Fee",
  otherCharges: "",
  showSecondary: false,
  secondaryCurrency: "INR",
  exchangeRate: "",
  terms: d.terms,
  company: d.company,
  updatedAt: Date.now(),
  };
};

const num = (v: string) => {
  const n = parseFloat(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
export const round = (x: number, d: number) => {
  const f = 10 ** d;
  return Math.round((x + Number.EPSILON) * f) / f;
};

/** A field counts as not entered when it is empty or only spaces. */
export const isBlank = (v: string | undefined) => (v ?? "").trim() === "";
/** Numeric value of an entered field; null when blank or not a number. Negative entries count as 0. */
export const enteredNum = (v: string | undefined): number | null => {
  if (isBlank(v)) return null;
  const n = Number(String(v).trim());
  return Number.isFinite(n) ? Math.max(0, n) : null;
};

/**
 * Numbers used for sums. Blank fields count as 0 here, but never show as 0 or 1 in the table:
 * the *Text helpers below keep them blank. A typed 0 stays 0 everywhere.
 */
export const rowCalc = (r: DiamondRow) => {
  const pcsN = enteredNum(r.pcs);
  const pcs = pcsN === null ? 0 : Math.floor(pcsN);
  const wt = enteredNum(r.wtPerPcs);
  // Total Wt is the entered value. Legacy rows saved before this field existed (undefined) derive it from Wt/Pcs × Pcs.
  const total = r.totalWt !== undefined ? enteredNum(r.totalWt) : (wt !== null && pcsN !== null ? round(wt, 4) * pcs : null);
  const totalWt = total === null ? 0 : round(total, 4);
  const price = enteredNum(r.pricePerCt);
  const amount = price === null ? 0 : round(totalWt * round(price, 2), 2);
  return { pcs, totalWt, amount };
};

export const invoiceCalc = (inv: Invoice) => {
  let pcs = 0, carats = 0, subtotal = 0;
  for (const r of inv.rows) {
    const c = rowCalc(r);
    pcs += c.pcs; carats += c.totalWt; subtotal += c.amount;
  }
  carats = round(carats, 4);
  subtotal = round(subtotal, 2);
  const dv = num(inv.discountValue);
  let discount = inv.discountType === "percent" ? round((subtotal * Math.min(dv, 100)) / 100, 2) : round(dv, 2);
  discount = Math.min(discount, subtotal);
  const shipping = round(num(inv.shipping), 2);
  const other = round(num(inv.otherCharges), 2);
  const grand = round(subtotal - discount + shipping + other, 2);
  const rate = num(inv.exchangeRate);
  const converted = round(grand * rate, 2);
  return { pcs, carats, subtotal, discount, shipping, other, grand, rate, converted };
};

export const fmtMoney = (n: number, cur: string) =>
  `${cur} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fmtNum = (n: number, d = 2) =>
  n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmtCt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export const fmtDate = (iso: string) => {
  if (!iso) return "";
  const [y = 2000, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export const sizeText = (r: DiamondRow) => { const v = (r.size ?? "").trim(); return !v ? "" : /^[\d.]+$/.test(v) ? `${v} ${r.sizeUnit}` : v; };
export const DOC_TYPES = ["Quotation", "Proforma Invoice", "Invoice"] as const;
export const docTitle = (inv: { docType?: string }) => (inv.docType || "Quotation").toUpperCase();
/** Move only recognisable legacy stone names; leave unknown/missing types untouched. */
export const migrateStoneRows = (inv: Invoice): Invoice => ({
  ...inv,
  rows: (inv.rows ?? []).map((r) => {
    if (r.stone !== undefined) return r;
    const type = (r.type ?? "").trim();
    const names: Record<string, string> = {
      "lab-grown diamond": "Lab-Grown Diamond", moissanite: "Moissanite",
      gemstone: "Gemstone", "natural diamond": "Natural Diamond",
    };
    const compound = /^(CVD|HPHT)\s+Lab-Grown Diamond$/i.exec(type);
    if (compound) return { ...r, stone: "Lab-Grown Diamond", type: compound[1]?.toUpperCase() ?? "" };
    const stone = names[type.toLowerCase()];
    return stone ? { ...r, stone, type: "" } : { ...r, stone: "" };
  }),
});
export const termsList = (t: string) => t.split("\n").map((s) => s.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);

/* ---------- Shared page layout (mm) — used by both the preview and the PDF so page breaks match ---------- */
export const PAGE = { W: 297, H: 210, M: 12, headerH: 60, contHeaderH: 16, theadH: 9, tfootH: 7 };
export const COL_WIDTHS = [6, 30, 15, 22, 11, 16, 13, 12, 12, 20, 24, 14, 15, 8, 16, 19, 20];
export const COL_HEADS = (cur: string) => ["Sr.", "Description & Link", "HSN Code", "Stone", "Type", "Shape", "Size", "Colour", "Clarity", "Cut / Pol / Sym", "Certificate", "Fluor.", "Wt/Pcs (ct)", "Pcs", "Total Wt (ct)", `Price/Ct (${cur})`, `Amount (${cur})`];
/** Table body line height (mm) for 7pt text at 1.15 line-height; preview uses the same. */
export const ROW_LH = 7 * 1.15 * 0.3528;
/** Table content must end above this y (mm): 4mm clear of the footer rule at H-10. */
export const CONTENT_BOTTOM = PAGE.H - 14;
/** On the final page with a gratitude message, the summary must end above this y (mm). */
export const CONTENT_BOTTOM_THANKS = PAGE.H - 23;

/**
 * Number of lines text takes when wrapped to widthMm at pt (Helvetica, same metrics as the PDF).
 * Uses jsPDF's own word-wrap so the preview and the PDF agree on every row height.
 */
let measurer: jsPDF | undefined;
export const wrapCount = (text: string, widthMm: number, pt: number, bold = false) => {
  const doc = (measurer ??= new jsPDF({ unit: "mm", format: "a4" }));
  doc.setFont("helvetica", bold ? "bold" : "normal");
  doc.setFontSize(pt);
  let lines = 0;
  for (const para of (text || "").split("\n")) lines += Math.max(1, doc.splitTextToSize(para, widthMm).length);
  return Math.max(1, lines);
};
/* Table text for the computed cells: a blank input stays blank, a typed 0 shows as 0. */
export const wtPerPcsText = (r: DiamondRow) => { const w = enteredNum(r.wtPerPcs); return w === null ? "" : fmtCt(w); };
export const pcsText = (r: DiamondRow) => (enteredNum(r.pcs) === null ? "" : String(rowCalc(r).pcs));
export const totalWtText = (r: DiamondRow) => {
  const entered = r.totalWt !== undefined ? enteredNum(r.totalWt) !== null : enteredNum(r.wtPerPcs) !== null && enteredNum(r.pcs) !== null;
  return entered ? fmtCt(rowCalc(r).totalWt) : "";
};
export const priceText = (r: DiamondRow) => { const p = enteredNum(r.pricePerCt); return p === null ? "" : fmtNum(p); };
export const amountText = (r: DiamondRow) => (totalWtText(r) === "" || enteredNum(r.pricePerCt) === null ? "" : fmtNum(rowCalc(r).amount));

export const rowCells = (r: DiamondRow) => [r.description, r.hsn, r.stone ?? "", r.type, r.shape ?? "", sizeText(r), r.colour, r.clarity, r.cps, r.certificate, r.fluorescence,
  wtPerPcsText(r), pcsText(r), totalWtText(r), priceText(r), amountText(r)];
/**
 * Columns shown in the preview/PDF: Sr., Description, Pcs, Total Wt and Amount always; every other column
 * only when at least one row has data in it. Widths are scaled so the table still spans the full page width.
 */
export const colLayout = (inv: Invoice) => {
  const ALWAYS = new Set([0, 1, 13, 14, 16]);
  const cells = inv.rows.map(rowCells);
  const cols = COL_WIDTHS.map((_, i) => i).filter((i) => ALWAYS.has(i) || cells.some((c) => (c[i - 1] ?? "").trim() !== ""));
  const total = COL_WIDTHS.reduce((a, b) => a + b, 0);
  const kept = cols.reduce((a, i) => a + COL_WIDTHS[i]!, 0);
  const widths = COL_WIDTHS.map((w, i) => (cols.includes(i) ? (w * total) / kept : w));
  return { cols, widths, span: cols.filter((i) => i <= 12).length, hasPrice: cols.includes(15) };
};
/** Height of the "View Diamond ↗" line under a description, measured in the preview (incl. its top gap). */
const LINK_LINE_MM = 3.4;
/** Rendered height (mm) of one table row, including its 0.3mm border. Used to paginate the PDF and preview alike. */
export const rowHeight = (r: DiamondRow, widths: number[] = COL_WIDTHS) => {
  const cells = rowCells(r);
  let otherLines = 1;
  cells.forEach((v, k) => {
    if (k === 0) return;
    otherLines = Math.max(otherLines, wrapCount(v, widths[k + 1]! - 3, 7, k === 15));
  });
  const descLines = wrapCount(cells[0] ?? "", widths[1]! - 3, 7);
  const descH = 4 + descLines * ROW_LH + (validUrl(r.link) ? LINK_LINE_MM : 0);
  return Math.max(7, 4 + otherLines * ROW_LH, descH) + 0.3;
};

export const NOTES_W = 150;
export const NOTE_LH = 3.6;
export const noteLines = (s: string, i: number) => wrapCount(`${i + 1}.  ${s}`, NOTES_W, 7.5);

export const summaryLines = (inv: Invoice) => {
  const t = invoiceCalc(inv);
  const lines: [string, string][] = [["Subtotal", fmtMoney(t.subtotal, inv.currency)]];
  if (t.discount > 0) lines.push([`Discount${inv.discountType === "percent" ? ` (${inv.discountValue}%)` : ""}`, `- ${fmtMoney(t.discount, inv.currency)}`]);
  const partner = (inv.shippingPartner ?? "").trim();
  if (t.shipping > 0) lines.push([`Shipping Charges${partner ? ` (${partner})` : ""}`, fmtMoney(t.shipping, inv.currency)]);
  if (t.other > 0) lines.push([inv.otherLabel || "Other Charges", fmtMoney(t.other, inv.currency)]);
  return lines;
};
/** Height of the terms/summary block (excluding the 6mm gap above it), as drawn in the PDF and preview. */
export const summaryH = (inv: Invoice) => {
  const t = invoiceCalc(inv);
  const terms = 10 + termsList(inv.terms).reduce((a, s, i) => a + noteLines(s, i) * NOTE_LH + 1, 0);
  const totals = summaryLines(inv).length * 6 + 12 + (inv.showSecondary && t.rate > 0 ? 6 : 0);
  return Math.max(terms, totals);
};

/**
 * Split rows into pages using rendered row heights: each page takes as many whole rows as fit, the
 * TOTAL row follows the last item, and the terms/totals follow it when they fit (otherwise they start the
 * next page). Used by both the preview and the PDF so the two always match.
 */
export const paginate = (inv: Invoice) => {
  const { H, M, headerH, contHeaderH, theadH, tfootH } = PAGE;
  const co = companyOf(inv);
  const lastBottom = co.thanks1 || co.thanks2 ? CONTENT_BOTTOM_THANKS : CONTENT_BOTTOM;
  const firstTop = M + headerH, contTop = M + contHeaderH;
  /** Vertical room for body rows on a page that starts at `top` and must end at `bottom` (table head repeats on each page). */
  const room = (top: number, bottom: number) => bottom - top - theadH;
  const { widths } = colLayout(inv);
  const hs = inv.rows.map((r) => rowHeight(r, widths));

  // Greedy fill: each page takes as many whole rows as fit.
  const pages: number[][] = [];
  let cur: number[] = [], used = 0, top = firstTop;
  hs.forEach((h, i) => {
    if (cur.length && used + h > room(top, CONTENT_BOTTOM)) { pages.push(cur); cur = []; used = 0; top = contTop; }
    cur.push(i); used += h;
  });

  // The TOTAL row always sits under the last item (moving that item to a new page only if the total cannot fit).
  while (cur.length > 1 && used + tfootH > room(top, lastBottom)) {
    const moved = cur.pop()!;
    pages.push(cur); cur = [moved]; used = hs[moved]!; top = contTop;
  }
  // Terms + totals follow right after the last item when they fit; otherwise they start a new page.
  const summarySeparate = used + tfootH + 6 + summaryH(inv) > room(top, lastBottom);
  pages.push(cur);
  return { pages, summarySeparate, total: pages.length + (summarySeparate ? 1 : 0) };
};
