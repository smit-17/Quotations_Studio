import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RowCells } from "@/components/invoice/RowEditor";
import {
  amountText, invoiceCalc, newInvoice, newRow, pcsText, priceText, rowCalc, rowCells, totalWtText, wtPerPcsText, type DiamondRow,
} from "@/lib/invoice";

afterEach(() => cleanup());

/** A row with every numeric field blank, as a user sees it after clearing the inputs. */
const blankRow = (over: Partial<DiamondRow> = {}): DiamondRow => ({ ...newRow(), wtPerPcs: "", pcs: "", totalWt: "", pricePerCt: "", ...over });

const renderCells = (row: DiamondRow) => {
  const onChange = vi.fn();
  const { container } = render(<table><tbody><tr><RowCells row={row} onChange={onChange} /></tr></tbody></table>);
  const input = (label: string) => container.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement;
  return { onChange, input };
};

describe("blank values", () => {
  it("shows blank Pcs, Total Wt, Price and Amount in the table text", () => {
    const r = blankRow();
    expect(wtPerPcsText(r)).toBe("");
    expect(pcsText(r)).toBe("");
    expect(totalWtText(r)).toBe("");
    expect(priceText(r)).toBe("");
    expect(amountText(r)).toBe("");
    const cells = rowCells(r);
    expect(cells.slice(11, 16)).toEqual(["", "", "", "", ""]);
  });

  it("never turns blank Pcs into 1 in the table", () => {
    expect(pcsText(blankRow({ wtPerPcs: "3", totalWt: "3" }))).toBe("");
    expect(pcsText(blankRow({ pcs: "   " }))).toBe("");
  });

  it("keeps Amount blank when Price is blank even if Total Wt is entered", () => {
    expect(amountText(blankRow({ totalWt: "5" }))).toBe("");
  });

  it("counts blank fields as 0 in the subtotal and pieces", () => {
    const inv = { ...newInvoice(), rows: [blankRow(), { ...newRow(), wtPerPcs: "2", pcs: "2", totalWt: "2", pricePerCt: "10" }] };
    const t = invoiceCalc(inv);
    expect(t.pcs).toBe(2);
    expect(t.carats).toBe(2);
    expect(t.subtotal).toBe(20);
  });

  it("does not auto-fill Total Wt while Pcs or Wt/Pcs is blank", () => {
    const a = renderCells(blankRow({ wtPerPcs: "3", pcs: "2", totalWt: "" }));
    fireEvent.change(a.input("Total pieces"), { target: { value: "" } });
    expect(a.onChange).toHaveBeenLastCalledWith({ pcs: "" });

    const b = renderCells(blankRow({ wtPerPcs: "3", pcs: "4", totalWt: "" }));
    fireEvent.change(b.input("Weight per piece (reference)"), { target: { value: "" } });
    expect(b.onChange).toHaveBeenLastCalledWith({ wtPerPcs: "" });
  });

  it("leaves a manual Total Wt alone when Pcs is cleared", () => {
    const { onChange, input } = renderCells(blankRow({ wtPerPcs: "3", pcs: "4", totalWt: "7.5" }));
    fireEvent.change(input("Total pieces"), { target: { value: "" } });
    expect(onChange).toHaveBeenLastCalledWith({ pcs: "" });
  });
});

describe("zero values", () => {
  it("shows a typed 0 Pcs as 0, not 1", () => {
    const r = { ...newRow(), wtPerPcs: "3", pcs: "0", totalWt: "0", pricePerCt: "10" };
    expect(pcsText(r)).toBe("0");
    expect(rowCalc(r).pcs).toBe(0);
  });

  it("shows a typed 0 Wt/Pcs and 0 Price as 0.000 and 0.00", () => {
    expect(wtPerPcsText({ ...newRow(), wtPerPcs: "0" })).toBe("0.000");
    expect(priceText({ ...newRow(), pricePerCt: "0" })).toBe("0.00");
    expect(amountText({ ...newRow(), totalWt: "5", pricePerCt: "0" })).toBe("0.00");
  });

  it("gives Total Wt 0 when Wt/Pcs and Pcs are valid and Pcs is 0", () => {
    const { onChange, input } = renderCells(blankRow({ wtPerPcs: "3", pcs: "4", totalWt: "12" }));
    fireEvent.change(input("Total pieces"), { target: { value: "0" } });
    expect(onChange).toHaveBeenLastCalledWith({ pcs: "0", totalWt: "0" });
  });

  it("a typed 0 Total Wt is kept as 0 and shows as 0.000", () => {
    expect(totalWtText({ ...newRow(), totalWt: "0" })).toBe("0.000");
  });
});

describe("positive values", () => {
  it("auto-calculates Total Wt = Wt/Pcs × Pcs when both are valid", () => {
    const { onChange, input } = renderCells(blankRow({ wtPerPcs: "3", pcs: "1", totalWt: "" }));
    fireEvent.change(input("Total pieces"), { target: { value: "4" } });
    expect(onChange).toHaveBeenLastCalledWith({ pcs: "4", totalWt: "12" });
  });

  it("calculates Amount = Total Wt × Price", () => {
    const r = { ...newRow(), wtPerPcs: "3", pcs: "4", totalWt: "12", pricePerCt: "10" };
    expect(totalWtText(r)).toBe("12.000");
    expect(amountText(r)).toBe("120.00");
  });

  it("keeps Total Wt editable and does not overwrite it on a plain edit", () => {
    const { onChange, input } = renderCells(blankRow({ wtPerPcs: "3", pcs: "4", totalWt: "12" }));
    const total = input("Total weight (ct)");
    expect(total.readOnly).toBe(false);
    expect(total.disabled).toBe(false);
    fireEvent.change(total, { target: { value: "7.5" } });
    expect(onChange).toHaveBeenLastCalledWith({ totalWt: "7.5" });
  });

  it("derives Total Wt for legacy rows that have no saved Total Wt field", () => {
    const legacy: DiamondRow = { ...newRow(), wtPerPcs: "2", pcs: "3", pricePerCt: "1" };
    delete legacy.totalWt;
    expect(totalWtText(legacy)).toBe("6.000");
    expect(rowCalc(legacy).totalWt).toBe(6);
  });
});
