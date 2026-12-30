import { describe, expect, it } from "vitest";
import {
  initialSimulation,
  isUnlocked,
  missionById,
  missionScore,
  nextMission,
  reportReadiness,
  simulationReducer,
  validFirewall,
  type MissionId,
  type SimulationAction,
} from "./engine";

function readyState(id: MissionId) {
  let state = simulationReducer(initialSimulation(), { type: "start", missionId: id });
  const mission = missionById(id);
  const actions: SimulationAction[] = [
    ...mission.evidence.map((evidence) => ({ type: "collect" as const, missionId: id, evidenceId: evidence.id })),
    { type: "acknowledge", missionId: id },
    { type: "conclude", missionId: id, conclusionId: mission.correctConclusion },
    ...mission.requiredActions.map((actionId) => ({ type: "response" as const, missionId: id, actionId, enabled: true })),
  ];
  if (id === "M02") actions.push({ type: "firewall", missionId: id, rule: { source: "WS-14", destination: "203.0.113.44", protocol: "TCP", port: "443", action: "block" } });
  for (const action of actions) state = simulationReducer(state, action);
  return state;
}

describe("synthetic mission engine", () => {
  it("enforces progressive mission unlocks and only advances completed assignments", () => {
    const state = initialSimulation();
    expect(isUnlocked(state, "M01")).toBe(true);
    expect(isUnlocked(state, "M02")).toBe(false);
    expect(nextMission(state, "M01")).toBeNull();
    const completed = simulationReducer(readyState("M01"), { type: "submit", missionId: "M01" });
    expect(isUnlocked(completed, "M02")).toBe(true);
    expect(isUnlocked(completed, "M03")).toBe(false);
    expect(nextMission(completed, "M01")).toBe("M02");
  });

  it("rejects unknown evidence and stores evidence idempotently", () => {
    const initial = initialSimulation();
    const unknown = simulationReducer(initial, { type: "collect", missionId: "M01", evidenceId: "not-in-the-dataset" });
    expect(unknown).toBe(initial);
    const evidenceId = missionById("M01").evidence[0].id;
    const once = simulationReducer(initial, { type: "collect", missionId: "M01", evidenceId });
    const twice = simulationReducer(once, { type: "collect", missionId: "M01", evidenceId });
    expect(twice.progress.M01.evidence).toEqual([evidenceId]);
  });

  it("requires the exact scoped simulated firewall flow", () => {
    expect(validFirewall({ source: "WS-14", destination: "203.0.113.44", protocol: "TCP", port: "443", action: "block" })).toBe(true);
    expect(validFirewall({ source: "ANY", destination: "203.0.113.44", protocol: "TCP", port: "443", action: "block" })).toBe(false);
    expect(validFirewall({ source: "WS-14", destination: "192.168.20.10", protocol: "TCP", port: "443", action: "block" })).toBe(false);
    const state = readyState("M02");
    const withoutRule = { ...state, progress: { ...state.progress, M02: { ...state.progress.M02, firewall: null } } };
    expect(reportReadiness(withoutRule, "M02").ready).toBe(false);
    expect(reportReadiness(state, "M02").ready).toBe(true);
  });

  it("scores evidence, alert review, conclusions, scoped response, hints and disruption", () => {
    const state = readyState("M01");
    expect(missionScore(state, "M01")).toBe(100);
    const hinted = simulationReducer(state, { type: "hint", missionId: "M01" });
    expect(missionScore(hinted, "M01")).toBe(97);
    const withDisruption = simulationReducer(hinted, { type: "response", missionId: "M01", actionId: "isolate-endpoint", enabled: true });
    expect(missionScore(withDisruption, "M01")).toBe(85);
    expect(reportReadiness(withDisruption, "M01").ready).toBe(true);
  });

  it("persists bounded local analyst notes and resets mission state cleanly", () => {
    const filled = simulationReducer(initialSimulation(), { type: "notes", missionId: "M03", value: "a".repeat(600) });
    expect(filled.progress.M03.reportNotes).toHaveLength(480);
    const reset = simulationReducer(filled, { type: "reset", missionId: "M03" });
    expect(reset.progress.M03.reportNotes).toBe("");
    expect(reset.progress.M03.evidence).toHaveLength(0);
  });
});
