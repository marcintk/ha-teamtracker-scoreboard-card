import { html, nothing, type TemplateResult } from "lit";
import { rotationLength } from "./layout.js";
import { CancelableTimer } from "./timer.js";
import type { CardConfig, StateFilter } from "./types.js";
import { DEFAULT_SLIDE_SEC } from "./utils.js";

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
}

function slideBtn(label: string, onClick: () => void, extra: string): TemplateResult {
  // every icon is a CSS shape keyed off `extra` (nav prev/next, toggle) — the
  // button carries no text
  return html`<button
    class="slide-btn ${extra}"
    title=${label}
    aria-label=${label}
    @click=${onClick}
  ></button>`;
}

export const FILTER_LABEL: Record<StateFilter, string> = {
  PRE: "Pre",
  IN: "Live",
  POST: "Post",
  SPECIAL: "Special",
};

const FILTERS = (Object.keys(FILTER_LABEL) as StateFilter[]).map(
  (f) => [f, FILTER_LABEL[f]] as const
);

/** slide rotation state + timer; holds no hass/config, the card re-renders via `onChange`. */
export class Carousel {
  private _timer = new CancelableTimer();
  private _index = 0;
  private _paused = false;
  private _count = 0;
  private _sec = DEFAULT_SLIDE_SEC;
  private _filter: StateFilter | undefined;
  private _showButtons = true;

  constructor(
    private readonly _onChange: () => void,
    private readonly _reducedMotion: () => boolean = prefersReducedMotion
  ) {}

  configure(config: CardConfig | null): void {
    this._count = rotationLength(config?.sections ?? []);
    const s = config?.slide_sec;
    // a missing / non-positive value falls back to 45
    this._sec = typeof s === "number" && s > 0 ? s : DEFAULT_SLIDE_SEC;
    this._index = 0;
    this._filter = undefined;
    this._showButtons = config?.show_buttons !== false;
    this._paused = this._showButtons && this._reducedMotion();
    this.stop();
  }

  /** at least one `section.group` number shared by two or more sections. */
  get active(): boolean {
    return this._count >= 2;
  }

  get index(): number {
    return this._index;
  }

  get stateFilter(): StateFilter | undefined {
    return this._filter;
  }

  get paused(): boolean {
    return this._paused;
  }

  /** idempotent: _render calls it every time, and restarting would reset the countdown. */
  sync(): void {
    const shouldRun = this.active && !this._paused;
    if (shouldRun && !this._timer.active) {
      this._timer.start(this._sec * 1000, () => {
        this._index = (this._index + 1) % this._count;
        this._onChange();
      });
    } else if (!shouldRun && this._timer.active) {
      this.stop();
    }
  }

  stop(): void {
    this._timer.stop();
  }

  step(dir: number): void {
    if (this._count < 2) return;
    this._index = (((this._index + dir) % this._count) + this._count) % this._count;
    this._paused = true;
    this.sync();
    this._onChange();
  }

  toggle(): void {
    this._paused = !this._paused;
    this.sync();
    this._onChange();
  }

  toggleFilter(filter: StateFilter): void {
    this._filter = this._filter === filter ? undefined : filter;
    this._onChange();
  }

  controls(): TemplateResult | typeof nothing {
    if (!this._showButtons) return nothing;
    const p = this._paused;
    const slideCtrls = this.active
      ? html`<span class="slide-ctrls${p ? " paused" : ""}"
          >${slideBtn("Previous section", () => this.step(-1), "nav prev")}${slideBtn(
            p ? "Resume rotation" : "Stop rotation",
            () => this.toggle(),
            p ? "toggle paused" : "toggle"
          )}${slideBtn("Next section", () => this.step(1), "nav next")}</span
        >`
      : nothing;
    return html`<span class="header-ctrls"
      ><span class="filter-ctrls"
        >${FILTERS.map(([f, label]) => {
          const on = this._filter === f;
          return html`<button
            class="filter-btn ${label.toLowerCase()}${on ? " active" : ""}"
            title=${label}
            aria-label=${label}
            aria-pressed=${on ? "true" : "false"}
            @click=${() => this.toggleFilter(f)}
          ></button>`;
        })}</span
      >${slideCtrls}</span
    >`;
  }
}
