import { describe, expect, it } from "vitest";
import { baseAttrs, makeCard, makeHass, makeState, nbaSection } from "../toolkit/card-fixtures.js";

describe("card as Home Assistant sees it", () => {
  it("registers the element and its picker entry", () => {
    expect(customElements.get("ha-teamtracker-scoreboard-card")).toBeDefined();
    const entry = window.customCards?.find((c) => c.type === "ha-teamtracker-scoreboard-card");
    expect(entry?.name).toBe("TeamTracker Scoreboard Card");
  });

  it("offers a stub config that renders without an error", () => {
    const card = makeCard();
    const Card = customElements.get("ha-teamtracker-scoreboard-card") as unknown as {
      getStubConfig(): Parameters<typeof card.setConfig>[0];
    };
    card.setConfig(Card.getStubConfig());
    card.hass = makeHass();
    expect(card.shadowRoot?.innerHTML).not.toContain("error:");
  });

  it("renders nothing until it has both a config and hass", () => {
    const card = makeCard();
    card.hass = makeHass({ "sensor.nba_lal": makeState("PRE", baseAttrs) });
    expect(card.shadowRoot?.innerHTML).toBe("");
  });

  it("renders the game of a tracked sensor", () => {
    const card = makeCard();
    card.setConfig({ sections: [nbaSection] });
    card.hass = makeHass({ "sensor.nba_lal": makeState("PRE", baseAttrs) });
    expect(card.shadowRoot?.textContent).toContain("Lakers");
  });

  it("explains an empty sections list in the card", () => {
    const card = makeCard();
    card.setConfig({ sections: [] });
    card.hass = makeHass();
    expect(card.shadowRoot?.textContent).toContain("Add at least one section to your card config.");
  });

  it("estimates its height in grid rows from the config", () => {
    const card = makeCard();
    card.setConfig({ sections: [{ limit: 10 }], layout: { row_height: "40px" } });
    expect(card.getCardSize()).toBe(11);
  });

  it("can be attached and detached", () => {
    const card = makeCard();
    card.setConfig({ sections: [nbaSection] });
    document.body.append(card);
    card.remove();
    expect(card.isConnected).toBe(false);
  });
});
