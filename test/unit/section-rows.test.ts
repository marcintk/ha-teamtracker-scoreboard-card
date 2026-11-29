import { describe, expect, it } from "vitest";
import { selectRows } from "../../src/section-rows.js";
import type { GameAttr, HassStates } from "../../src/types.js";

const g = (state: string, attrs: GameAttr): HassStates[string] => ({ state, attributes: attrs });
const ids = (rows: { entityId: string }[]) => rows.map((r) => r.entityId);

const states: HassStates = {
  "sensor.nba_c": g("PRE", {
    date: "2024-03-17T20:00:00Z",
    team_name: "C",
    team_abbr: "c",
    opponent_abbr: "z",
  }),
  "sensor.nba_a": g("PRE", {
    date: "2024-03-15T20:00:00Z",
    team_name: "A",
    team_abbr: "a",
    opponent_abbr: "y",
  }),
  "sensor.nba_b": g("IN", {
    date: "2024-03-16T20:00:00Z",
    team_name: "B",
    team_abbr: "b",
    opponent_abbr: "x",
  }),
  "sensor.nba_bad": g("unavailable", { date: "2024-03-14T20:00:00Z" }),
  "sensor.nfl_q": g("PRE", { date: "2024-03-10T20:00:00Z", team_name: "Q" }),
};

describe("selectRows", () => {
  it("drops invalid states, orders chronologically with default flags false", () => {
    const rows = selectRows(
      { name: "NBA", prefix: "sensor.nba_" },
      states,
      ["sensor.nba_a", "sensor.nba_b", "sensor.nba_c"],
      {
        liveFirst: false,
      }
    );
    expect(rows).toEqual([
      { entityId: "sensor.nba_a", special: false, opponentSpecial: false },
      { entityId: "sensor.nba_b", special: false, opponentSpecial: false },
      { entityId: "sensor.nba_c", special: false, opponentSpecial: false },
    ]);
  });

  it("uses explicit entityIds instead of the prefix", () => {
    const rows = selectRows({ name: "NBA", prefix: "sensor.nba_" }, states, ["sensor.nfl_q"], {
      liveFirst: false,
    });
    expect(ids(rows)).toEqual(["sensor.nfl_q"]);
  });

  it("limit takes the first N chronological rows", () => {
    const rows = selectRows(
      { name: "NBA", prefix: "sensor.nba_", limit: 2 },
      states,
      ["sensor.nba_a", "sensor.nba_b", "sensor.nba_c"],
      {
        liveFirst: false,
      }
    );
    expect(ids(rows)).toEqual(["sensor.nba_a", "sensor.nba_b"]);
  });

  it("stateFilter IN returns only rows whose game state is IN", () => {
    const rows = selectRows(
      { name: "NBA", prefix: "sensor.nba_" },
      states,
      ["sensor.nba_a", "sensor.nba_b", "sensor.nba_c"],
      { liveFirst: false, stateFilter: "IN" }
    );
    expect(ids(rows)).toEqual(["sensor.nba_b"]);
  });

  it("stateFilter PRE/POST return only matching rows; BYE is excluded by any filter but kept without one", () => {
    const st: HassStates = {
      "sensor.nba_a": g("PRE", {
        date: "2024-03-15T20:00:00Z",
        team_name: "A",
        opponent_abbr: "y",
      }),
      "sensor.nba_b": g("IN", { date: "2024-03-16T20:00:00Z", team_name: "B", opponent_abbr: "x" }),
      "sensor.nba_p": g("POST", {
        date: "2024-03-14T20:00:00Z",
        team_name: "P",
        opponent_abbr: "w",
      }),
      "sensor.nba_bye": g("BYE", { date: "2024-03-18T20:00:00Z", team_name: "Bye" }),
    };
    const section = { name: "NBA", prefix: "sensor.nba_" };
    const all = ["sensor.nba_a", "sensor.nba_b", "sensor.nba_p", "sensor.nba_bye"];
    const run = (stateFilter?: "PRE" | "IN" | "POST") =>
      ids(selectRows(section, st, all, { liveFirst: false, stateFilter }));

    expect(run("PRE")).toEqual(["sensor.nba_a"]);
    expect(run("POST")).toEqual(["sensor.nba_p"]);
    expect(run("IN")).toEqual(["sensor.nba_b"]);
    expect(run(undefined)).toEqual([
      "sensor.nba_p",
      "sensor.nba_a",
      "sensor.nba_b",
      "sensor.nba_bye",
    ]);
  });

  it("stateFilter applies before dedup and limit, and limit still caps the filtered rows", () => {
    const live = (date: string, team: string, opp: string) =>
      g("IN", { date, team_abbr: team, opponent_abbr: opp, team_name: team.toUpperCase() });
    const st: HassStates = {
      "sensor.t_pre": g("PRE", {
        date: "2024-03-10T20:00:00Z",
        team_abbr: "p",
        opponent_abbr: "q",
      }),
      "sensor.t_post": g("POST", {
        date: "2024-03-11T20:00:00Z",
        team_abbr: "r",
        opponent_abbr: "s",
      }),
      "sensor.t_in1": live("2024-03-12T20:00:00Z", "a", "b"),
      "sensor.t_in2": live("2024-03-13T20:00:00Z", "c", "d"),
      "sensor.t_in3": live("2024-03-14T20:00:00Z", "e", "f"),
    };
    const all = Object.keys(st);
    const section = { name: "T", prefix: "sensor.t_", limit: 2 };

    // IN games are not among the first 2 chronological rows, yet 2 IN rows come back
    expect(ids(selectRows(section, st, all, { liveFirst: false, stateFilter: "IN" }))).toEqual([
      "sensor.t_in1",
      "sensor.t_in2",
    ]);

    // sibling sensors of the same IN game collapse to one row, then limit applies
    const withSibling: HassStates = {
      ...st,
      "sensor.t_in1b": live("2024-03-12T20:00:00Z", "b", "a"),
    };
    const rows = selectRows(section, withSibling, Object.keys(withSibling), {
      liveFirst: false,
      stateFilter: "IN",
    });
    expect(rows).toHaveLength(2);
    expect(["sensor.t_in1", "sensor.t_in1b"]).toContain(rows[0]?.entityId as string);
    expect(rows[1]?.entityId).toBe("sensor.t_in2");
  });

  it("liveFirst pins IN games to the top", () => {
    const rows = selectRows(
      { name: "NBA", prefix: "sensor.nba_" },
      states,
      ["sensor.nba_a", "sensor.nba_b", "sensor.nba_c"],
      {
        liveFirst: true,
      }
    );
    expect(ids(rows)).toEqual(["sensor.nba_b", "sensor.nba_a", "sensor.nba_c"]);
  });

  it("dedups sibling sensors, keeping the special one and flagging opponentSpecial when both are special", () => {
    const date = "2024-03-15T20:00:00Z";
    const st: HassStates = {
      "sensor.wc_fra": g("PRE", {
        date,
        team_homeaway: "home",
        team_abbr: "fra",
        opponent_abbr: "bra",
      }),
      "sensor.wc_bra": g("PRE", {
        date,
        team_homeaway: "away",
        team_abbr: "bra",
        opponent_abbr: "fra",
      }),
    };
    const one = selectRows(
      { name: "WC", prefix: "sensor.wc_", special_teams: ["bra"] },
      st,
      ["sensor.wc_fra", "sensor.wc_bra"],
      { liveFirst: false }
    );
    expect(one).toEqual([{ entityId: "sensor.wc_bra", special: true, opponentSpecial: false }]);
    const both = selectRows(
      { name: "WC", prefix: "sensor.wc_", special_teams: ["fra", "bra"] },
      st,
      ["sensor.wc_fra", "sensor.wc_bra"],
      { liveFirst: false }
    );
    expect(both).toEqual([{ entityId: "sensor.wc_bra", special: true, opponentSpecial: true }]);
  });
  describe("stateFilter SPECIAL", () => {
    const sp = (state: string, abbr: string, opp: string, date: string) =>
      g(state, { date, team_abbr: abbr, opponent_abbr: opp, team_name: abbr.toUpperCase() });
    const st: HassStates = {
      "sensor.t_pre": sp("PRE", "p", "q", "2024-03-10T20:00:00Z"),
      "sensor.t_post": sp("POST", "r", "s", "2024-03-11T20:00:00Z"),
      "sensor.t_in": sp("IN", "a", "b", "2024-03-12T20:00:00Z"),
      "sensor.t_other": sp("IN", "x", "y", "2024-03-13T20:00:00Z"),
      "sensor.t_other2": sp("PRE", "m", "n", "2024-03-14T20:00:00Z"),
    };
    const all = Object.keys(st);

    it("keeps only special-team rows across all states", () => {
      const section = {
        name: "T",
        prefix: "sensor.t_",
        special_teams: ["pre", "sensor.t_post", "in"],
      };
      expect(
        ids(selectRows(section, st, all, { liveFirst: false, stateFilter: "SPECIAL" }))
      ).toEqual(["sensor.t_pre", "sensor.t_post", "sensor.t_in"]);
    });

    it("applies before limit, so limit still caps the special rows", () => {
      const section = {
        name: "T",
        prefix: "sensor.t_",
        limit: 2,
        special_teams: ["post", "in", "other2"],
      };
      expect(
        ids(selectRows(section, st, all, { liveFirst: false, stateFilter: "SPECIAL" }))
      ).toEqual(["sensor.t_post", "sensor.t_in"]);
    });

    it("dedups sibling sensors of one game when one is special", () => {
      const date = "2024-03-15T20:00:00Z";
      const sib: HassStates = {
        "sensor.wc_fra": g("PRE", {
          date,
          team_homeaway: "home",
          team_abbr: "fra",
          opponent_abbr: "bra",
        }),
        "sensor.wc_bra": g("PRE", {
          date,
          team_homeaway: "away",
          team_abbr: "bra",
          opponent_abbr: "fra",
        }),
      };
      const rows = selectRows(
        { name: "WC", prefix: "sensor.wc_", special_teams: ["bra"] },
        sib,
        Object.keys(sib),
        { liveFirst: false, stateFilter: "SPECIAL" }
      );
      expect(ids(rows)).toEqual(["sensor.wc_bra"]);
    });
  });

  it("breaks same-time ties by team_name, not entity id", () => {
    const tie: HassStates = {
      "sensor.t_1": g("PRE", {
        date: "2024-03-15T20:00:00Z",
        team_name: "Zed",
        team_abbr: "z1",
        opponent_abbr: "o1",
      }),
      "sensor.t_2": g("PRE", {
        date: "2024-03-15T20:00:00Z",
        team_name: "Abe",
        team_abbr: "a2",
        opponent_abbr: "o2",
      }),
    };
    const rows = selectRows({ name: "T", prefix: "sensor.t_" }, tie, ["sensor.t_1", "sensor.t_2"], {
      liveFirst: false,
    });
    expect(ids(rows)).toEqual(["sensor.t_2", "sensor.t_1"]);
  });

  it("tolerates a valid-state sensor with no attributes object", () => {
    const bare = { "sensor.b_1": { state: "PRE" } } as unknown as HassStates;
    const rows = selectRows({ name: "B", prefix: "sensor.b_" }, bare, ["sensor.b_1"], {
      liveFirst: false,
    });
    expect(ids(rows)).toEqual(["sensor.b_1"]);
  });
});
