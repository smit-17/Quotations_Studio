import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { amountText, combineCert, combineCps, enteredNum, priceText, rowCalc, round, totalWtText, type DiamondRow } from "@/lib/invoice";
import { Combo } from "./Combo";
import type { OptionKey } from "@/lib/options";

type Patch = (patch: Partial<DiamondRow>) => void;

/** Shared change logic: keeps combined Cut/Pol/Sym + Certificate text and Stone→Type N/A behaviour. */
const comboPatch = (row: DiamondRow, k: keyof DiamondRow, v: string): Partial<DiamondRow> => {
  const n = { ...row, [k]: v };
  // Total Wt = Wt/Pcs × Pcs, only when both are valid numbers; it stays manually editable afterwards.
  if (k === "wtPerPcs" || k === "pcs") {
    const wt = enteredNum(n.wtPerPcs), p = enteredNum(n.pcs);
    if (wt !== null && p !== null) return { [k]: v, totalWt: String(round(wt * Math.floor(p), 4)) };
  }
  if (k === "stone") return { stone: v, ...(v === "Moissanite" || v === "Gemstone" || v === "Natural Diamond" ? { type: "N/A" } : v === "Lab-Grown Diamond" && row.type === "N/A" ? { type: "" } : {}) };
  if (k === "cut" || k === "polish" || k === "symmetry") return { [k]: v, cps: combineCps(n) };
  if (k === "certLab" || k === "certNo") return { [k]: v, certificate: combineCert(n) };
  return { [k]: v };
};
/** Input value for Total Wt. Legacy rows (no saved field) show the derived weight; otherwise the entered text. */
const wtValue = (row: DiamondRow) => (row.totalWt !== undefined ? row.totalWt : (totalWtText(row) === "" ? "" : String(rowCalc(row).totalWt)));

/** Mobile / tablet: all fields editable directly inside the card. */
export function RowCardEditor({ row, currency, onChange }: { row: DiamondRow; currency: string; onChange: Patch }) {
  const F =(label: string, k: keyof DiamondRow, p: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input value={k === "totalWt" ? wtValue(row) : (row[k] as string) ?? ""} onChange={(e) => onChange(comboPatch(row, k, e.target.value))} {...p} />
    </div>
  );
  const C = (label: string, k: keyof DiamondRow, group: OptionKey) => (
    <Combo label={label} group={group} value={(row[k] as string) ?? ""} onChange={(v) => onChange(comboPatch(row, k, v))} />
  );
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">{F("Description", "description", { id: `desc-${row.id}`, placeholder: "Round brilliant solitaire" })}</div>
      <div className="sm:col-span-2">{F("Product link (optional)", "link", { type: "url", inputMode: "url", placeholder: "https://…" })}</div>
      {C("HSN Code", "hsn", "hsn")}
      {C("Stone", "stone", "stone")}
      {C("Type", "type", "type")}
      {C("Shape", "shape", "shape")}
      <div className="grid grid-cols-[1fr_96px] gap-2">
        {F("Size", "size", { placeholder: "e.g. 3×4 MM, 7.09 CT" })}
        {C("Unit", "sizeUnit", "sizeUnit")}
      </div>
      {C("Colour", "colour", "colour")}
      {C("Clarity", "clarity", "clarity")}
      {C("Fluorescence", "fluorescence", "fluorescence")}
      <div className="grid grid-cols-3 gap-2 sm:col-span-2">
        {C("Cut", "cut", "cut")}{C("Polish", "polish", "polish")}{C("Symmetry", "symmetry", "symmetry")}
      </div>
      {C("Certificate Lab", "certLab", "certLab")}
      {F("Certificate Number", "certNo")}
      <div className="grid grid-cols-2 gap-2 sm:col-span-2">
        {F("Weight per Piece (ct) — reference only", "wtPerPcs", { type: "number", inputMode: "decimal", step: "0.0001", min: 0 })}
        {F("Total Pieces", "pcs", { type: "number", inputMode: "numeric", step: "1", min: 0 })}
        {F("Total Weight (ct)", "totalWt", { type: "number", inputMode: "decimal", step: "0.001", min: 0, placeholder: "0.000" })}
        {F(`Price per Carat (${currency})`, "pricePerCt", { type: "number", inputMode: "decimal", step: "0.01", min: 0 })}
      </div>
      <div className="rounded-md bg-navy px-3 py-2 text-center text-sm text-primary-foreground sm:col-span-2" aria-live="polite">
        {totalWtText(row) || "—"} ct × {currency} {priceText(row) || "—"}/ct = <b className="text-gold">{currency} {amountText(row) || "—"}</b>
      </div>
    </div>
  );
}

const cellIn = "h-7 px-1 text-[11px] md:text-[11px]";
const cellCombo = "h-7 pl-1 pr-5 text-[11px] md:text-[11px]";
/** Desktop: inline cells for one table row (excluding Sr. and action cells). */
export function RowCells({ row, onChange }: { row: DiamondRow; onChange: Patch }) {
  const I =(k: keyof DiamondRow, label: string, p: React.ComponentProps<typeof Input> = {}) => (
    <Input aria-label={label} value={k === "totalWt" ? wtValue(row) : (row[k] as string) ?? ""} onChange={(e) => onChange(comboPatch(row, k, e.target.value))} className={cellIn} {...p} />
  );
  const C = (k: keyof DiamondRow, label: string, group: OptionKey) => (
    <Combo ariaLabel={label} group={group} placeholder="—" value={(row[k] as string) ?? ""} onChange={(v) => onChange(comboPatch(row, k, v))} className={cellCombo} />
  );
  const num = (step: string) => ({ type: "number", step, min: 0, inputMode: "decimal" as const, className: `${cellIn} text-right` });
  return (
    <>
      <td className="p-0.5"><div className="space-y-1">{I("description", "Description", { id: `desc-${row.id}`, placeholder: "Description" })}{I("link", "Product link", { type: "url", placeholder: "https://… (link)" })}</div></td>
      <td className="p-0.5">{C("hsn", "HSN Code", "hsn")}</td>
      <td className="p-0.5">{C("stone", "Stone", "stone")}</td>
      <td className="p-0.5">{C("type", "Type", "type")}</td>
      <td className="p-0.5">{C("shape", "Shape", "shape")}</td>
      <td className="p-0.5"><div className="flex gap-1">{I("size", "Size", { placeholder: "3×4 MM" })}<div className="w-14 shrink-0">{C("sizeUnit", "Size unit", "sizeUnit")}</div></div></td>
      <td className="p-0.5">{C("colour", "Colour", "colour")}</td>
      <td className="p-0.5">{C("clarity", "Clarity", "clarity")}</td>
      <td className="p-0.5"><div className="grid grid-cols-3 gap-1">{C("cut", "Cut", "cut")}{C("polish", "Polish", "polish")}{C("symmetry", "Symmetry", "symmetry")}</div></td>
      <td className="p-0.5"><div className="space-y-1">{C("certLab", "Certificate lab", "certLab")}{I("certNo", "Certificate number", { placeholder: "Cert no." })}</div></td>
      <td className="p-0.5">{C("fluorescence", "Fluorescence", "fluorescence")}</td>
      <td className="p-0.5">{I("wtPerPcs", "Weight per piece (reference)", num("0.0001"))}</td>
      <td className="p-0.5">{I("pcs", "Total pieces", { ...num("1"), inputMode: "numeric", min: 0 })}</td>
      <td className="p-0.5">{I("totalWt", "Total weight (ct)", num("0.001"))}</td>
      <td className="p-0.5">{I("pricePerCt", "Price per carat", num("0.01"))}</td>
      <td className="px-1 text-right font-bold text-navy">{amountText(row)}</td>
    </>
  );
}
