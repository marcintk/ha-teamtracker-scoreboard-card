import { afterEach, describe, expect, it, vi } from "vitest";
import type { SportScoreboardCard } from "../../src/index.js";
import { baseAttrs, makeCard, makeHass, makeState, nbaSection } from "../toolkit/card-fixtures.js";
import { haCardStyle, useFakeTimers } from "../toolkit/toolkit.js";

const slideNba = { ...nbaSection, group: 1 };

describe("SportScoreboardCard slide mode", () => {
  describe("slide_sec carousel", () => {
    useFakeTimers();

    type SlideConfig = NonNullable<SportScoreboardCard["_config"]> & { slide_sec?: number };

    const nhlSection = {
      name: "NHL",
      prefix: "sensor.nhl_",
      limit: 5,
      special_teams: [] as string[],
      group: 1,
    };

    // In carousel mode the header wraps the name in `.section-title` alongside the
    // control buttons; stacked headers put the name directly in `.section-header`.
    const headerTexts = (c: SportScoreboardCard) =>
      Array.from(c.shadowRoot?.querySelectorAll(".section-header") ?? []).map(
        (el) => (el.querySelector(".section-title") ?? el).textContent
      );

    const twoSectionHass = () =>
      makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });

    it("keeps a pinned section visible and rotates the group, with controls on the first section", () => {
      const card = makeCard();
      card._config = {
        sections: [
          { ...nbaSection, name: "Pinned" },
          { ...nhlSection, name: "One", group: 1 },
          { ...nhlSection, name: "Two", group: 1 },
        ],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      card.hass = makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });
      expect(headerTexts(card)).toEqual(["Pinned", "One"]);
      expect(card.shadowRoot?.querySelectorAll(".slide-ctrls")).toHaveLength(1);
      expect(card.shadowRoot?.querySelector(".section-header.has-controls")?.textContent).toContain(
        "Pinned"
      );
      card._carousel.step(1);
      expect(headerTexts(card)).toEqual(["Pinned", "Two"]);
    });

    it("show_buttons: false hides the header controls", () => {
      const card = makeCard();
      card._config = { sections: [nbaSection], show_buttons: false } as SlideConfig;
      card.hass = makeHass({ "sensor.nba_lal": makeState("PRE", baseAttrs) });
      expect(card.shadowRoot?.querySelector(".header-ctrls")).toBeNull();
    });

    it("toggling a state filter before hass arrives does not render", () => {
      const card = makeCard();
      card._config = { sections: [nbaSection] } as SlideConfig;
      const spy = vi.spyOn(card, "_render");
      card._stateFilter.toggle("IN");
      expect(spy).not.toHaveBeenCalled();
    });

    it("does not rotate when a group has a single section", () => {
      const card = makeCard();
      card._config = {
        sections: [{ ...nbaSection }, nhlSection],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      expect(card._carousel.active).toBe(false);
    });

    it("renders every section header stacked when no section has a group", () => {
      const card = makeCard();
      card._config = { sections: [nbaSection, { ...nhlSection, group: undefined }] };
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();
      expect(headerTexts(card)).toEqual(["NBA", "NHL"]);
    });

    it("with a single section renders one header and arms no slide timer", () => {
      const card = makeCard();
      card._config = { sections: [slideNba], slide_sec: 30 } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = makeHass({ "sensor.nba_lal": makeState("PRE", baseAttrs) });
      card._render();
      expect(headerTexts(card)).toEqual(["NBA"]);
    });

    it("with two sections renders only the first section", () => {
      const card = makeCard();
      card._config = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();
      expect(headerTexts(card)).toEqual(["NBA"]);
    });

    it("auto-advances to the next section after slide_sec seconds", () => {
      const card = makeCard();
      card._config = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();

      vi.advanceTimersByTime(30_000);
      expect(headerTexts(card)).toEqual(["NHL"]);
    });

    it("wraps back to the first section after the last", () => {
      const card = makeCard();
      card._config = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();

      vi.advanceTimersByTime(30_000);
      expect(headerTexts(card)).toEqual(["NHL"]);
      vi.advanceTimersByTime(30_000);
      expect(headerTexts(card)).toEqual(["NBA"]);
    });

    it("keeps _slideIndex across a manual _render() call", () => {
      const card = makeCard();
      card._config = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._carousel.step(1);
      card._render();
      expect(headerTexts(card)).toEqual(["NHL"]);
      expect(card._carousel.index).toBe(1);
    });

    it("resets _slideIndex to 0 on setConfig", () => {
      const card = makeCard();
      const cfg = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
      } as SlideConfig;
      card.setConfig(cfg);
      card._carousel.step(1);
      expect(card._carousel.index).toBe(1);
      card.setConfig(cfg);
      expect(card._carousel.index).toBe(0);
    });

    it("clears _slideTimer on disconnectedCallback and it does not fire afterward", () => {
      const card = makeCard();
      card._hass = twoSectionHass();
      card.setConfig({
        sections: [slideNba, nhlSection],
        slide_sec: 30,
      } as SlideConfig);
      card._render();
      const renderSpy = vi.spyOn(card, "_render");

      card.disconnectedCallback();

      vi.advanceTimersByTime(60_000);
      expect(renderSpy).not.toHaveBeenCalled();
    });

    it("getCardSize returns the largest single section (not the sum) in carousel mode", () => {
      const carousel = makeCard();
      carousel._config = {
        sections: [
          { ...slideNba, limit: 10 },
          { ...nhlSection, limit: 4 },
        ],
        slide_sec: 30,
      } as SlideConfig;
      carousel._carousel.configure(carousel._config);
      // maxRows = 11; h = 28 + 2*5 gap = 38 => ceil(11 * 38 / 50) = ceil(8.36) = 9
      expect(carousel.getCardSize()).toBe(9);

      const stacked = makeCard();
      stacked._config = {
        sections: [
          { ...nbaSection, limit: 10 },
          { ...nhlSection, limit: 4, group: undefined },
        ],
      };
      stacked._carousel.configure(stacked._config);
      // sum: 16 rows * 38 = 608 => ceil(608 / 50) = 13
      expect(stacked.getCardSize()).toBe(13);
      expect(carousel.getCardSize()).toBeLessThan(stacked.getCardSize());
    });

    it("adds a tallest-member min-height to ha-card when height is unset", () => {
      const card = makeCard();
      card._config = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();
      const style = haCardStyle(card);
      // maxRows = 1 + 10 = 11; h = 28 + 2*5 padding => 11 * 38 = 418
      expect(style).toContain("min-height:418px");
    });

    it("factors layout.row_padding into the carousel min-height", () => {
      const card = makeCard();
      card._config = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
        layout: { row_padding: "10px" },
      } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();
      const style = haCardStyle(card);
      // h = 28 + 2*10 = 48 => 11 * 48 = 528
      expect(style).toContain("min-height:528px");
    });

    it("lets an explicit height win over the carousel min-height", () => {
      const card = makeCard();
      card._config = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
        layout: { height: "400px" },
      } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();
      const style = haCardStyle(card);
      expect(style).toContain("min-height:400px");
      expect(style).not.toContain("418px");
    });

    it("adds no carousel min-height when slide_sec is unset", () => {
      const card = makeCard();
      card._config = { sections: [nbaSection, { ...nhlSection, group: undefined }] };
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();
      const style = haCardStyle(card);
      expect(style).not.toContain("min-height");
    });
  });

  describe("slide_sec controls", () => {
    useFakeTimers();

    type SlideConfig = NonNullable<SportScoreboardCard["_config"]> & { slide_sec?: number };

    const nhlSection = {
      name: "NHL",
      prefix: "sensor.nhl_",
      limit: 5,
      special_teams: [] as string[],
      group: 1,
    };

    const twoSectionHass = () =>
      makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });

    const carouselCard = () => {
      const card = makeCard();
      card._config = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();
      return card;
    };

    const slideButtons = (c: SportScoreboardCard) =>
      Array.from(
        c.shadowRoot?.querySelectorAll<HTMLButtonElement>(".section-header button.slide-btn") ?? []
      );

    const ctrl = (c: SportScoreboardCard, title: string) =>
      c.shadowRoot?.querySelector<HTMLButtonElement>(`.section-header button[title="${title}"]`);

    const headerText = (c: SportScoreboardCard) =>
      c.shadowRoot?.querySelector(".section-header")?.textContent ?? "";

    it("renders exactly three slide-btn buttons in the header in carousel mode", () => {
      const card = carouselCard();
      const buttons = slideButtons(card);
      expect(buttons).toHaveLength(3);
      for (const b of buttons) expect(b.classList.contains("slide-btn")).toBe(true);
    });

    it("orders the buttons Previous / Stop / Next by title", () => {
      const card = carouselCard();
      const titles = slideButtons(card).map((b) => b.getAttribute("title"));
      expect(titles).toEqual(["Previous section", "Stop rotation", "Next section"]);
    });

    it("renders no header buttons when slide_sec is unset", () => {
      const card = makeCard();
      card._config = { sections: [nbaSection, { ...nhlSection, group: undefined }] };
      card._carousel.configure(card._config);
      card._hass = twoSectionHass();
      card._render();
      expect(slideButtons(card)).toHaveLength(0);
    });

    it("renders no header buttons with a single section even when slide_sec is set", () => {
      const card = makeCard();
      card._config = { sections: [slideNba], slide_sec: 30 } as SlideConfig;
      card._carousel.configure(card._config);
      card._hass = makeHass({ "sensor.nba_lal": makeState("PRE", baseAttrs) });
      card._render();
      expect(slideButtons(card)).toHaveLength(0);
    });

    it("clicking Next section advances to the second section", () => {
      const card = carouselCard();
      expect(headerText(card)).toContain("NBA");
      ctrl(card, "Next section")?.click();
      expect(headerText(card)).toContain("NHL");
    });

    it("clicking Next section on the last section wraps to the first", () => {
      const card = carouselCard();
      ctrl(card, "Next section")?.click();
      expect(headerText(card)).toContain("NHL");
      ctrl(card, "Next section")?.click();
      expect(headerText(card)).toContain("NBA");
    });

    it("clicking Previous section on the first section wraps to the last", () => {
      const card = carouselCard();
      ctrl(card, "Previous section")?.click();
      expect(headerText(card)).toContain("NHL");
    });

    it("clicking Next section pauses rotation and flips the toggle to Resume", () => {
      const card = carouselCard();
      ctrl(card, "Next section")?.click();
      expect(headerText(card)).toContain("NHL");

      vi.advanceTimersByTime(30_000);
      expect(headerText(card)).toContain("NHL");

      const toggle = ctrl(card, "Resume rotation");
      expect(toggle).not.toBeNull();
      expect(toggle?.classList.contains("paused")).toBe(true);
      expect(toggle?.textContent?.trim()).toBe("");
      expect(card._carousel.paused).toBe(true);
    });

    it("clicking the Stop toggle while rotating stops the timer", () => {
      const card = carouselCard();
      ctrl(card, "Stop rotation")?.click();

      vi.advanceTimersByTime(30_000);
      expect(headerText(card)).toContain("NBA");
      expect(card._carousel.paused).toBe(true);

      const toggle = ctrl(card, "Resume rotation");
      expect(toggle?.textContent?.trim()).toBe("");
      expect(toggle?.classList.contains("paused")).toBe(true);
    });

    it("clicking Resume after a pause restarts the timer", () => {
      const card = carouselCard();
      ctrl(card, "Stop rotation")?.click();
      vi.advanceTimersByTime(30_000);
      expect(headerText(card)).toContain("NBA");

      ctrl(card, "Resume rotation")?.click();
      expect(card._carousel.paused).toBe(false);

      vi.advanceTimersByTime(30_000);
      expect(headerText(card)).toContain("NHL");

      const toggle = ctrl(card, "Stop rotation");
      // stop / resume icons are CSS shapes, not glyphs — distinguish by class
      expect(toggle?.textContent?.trim()).toBe("");
      expect(toggle?.classList.contains("toggle")).toBe(true);
      expect(toggle?.classList.contains("paused")).toBe(false);
    });

    it("resets _slidePaused to false on setConfig", () => {
      const card = makeCard();
      const cfg = {
        sections: [slideNba, nhlSection],
        slide_sec: 30,
      } as SlideConfig;
      card.setConfig(cfg);
      card._carousel.step(1);
      expect(card._carousel.paused).toBe(true);
      card.setConfig(cfg);
      expect(card._carousel.paused).toBe(false);
    });
  });

  describe("slide_sec reduced motion", () => {
    useFakeTimers();
    afterEach(() => vi.unstubAllGlobals());

    type SlideConfig = NonNullable<SportScoreboardCard["_config"]> & { slide_sec?: number };

    const nhlSection = {
      name: "NHL",
      prefix: "sensor.nhl_",
      limit: 5,
      special_teams: [] as string[],
      group: 1,
    };

    const twoSectionHass = () =>
      makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });

    const ctrl = (c: SportScoreboardCard, title: string) =>
      c.shadowRoot?.querySelector<HTMLButtonElement>(`.section-header button[title="${title}"]`);

    const headerText = (c: SportScoreboardCard) =>
      c.shadowRoot?.querySelector(".section-header")?.textContent ?? "";

    const stubMatchMedia = (matches: (q: string) => boolean) =>
      vi.stubGlobal("matchMedia", (q: string) => ({
        matches: matches(q),
        media: q,
        onchange: null,
        addListener() {},
        removeListener() {},
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent() {
          return false;
        },
      }));

    const carouselConfig = () =>
      ({ sections: [slideNba, nhlSection], slide_sec: 30 }) as SlideConfig;

    it("starts paused when the environment prefers reduced motion", () => {
      stubMatchMedia((q) => q.includes("reduce"));
      const card = makeCard();
      card._hass = twoSectionHass();
      card.setConfig(carouselConfig());
      expect(card._carousel.paused).toBe(true);
    });

    it("does not auto-advance when reduced motion is preferred", () => {
      stubMatchMedia((q) => q.includes("reduce"));
      const card = makeCard();
      card._hass = twoSectionHass();
      card.setConfig(carouselConfig());
      card._render();
      // A rotating carousel would land on the second section after slide_sec.
      vi.advanceTimersByTime(30_000);
      expect(headerText(card)).toContain("NBA");
      expect(headerText(card)).not.toContain("NHL");
      vi.advanceTimersByTime(30_000);
      expect(headerText(card)).toContain("NBA");
    });

    it("renders the toggle in its resume/paused form on first render under reduced motion", () => {
      stubMatchMedia((q) => q.includes("reduce"));
      const card = makeCard();
      card._hass = twoSectionHass();
      card.setConfig(carouselConfig());
      card._render();

      const toggle = ctrl(card, "Resume rotation");
      expect(toggle).not.toBeNull();
      expect(toggle?.classList.contains("paused")).toBe(true);
      expect(toggle?.textContent?.trim()).toBe("");
      expect(ctrl(card, "Stop rotation")).toBeFalsy();
    });

    it("starts rotating when Resume is clicked after a reduced-motion paused start", () => {
      stubMatchMedia((q) => q.includes("reduce"));
      const card = makeCard();
      card._hass = twoSectionHass();
      card.setConfig(carouselConfig());
      card._render();

      // The reduced-motion paused start must surface a Resume control.
      expect(ctrl(card, "Resume rotation")).toBeTruthy();
      ctrl(card, "Resume rotation")?.click();
      expect(card._carousel.paused).toBe(false);

      vi.advanceTimersByTime(30_000);
      expect(headerText(card)).toContain("NHL");
    });

    it("rotates normally when matchMedia is present but does not match reduce", () => {
      stubMatchMedia(() => false);
      const card = makeCard();
      card._hass = twoSectionHass();
      card.setConfig(carouselConfig());
      card._render();

      expect(card._carousel.paused).toBe(false);

      vi.advanceTimersByTime(30_000);
      expect(headerText(card)).toContain("NHL");
    });

    it("rotates normally when matchMedia is absent (jsdom default)", () => {
      vi.stubGlobal("matchMedia", undefined);
      const card = makeCard();
      card._hass = twoSectionHass();
      card.setConfig(carouselConfig());
      card._render();

      expect(card._carousel.paused).toBe(false);

      vi.advanceTimersByTime(30_000);
      expect(headerText(card)).toContain("NHL");
    });
  });

  describe("slide_sec branch coverage", () => {
    useFakeTimers();

    type SlideCfg = NonNullable<SportScoreboardCard["_config"]> & { slide_sec?: number };
    const nhl = { name: "NHL", prefix: "sensor.nhl_", special_teams: [] as string[], group: 1 };
    const two = [
      { name: "NBA", prefix: "sensor.nba_", special_teams: [] as string[], group: 1 },
      nhl,
    ];

    it("renders header + empty message + controls for an empty active carousel section", () => {
      const card = makeCard();
      card._config = { sections: two, slide_sec: 30 } as SlideCfg;
      card._carousel.configure(card._config);
      // no matching entities at all → active section is empty
      card._hass = makeHass({ "sensor.other_x": makeState("PRE", baseAttrs) });
      card._render();
      const header = card.shadowRoot?.querySelector(".section-header");
      expect(header).not.toBeNull();
      expect(card.shadowRoot?.querySelector(".empty")?.textContent).toContain("No games found");
      expect(card.shadowRoot?.querySelectorAll(".section-header button.slide-btn")).toHaveLength(3);
    });

    it("renders the empty carousel section when the active section has entities but limit 0", () => {
      const card = makeCard();
      card._config = {
        sections: [{ ...two[0], limit: 0 }, nhl],
        slide_sec: 30,
      } as SlideCfg;
      card._carousel.configure(card._config);
      card._hass = makeHass({ "sensor.nba_lal": makeState("PRE", baseAttrs) });
      card._render();
      expect(card.shadowRoot?.querySelector(".empty")).not.toBeNull();
      expect(card.shadowRoot?.querySelectorAll(".game-row")).toHaveLength(0);
    });

    it("applies colors.header to the carousel (has-controls) header", () => {
      const card = makeCard();
      card._config = {
        sections: two,
        slide_sec: 30,
        colors: { header: "tomato" },
      } as SlideCfg;
      card._carousel.configure(card._config);
      card._hass = makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });
      card._render();
      const header = card.shadowRoot?.querySelector(".section-header") as HTMLElement | null;
      expect(header?.getAttribute("style")).toContain("color:tomato");
      expect(header?.classList.contains("has-controls")).toBe(true);
    });

    it("_slideStep is a no-op with fewer than two sections", () => {
      const card = makeCard();
      card._config = { sections: [two[0]], slide_sec: 30 } as SlideCfg;
      card._carousel.configure(card._config);
      expect(() => card._carousel.step(1)).not.toThrow();
      expect(card._carousel.index).toBe(0);
    });

    it("_slideStep is a no-op with no config", () => {
      const card = makeCard();
      card._carousel.configure(null);
      expect(() => card._carousel.step(1)).not.toThrow();
      expect(card._carousel.index).toBe(0);
    });

    it("computes the min-height from a numeric row_height and the default limit", () => {
      const card = makeCard();
      // no `limit` → maxRows = 1 + 10; row_height 40 + 2*5 gap → 11 * 50 = min-height 550px
      card._config = {
        sections: two,
        slide_sec: 30,
        layout: { row_height: "40px" },
      } as SlideCfg;
      card._carousel.configure(card._config);
      card._hass = makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });
      card._render();
      const style = haCardStyle(card);
      expect(style).toContain("min-height:550px");
    });

    it("getCardSize uses the default limit for carousel sections without one", () => {
      const card = makeCard();
      card._config = { sections: two, slide_sec: 30 } as SlideCfg;
      card._carousel.configure(card._config);
      // maxRows = 11; h = 28 + 2*5 gap = 38 => ceil(11 * 38 / 50) = 9
      expect(card.getCardSize()).toBe(9);
    });

    it("_syncSlideTimer is a no-op when the timer is already running", () => {
      const card = makeCard();
      card._config = { sections: two, slide_sec: 30 } as SlideCfg;
      card._carousel.configure(card._config);
      card._hass = makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });
      card._render();
      // a restart would push the next tick out to 30s from *now*; a no-op leaves it due
      // at the original 30s mark
      vi.advanceTimersByTime(20_000);
      card._carousel.sync();
      vi.advanceTimersByTime(10_000);
      expect(card._carousel.index).toBe(1);
    });

    it("the rotation interval tolerates the config being torn out from under it", () => {
      const card = makeCard();
      card._config = { sections: two, slide_sec: 30 } as SlideCfg;
      card._carousel.configure(card._config);
      card._hass = makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });
      card._render();
      card._config = null;
      expect(() => vi.advanceTimersByTime(30_000)).not.toThrow();
    });

    it("the rotation interval skips rendering when hass is gone", () => {
      const card = makeCard();
      card._config = { sections: two, slide_sec: 30 } as SlideCfg;
      card._carousel.configure(card._config);
      card._hass = makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });
      card._render();
      const renderSpy = vi.spyOn(card, "_render");
      card._hass = null;
      vi.advanceTimersByTime(30_000);
      // index still advanced, but no re-render fired
      expect(card._carousel.index).toBe(1);
      expect(renderSpy).not.toHaveBeenCalled();
    });

    it("setConfig starts the rotation timer even before hass arrives", () => {
      const card = makeCard();
      card.setConfig({ sections: two, slide_sec: 30 } as SlideCfg);
      vi.advanceTimersByTime(30_000);
      expect(card._carousel.index).toBe(1);
    });

    it("_syncSlideTimer tolerates a missing config", () => {
      const card = makeCard();
      card._carousel.configure(null);
      expect(() => card._carousel.sync()).not.toThrow();
    });

    it("defaults to a 45s interval when slide_sec is omitted", () => {
      const card = makeCard();
      card._config = { sections: two } as SlideCfg;
      card._carousel.configure(card._config);
      card._hass = makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });
      card._render();
      vi.advanceTimersByTime(44_000);
      expect(card._carousel.index).toBe(0);
      vi.advanceTimersByTime(1_000);
      expect(card._carousel.index).toBe(1);
    });

    it("falls back to 45s when slide_sec is zero or negative", () => {
      const card = makeCard();
      card._config = { sections: two, slide_sec: -5 } as SlideCfg;
      card._carousel.configure(card._config);
      card._hass = makeHass({
        "sensor.nba_lal": makeState("PRE", baseAttrs),
        "sensor.nhl_bos": makeState("PRE", baseAttrs),
      });
      card._render();
      vi.advanceTimersByTime(45_000);
      expect(card._carousel.index).toBe(1);
    });
  });

  describe("state filter buttons", () => {
    useFakeTimers();

    type SlideConfig = NonNullable<SportScoreboardCard["_config"]> & { slide_sec?: number };

    const section = (name: string, prefix: string, group?: number) => ({
      name,
      prefix,
      limit: 5,
      special_teams: [] as string[],
      ...(group === undefined ? {} : { group }),
    });

    const filterCard = () => {
      const card = makeCard();
      card._config = {
        sections: [
          section("Pinned", "sensor.pin_"),
          section("One", "sensor.one_", 1),
          section("Two", "sensor.two_", 1),
        ],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      const states: Record<string, ReturnType<typeof makeState>> = {};
      for (const p of ["pin", "one", "two"]) {
        for (const st of ["IN", "PRE", "POST"]) {
          states[`sensor.${p}_${st.toLowerCase()}`] = makeState(st, {
            ...baseAttrs,
            team_name: `${p}${st}`,
          });
        }
      }
      card.hass = makeHass(states);
      return card;
    };

    const filterBtn = (c: SportScoreboardCard, label: string) =>
      Array.from(
        c.shadowRoot?.querySelectorAll<HTMLButtonElement>(".section-header button.filter-btn") ?? []
      ).find((b) => b.getAttribute("aria-label") === label);

    const rowTeams = (c: SportScoreboardCard) =>
      Array.from(c.shadowRoot?.querySelectorAll(".game-row") ?? []).map(
        (r) => r.querySelector(".team-name")?.textContent?.trim() ?? ""
      );

    const rowTexts = (c: SportScoreboardCard) =>
      Array.from(c.shadowRoot?.querySelectorAll(".game-row") ?? []).map((r) => r.textContent ?? "");

    it("renders Pre / Live / Post / Special buttons that filter every section, pinned included", () => {
      const card = filterCard();
      const buttons = Array.from(
        card.shadowRoot?.querySelectorAll(".section-header button.filter-btn") ?? []
      );
      expect(buttons.map((b) => b.textContent?.trim())).toEqual(["", "", "", ""]);
      expect(
        buttons.map((b) => b.className.split(/\s+/).filter((c) => c !== "filter-btn"))
      ).toEqual([["pre"], ["live"], ["post"], ["special"]]);
      for (const b of buttons) expect(b.classList.contains("filter-btn")).toBe(true);
      expect(buttons.map((b) => b.getAttribute("title"))).toEqual([
        "Pre",
        "Live",
        "Post",
        "Special",
      ]);
      expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual([
        "Pre",
        "Live",
        "Post",
        "Special",
      ]);

      for (const [label, st] of [
        ["Live", "IN"],
        ["Pre", "PRE"],
        ["Post", "POST"],
      ] as const) {
        filterBtn(card, label)?.click();
        expect(rowTeams(card)).toEqual([`pin${st}`, `one${st}`]);
      }
    });

    it("groups slide and filter buttons in one header-ctrls wrapper in the active header", () => {
      const card = filterCard();
      const header = card.shadowRoot?.querySelector(".section-header.has-controls");
      expect(header).not.toBeNull();
      const kids = Array.from(header?.children ?? []);
      expect(kids).toHaveLength(2);
      expect(kids[0]?.classList.contains("section-title")).toBe(true);
      expect(kids[1]?.classList.contains("header-ctrls")).toBe(true);
      const wrap = kids[1] as Element;
      const groups = Array.from(wrap.children);
      expect(groups).toHaveLength(2);
      expect(groups[0]?.tagName).toBe("SPAN");
      expect(groups[0]?.classList.contains("filter-ctrls")).toBe(true);
      expect(groups[1]?.tagName).toBe("SPAN");
      expect(groups[1]?.classList.contains("slide-ctrls")).toBe(true);
      const filters = Array.from(groups[0]?.children ?? []);
      expect(filters).toHaveLength(4);
      for (const f of filters) {
        expect(f.tagName).toBe("BUTTON");
        expect(f.classList.contains("filter-btn")).toBe(true);
      }
      expect(groups[0]?.querySelectorAll("button.filter-btn")).toHaveLength(4);
      expect(groups[1]?.querySelectorAll(".slide-btn")).toHaveLength(3);
      expect(wrap.querySelectorAll(".slide-btn")).toHaveLength(3);
      expect(wrap.querySelectorAll("button.filter-btn")).toHaveLength(4);
    });

    it("renders filter buttons once, on the first visible section", () => {
      const headers = (c: SportScoreboardCard) =>
        Array.from(c.shadowRoot?.querySelectorAll(".section-header") ?? []);
      const filterCount = (h: Element) => h.querySelectorAll("button.filter-btn").length;
      const states = {
        "sensor.pin_pre": makeState("PRE", baseAttrs),
        "sensor.one_pre": makeState("PRE", baseAttrs),
        "sensor.two_pre": makeState("PRE", baseAttrs),
      };
      const build = (sections: ReturnType<typeof section>[], config: Record<string, unknown>) => {
        const card = makeCard();
        card._config = { sections, ...config } as SlideConfig;
        card._carousel.configure(card._config);
        card.hass = makeHass(states);
        return card;
      };

      // no groups: filter buttons on the first section only, no slide controls
      const stack = build([section("One", "sensor.one_"), section("Two", "sensor.two_")], {});
      expect(headers(stack)).toHaveLength(2);
      expect(filterCount(headers(stack)[0] as Element)).toBe(4);
      expect(filterCount(headers(stack)[1] as Element)).toBe(0);
      expect(stack.shadowRoot?.querySelectorAll(".slide-ctrls")).toHaveLength(0);

      // a group of one: nothing to rotate, same as no groups
      const single = build([section("One", "sensor.one_", 1)], { slide_sec: 30 });
      expect(headers(single)).toHaveLength(1);
      expect(filterCount(headers(single)[0] as Element)).toBe(4);
      expect(single.shadowRoot?.querySelectorAll(".slide-ctrls")).toHaveLength(0);

      // pinned + a group of two: only the first visible header has them
      const slide = build(
        [
          section("Pinned", "sensor.pin_"),
          section("One", "sensor.one_", 1),
          section("Two", "sensor.two_", 1),
        ],
        { slide_sec: 30 }
      );
      const hs = headers(slide);
      expect(hs).toHaveLength(2);
      const pinnedHeader = hs.find((h) => h.textContent?.includes("Pinned"));
      const activeHeader = hs.find((h) => h.textContent?.includes("One"));
      expect(pinnedHeader).toBeDefined();
      expect(activeHeader).toBeDefined();
      expect(filterCount(pinnedHeader as Element)).toBe(4);
      expect(filterCount(activeHeader as Element)).toBe(0);
    });

    it("keeps an ungrouped section visible on every turn when a filter empties it", () => {
      const card = filterCard();
      card.hass = makeHass({
        "sensor.pin_pre": makeState("PRE", baseAttrs),
        "sensor.one_in": makeState("IN", baseAttrs),
        "sensor.two_in": makeState("IN", baseAttrs),
      });
      const titles = () =>
        Array.from(card.shadowRoot?.querySelectorAll(".section-title") ?? []).map(
          (e) => e.textContent
        );
      filterBtn(card, "Live")?.click();
      expect(titles()).toEqual(["Pinned", "One"]);
      expect(card.shadowRoot?.querySelectorAll(".empty")).toHaveLength(1);
      card._carousel.step(1);
      expect(titles()).toEqual(["Pinned", "Two"]);
    });

    it("keeps the filter buttons reachable when a filter empties the first section of a stack", () => {
      const card = makeCard();
      card._config = {
        sections: [section("One", "sensor.one_"), section("Two", "sensor.two_")],
      } as SlideConfig;
      card._carousel.configure(card._config);
      card.hass = makeHass({
        "sensor.one_pre": makeState("PRE", baseAttrs),
        "sensor.two_in": makeState("IN", baseAttrs),
      });
      filterBtn(card, "Live")?.click();
      expect(filterBtn(card, "Live")?.getAttribute("aria-pressed")).toBe("true");
      expect(card.shadowRoot?.querySelector(".empty")?.textContent).toContain("Live");
      filterBtn(card, "Live")?.click();
      expect(card.shadowRoot?.querySelectorAll(".game-row")).toHaveLength(2);
    });

    it("clicking the active filter again clears it; clicking another switches", () => {
      const card = filterCard();
      const all = rowTexts(card);
      expect(all).toHaveLength(6);

      filterBtn(card, "Live")?.click();
      expect(rowTexts(card)).toHaveLength(2);
      expect(rowTeams(card)).toEqual(["pinIN", "oneIN"]);
      expect(filterBtn(card, "Live")?.getAttribute("aria-pressed")).toBe("true");

      filterBtn(card, "Pre")?.click();
      expect(rowTeams(card)).toEqual(["pinPRE", "onePRE"]);
      expect(filterBtn(card, "Pre")?.getAttribute("aria-pressed")).toBe("true");
      expect(filterBtn(card, "Live")?.getAttribute("aria-pressed")).toBe("false");

      filterBtn(card, "Pre")?.click();
      expect(rowTexts(card)).toEqual(all);
      expect(filterBtn(card, "Pre")?.getAttribute("aria-pressed")).toBe("false");

      filterBtn(card, "Live")?.click();
      filterBtn(card, "Live")?.click();
      expect(rowTexts(card)).toEqual(all);
      expect(filterBtn(card, "Live")?.getAttribute("aria-pressed")).toBe("false");
    });

    it("shows a filter-specific message when a filter empties a section that has other games", () => {
      const card = makeCard();
      card._config = {
        sections: [section("One", "sensor.one_", 1), section("Two", "sensor.two_", 1)],
        slide_sec: 30,
      } as SlideConfig;
      card._carousel.configure(card._config);
      card.hass = makeHass({
        "sensor.one_pre": makeState("PRE", { ...baseAttrs, team_name: "onePRE" }),
      });

      const emptyText = () => card.shadowRoot?.querySelector(".empty")?.textContent ?? "";

      filterBtn(card, "Live")?.click();
      expect(rowTexts(card)).toHaveLength(0);
      expect(emptyText()).toContain("No games match the Live filter.");
      expect(emptyText()).not.toContain("No games found");
      expect(emptyText()).not.toContain("check your section prefixes");

      filterBtn(card, "Post")?.click();
      expect(emptyText()).toContain("No games match the Post filter.");
      expect(emptyText()).not.toContain("No games found");
    });

    it("clicking a filter does not pause rotation; the section still advances", () => {
      const card = filterCard();
      const headerText = () =>
        Array.from(card.shadowRoot?.querySelectorAll(".section-title") ?? [])
          .map((e) => e.textContent)
          .join(",");
      expect(headerText()).toContain("One");

      filterBtn(card, "Live")?.click();
      expect(card._carousel.paused).toBe(false);
      const toggle = card.shadowRoot?.querySelector('[aria-label="Stop rotation"]');
      expect(toggle).not.toBeNull();
      expect(toggle?.classList.contains("paused")).toBe(false);
      expect(card.shadowRoot?.querySelector('[aria-label="Resume rotation"]')).toBeNull();

      vi.advanceTimersByTime(30_000);
      expect(headerText()).toContain("Two");
      expect(filterBtn(card, "Live")?.getAttribute("aria-pressed")).toBe("true");
    });

    describe("Special filter", () => {
      const specialCard = () => {
        const card = makeCard();
        const sec = (name: string, prefix: string, group?: number) => ({
          ...section(name, prefix, group),
          special_teams: [`${prefix}in`, `${prefix}post`],
        });
        card._config = {
          sections: [
            sec("Pinned", "sensor.pin_"),
            sec("One", "sensor.one_", 1),
            sec("Two", "sensor.two_", 1),
          ],
          slide_sec: 30,
        } as SlideConfig;
        card._carousel.configure(card._config);
        const states: Record<string, ReturnType<typeof makeState>> = {};
        for (const p of ["pin", "one", "two"]) {
          for (const st of ["IN", "PRE", "POST"]) {
            states[`sensor.${p}_${st.toLowerCase()}`] = makeState(st, {
              ...baseAttrs,
              team_name: `${p}${st}`,
            });
          }
        }
        card.hass = makeHass(states);
        return card;
      };

      it("shows only special-team games in every section regardless of state", () => {
        const card = specialCard();
        expect(rowTeams(card)).toHaveLength(6);
        filterBtn(card, "Special")?.click();
        expect(rowTeams(card).sort()).toEqual(["oneIN", "onePOST", "pinIN", "pinPOST"]);
        expect(filterBtn(card, "Special")?.getAttribute("aria-pressed")).toBe("true");
      });

      it("is exclusive with the state buttons and toggles off when clicked again", () => {
        const card = specialCard();
        const all = rowTexts(card);
        filterBtn(card, "Special")?.click();
        filterBtn(card, "Live")?.click();
        expect(rowTeams(card)).toEqual(["pinIN", "oneIN"]);
        expect(filterBtn(card, "Live")?.getAttribute("aria-pressed")).toBe("true");
        expect(filterBtn(card, "Special")?.getAttribute("aria-pressed")).toBe("false");

        filterBtn(card, "Pre")?.click();
        filterBtn(card, "Special")?.click();
        expect(filterBtn(card, "Pre")?.getAttribute("aria-pressed")).toBe("false");
        expect(filterBtn(card, "Special")?.getAttribute("aria-pressed")).toBe("true");

        filterBtn(card, "Special")?.click();
        expect(rowTexts(card)).toEqual(all);
        expect(filterBtn(card, "Special")?.getAttribute("aria-pressed")).toBe("false");
      });

      it("shows the Special-specific empty message when it empties a section", () => {
        const card = makeCard();
        card._config = {
          sections: [section("One", "sensor.one_", 1), section("Two", "sensor.two_", 1)],
          slide_sec: 30,
        } as SlideConfig;
        card._carousel.configure(card._config);
        card.hass = makeHass({
          "sensor.one_pre": makeState("PRE", { ...baseAttrs, team_name: "onePRE" }),
        });
        filterBtn(card, "Special")?.click();
        expect(rowTexts(card)).toHaveLength(0);
        expect(card.shadowRoot?.querySelector(".empty")?.textContent ?? "").toContain(
          "No games match the Special filter."
        );
      });
    });

    it("setConfig resets the active filter", () => {
      const card = filterCard();
      const cfg = card._config as SlideConfig;
      filterBtn(card, "Live")?.click();
      expect(rowTexts(card)).toHaveLength(2);

      card.setConfig(cfg);
      card._render();
      expect(rowTexts(card)).toHaveLength(6);
      for (const label of ["Live", "Pre", "Post"]) {
        expect(filterBtn(card, label)?.getAttribute("aria-pressed")).not.toBe("true");
      }
    });
  });
});
