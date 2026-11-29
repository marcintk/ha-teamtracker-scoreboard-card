import { render } from "lit";
import { describe, expect, it, vi } from "vitest";
import { FILTER_LABEL, StateFilterControl } from "../../src/state-filter.js";

describe("StateFilterControl", () => {
  const make = () => {
    const onChange = vi.fn();
    return { f: new StateFilterControl(onChange), onChange };
  };

  it("toggle sets, switches and clears the value, notifying each time", () => {
    const { f, onChange } = make();
    expect(f.value).toBeUndefined();
    f.toggle("IN");
    expect(f.value).toBe("IN");
    f.toggle("POST");
    expect(f.value).toBe("POST");
    f.toggle("POST");
    expect(f.value).toBeUndefined();
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("reset clears the value without notifying", () => {
    const { f, onChange } = make();
    f.toggle("IN");
    onChange.mockClear();
    f.reset();
    expect(f.value).toBeUndefined();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("buttons() renders one button per state and marks only the active one", () => {
    const { f } = make();
    const host = document.createElement("div");
    const btns = () => [...host.querySelectorAll<HTMLButtonElement>(".filter-btn")];
    render(f.buttons(), host);
    expect(btns()).toHaveLength(Object.keys(FILTER_LABEL).length);
    expect(btns().some((b) => b.classList.contains("active"))).toBe(false);
    f.toggle("IN");
    render(f.buttons(), host);
    const active = btns().filter((b) => b.classList.contains("active"));
    expect(active).toHaveLength(1);
    expect(active[0]?.getAttribute("aria-pressed")).toBe("true");
  });

  it("clicking a button toggles its filter", () => {
    const { f, onChange } = make();
    const host = document.createElement("div");
    render(f.buttons(), host);
    host.querySelector<HTMLButtonElement>(".filter-btn.live")?.click();
    expect(f.value).toBe("IN");
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
