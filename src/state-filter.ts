import { html, type TemplateResult } from "lit";
import type { StateFilter } from "./types.js";

export const FILTER_LABEL: Record<StateFilter, string> = {
  PRE: "Pre",
  IN: "Live",
  POST: "Post",
  SPECIAL: "Special",
};

const FILTERS = (Object.keys(FILTER_LABEL) as StateFilter[]).map(
  (f) => [f, FILTER_LABEL[f]] as const
);

/** the selected game-state filter; holds no hass/config, the card re-renders via `onChange`. */
export class StateFilterControl {
  private _value: StateFilter | undefined;

  constructor(private readonly _onChange: () => void) {}

  get value(): StateFilter | undefined {
    return this._value;
  }

  reset(): void {
    this._value = undefined;
  }

  toggle(filter: StateFilter): void {
    this._value = this._value === filter ? undefined : filter;
    this._onChange();
  }

  buttons(): TemplateResult {
    return html`<span class="filter-ctrls"
      >${FILTERS.map(([f, label]) => {
        const on = this._value === f;
        return html`<button
          class="filter-btn ${label.toLowerCase()}${on ? " active" : ""}"
          title=${label}
          aria-label=${label}
          aria-pressed=${on ? "true" : "false"}
          @click=${() => this.toggle(f)}
        ></button>`;
      })}</span
    >`;
  }
}
