import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RowCells } from "@/components/invoice/RowEditor";
import { invoiceCalc, newInvoice, newRow, rowCalc, type DiamondRow } from "@/lib/invoice";

afterEach(() => cleanup());

const base = (over: Partial<DiamondRow>): DiamondRow => ({ ...newRow(), pricePerCt: "10", ...over });

describe("rowCalc pieces", () => {
  it("keeps a typed 0 Pcs as 0 and counts it as 0 in invoice totals", () => {
    expect(rowCalc(base({ pcs: "0", totalWt: "1" })).pcs).toBe(0);
    const inv = { ...newInvoice(), rows: [base({ pcs: "0", totalWt: "1" }), base({ pcs: "2", totalWt: "1" })] };
    expect(invoiceCalc(inv).pcs).toBe(2);
  });

  it("falls back to 1 only for blank or invalid Pcs", () => {
    expect(rowCalc(base({ pcs: "" })).pcs).toBe(1);
    expect(rowCalc(base({ pcs: "abc" })).pcs).toBe(1);
    expect(rowCalc(base({ pcs: "4" })).pcs).toBe(4);
  });
});

describe("rowCalc total weight", () => {
  it("uses the manual Total Wt when it is set", () => {
    const c = rowCalc(base({ wtPerPcs: "3", pcs: "4", totalWt: "5" }));
    expect(c.totalWt).toBe(5);
  });
});

describe("RowCells input behaviour", () => {
  const renderCells = (row: DiamondRow) => {
    const onChange = vi.fn();
    const { container } = render(
      <table><tbody><tr><RowCells row={row} onChange={onChange} /></tr></tbody></table>,
    );
    return { container, onChange };
  };

  it("auto-fills Total Wt = Wt/Pcs × Pcs when Pcs changes", () => {
    const { container, onChange } = renderCells(base({ wtPerPcs: "3", pcs: "1", totalWt: "" }));
    fireEvent.change(container.querySelector('input[aria-label="Total pieces"]')!, { target: { value: "4" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ pcs: "4", totalWt: "12" }));
  });

  it("auto-fills Total Wt when Wt/Pcs changes", () => {
    const { container, onChange } = renderCells(base({ wtPerPcs: "", pcs: "4", totalWt: "" }));
    fireEvent.change(container.querySelector('input[aria-label="Weight per piece (reference)"]')!, { target: { value: "3" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ wtPerPcs: "3", totalWt: "12" }));
  });

  it("gives Total Wt 0 when Pcs is entered as 0", () => {
    const { container, onChange } = renderCells(base({ wtPerPcs: "3", pcs: "4", totalWt: "12" }));
    fireEvent.change(container.querySelector('input[aria-label="Total pieces"]')!, { target: { value: "0" } });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ pcs: "0", totalWt: "0" }));
  });

  it("keeps Total Wt editable (not read-only) and does not overwrite it on a plain edit", () => {
    const { container, onChange } = renderCells(base({ wtPerPcs: "3", pcs: "4", totalWt: "12" }));
    const total = container.querySelector('input[aria-label="Total weight (ct)"]') as HTMLInputElement;
    expect(total.readOnly).toBe(false);
    expect(total.disabled).toBe(false);
    fireEvent.change(total, { target: { value: "7.5" } });
    expect(onChange).toHaveBeenLastCalledWith({ totalWt: "7.5" });
  });
});
