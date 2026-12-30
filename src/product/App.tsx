import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import type { ErrorInfo, ReactNode } from "react";
import type {
  MissionDefinition,
  MissionId,
  MissionTab,
  SimulationState,
  FirewallRule,
} from "../engine";
import {
  initialSimulation,
  isUnlocked,
  missionById,
  missions,
  nextMission,
  reportReadiness,
  simulationReducer,
  validFirewall,
} from "../engine";
import { isMuted, playCue, setMuted, type Cue } from "../sound";
import Weather from "./Weather";
import "./product.css";

const Scene = lazy(() => import("../Scene"));
type Room = "northwatch" | "deep-vault" | "trace-lab";
type Screen = "entry" | "headquarters" | "mission" | "academy" | "debrief";
const roomName: Record<Room, string> = {
  northwatch: "Northwatch",
  "deep-vault": "Deep Vault",
  "trace-lab": "Trace Lab",
};
const roomForScene: Record<Room, string> = {
  northwatch: "a",
  "deep-vault": "b",
  "trace-lab": "c",
};
const roomNodes: Record<
  Room,
  { label: string; tab: MissionTab; icon: string }[]
> = {
  northwatch: [
    { label: "WS-14 / workstation", tab: "evidence", icon: "monitor" },
    { label: "MAIL-GW-01 / mail gateway", tab: "evidence", icon: "mail" },
    { label: "SOC-02 / operations", tab: "siem", icon: "soc" },
  ],
  "deep-vault": [
    { label: "FW-SEG-20 / firewall", tab: "response", icon: "firewall" },
    { label: "MIRROR-01 / traffic", tab: "evidence", icon: "network" },
    { label: "SIEM-01 / event store", tab: "siem", icon: "soc" },
  ],
  "trace-lab": [
    { label: "TL-204 / read-only image", tab: "evidence", icon: "disk" },
    { label: "SHA-256 / manifest", tab: "evidence", icon: "hash" },
    { label: "CUSTODY / intake", tab: "report", icon: "case" },
  ],
};
const tabs: { id: MissionTab; label: string; short: string }[] = [
  { id: "brief", label: "Mission brief", short: "Brief" },
  { id: "evidence", label: "Evidence", short: "Evidence" },
  { id: "siem", label: "SIEM events", short: "SIEM" },
  { id: "response", label: "Response", short: "Response" },
  { id: "report", label: "Incident report", short: "Report" },
];
function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, string> = {
    shield:
      "M12 2 20 5v6c0 5-3.3 8.3-8 11-4.7-2.7-8-6-8-11V5z M8 12l2.6 2.6L16.5 9",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    back: "M20 12H4m7 7-7-7 7-7",
    close: "M5 5l14 14M19 5 5 19",
    mail: "M3 5h18v14H3zM3 6l9 7 9-7",
    monitor: "M3 4h18v13H3zM8 21h8m-4-4v4",
    soc: "M3 3h18v14H3zM7 21h10M12 17v4M7 8h10M7 12h6",
    network:
      "M12 4v6M5 17v-3h14v3M5 17H2v4h6v-4zm14 0h-3v4h6v-4zM12 2h2v2h-2zM9 10h6v4H9z",
    firewall: "M3 4h18v16H3zM3 9h18M3 14h18M9 4v5m6 0v5m-6 0v6m6-6v6",
    disk: "M4 2h16v20H4zM7 5h10v8H7zM7 17h2m3 0h2m3 0h1",
    hash: "M8 3 5 21m14-18-3 18M4 9h17M3 15h17",
    case: "M3 7h18v14H3zM8 7V4h8v3m-13 5h18m-11 0v2h4v-2",
    sound: "M4 10v4h4l5 4V6l-5 4zM17 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12",
    mute: "M4 10v4h4l5 4V6l-5 4zM18 9l5 6m0-6-5 6",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3",
    check: "M4 12l5 5L20 6",
    hint: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 5m.1 3h.01M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20",
    replay: "M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5",
    volume: "M4 10v4h4l5 4V6l-5 4z",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] ?? paths.check} />
    </svg>
  );
}
function safeLoad(): SimulationState {
  const empty = initialSimulation();
  try {
    const stored = localStorage.getItem("cybershield-simulation-v1");
    if (!stored) return empty;
    const value = JSON.parse(stored) as Partial<SimulationState>;
    if (value.seed !== empty.seed || !value.progress) return empty;
    const progress = { ...empty.progress };
    for (const mission of missions) {
      const p = value.progress[mission.id];
      if (!p || !Array.isArray(p.evidence) || !Array.isArray(p.actions))
        return empty;
      progress[mission.id] = {
        ...empty.progress[mission.id],
        ...p,
        reportNotes:
          typeof p.reportNotes === "string" ? p.reportNotes.slice(0, 480) : "",
      };
    }
    const activeMission = missions.some(
      (item) => item.id === value.activeMission,
    )
      ? value.activeMission!
      : "M01";
    return { ...empty, ...value, progress, activeMission } as SimulationState;
  } catch {
    return empty;
  }
}
function webglReady(): boolean {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<
  { onFailure: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function points(state: SimulationState) {
  return missions.reduce(
    (sum, mission) =>
      sum +
      (state.progress[mission.id].completed
        ? state.progress[mission.id].score
        : 0),
    0,
  );
}
function progressText(state: SimulationState) {
  return (
    missions.filter((mission) => state.progress[mission.id].completed).length +
    " / " +
    missions.length
  );
}

function App() {
  const [sim, dispatch] = useReducer(simulationReducer, undefined, safeLoad);
  const [screen, setScreen] = useState<Screen>("entry");
  const [compact, setCompact] = useState(() =>
    matchMedia("(max-width: 760px)").matches,
  );
  const [room, setRoom] = useState<Room>("northwatch");
  const [tab, setTab] = useState<MissionTab>("brief");
  const [selectedEvidence, setSelectedEvidence] = useState<string | null>(null);
  const [focusedNode, setFocusedNode] = useState(-1);
  const [hint, setHint] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [muted, setMutedUI] = useState(isMuted);
  const [motion, setMotion] = useState(() => {
    try {
      return (
        localStorage.getItem("cybershield-reduced-motion") !== "true" &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    } catch {
      return false;
    }
  });
  const [quality, setQuality] = useState<"low" | "balanced" | "high">(() => {
    try {
      return (
        (localStorage.getItem("cybershield-quality") as
          "low" | "balanced" | "high") ||
        (matchMedia("(max-width: 700px)").matches ? "low" : "balanced")
      );
    } catch {
      return "low";
    }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [panelCompact, setPanelCompact] = useState(false);
  const [hasWebgl, setHasWebgl] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [firewall, setFirewall] = useState<FirewallRule>({
    source: "ANY",
    destination: "0.0.0.0",
    protocol: "TCP",
    port: "*",
    action: "allow",
  });
  const [firewallTested, setFirewallTested] = useState(false);
  const [lesson, setLesson] = useState("phishing");
  const [lessonAnswer, setLessonAnswer] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const mission = missionById(sim.activeMission);
  const p = sim.progress[mission.id];
  const readiness = reportReadiness(sim, mission.id);
  const xp = points(sim);
  const rank = Math.min(4, 1 + Math.floor(xp / 100));

  useEffect(() => {
    try {
      localStorage.setItem("cybershield-simulation-v1", JSON.stringify(sim));
    } catch {
      /* The simulation remains functional without persistence. */
    }
  }, [sim]);
  useEffect(() => {
    setHasWebgl(webglReady());
  }, []);
  useEffect(() => {
    const query = matchMedia("(max-width: 760px)");
    const update = () => setCompact(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (settingsOpen) dialog.current?.showModal();
    else dialog.current?.close();
  }, [settingsOpen]);
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (settingsOpen) setSettingsOpen(false);
        else if (selectedEvidence) setSelectedEvidence(null);
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [settingsOpen, selectedEvidence]);
  useEffect(() => {
    function onLoadError(event: Event) {
      const payload = (event as Event & { payload?: unknown }).payload;
      if (payload) {
        setSceneFailed(true);
      }
    }
    window.addEventListener("vite:preloadError", onLoadError);
    return () => window.removeEventListener("vite:preloadError", onLoadError);
  }, []);

  const cue = (name: Cue) => playCue(name, muted);
  const openRoom = (next: Room) => {
    if (room !== next) cue("open");
    setRoom(next);
    setFocusedNode(-1);
    setSelectedEvidence(null);
    setScreen("headquarters");
  };
  const begin = (id: MissionId) => {
    if (!isUnlocked(sim, id)) {
      setFeedback("Complete the prior assignment to unlock this operation.");
      cue("alert");
      return;
    }
    dispatch({ type: "start", missionId: id });
    if (id === "M02") {
      const savedRule = sim.progress.M02.firewall;
      setFirewall(
        savedRule ?? {
          source: "ANY",
          destination: "0.0.0.0",
          protocol: "TCP",
          port: "*",
          action: "allow",
        },
      );
      setFirewallTested(validFirewall(savedRule));
    }
    const selected = missionById(id);
    setRoom(selected.environment);
    setScreen("mission");
    setTab("brief");
    setFocusedNode(-1);
    setHint(sim.progress[id].hintsUsed);
    setFeedback("");
    setSelectedEvidence(null);
    cue("open");
  };
  const submit = () => {
    if (!readiness.ready) {
      setFeedback(readiness.missing.join(" · "));
      cue("alert");
      return;
    }
    dispatch({ type: "submit", missionId: mission.id });
    setScreen("debrief");
    setFeedback("");
    cue("complete");
  };
  const chooseMission = (id: MissionId) => {
    if (!isUnlocked(sim, id)) {
      setFeedback(
        "This operation unlocks after its prerequisite is completed.",
      );
      cue("alert");
      return;
    }
    begin(id);
  };
  const makeHint = () => {
    const used = Math.min(3, p.hintsUsed);
    setHint(Math.min(3, used + 1));
    if (used >= 3) {
      setFeedback(
        "All three guidance steps have been used. Review the evidence and source explanations above.",
      );
      return;
    }
    dispatch({ type: "hint", missionId: mission.id });
    setFeedback(mission.hints[used]);
    cue("inspect");
  };
  const chooseNode = (index: number) => {
    const node = roomNodes[room][index];
    if (!node) return;
    setFocusedNode(index);
    setSelectedEvidence(null);
    if (screen === "headquarters" || screen === "debrief") {
      const missionId: MissionId =
        room === "northwatch" ? "M01" : room === "deep-vault" ? "M02" : "M03";
      if (!isUnlocked(sim, missionId)) {
        setFeedback(
          `Complete the prerequisite operation to open ${roomName[room]}.`,
        );
        cue("alert");
        return;
      }
      begin(missionId);
      setTab(node.tab);
    } else setTab(node.tab);
    cue("inspect");
  };
  const isScene = screen !== "entry";
  const currentRecord = selectedEvidence
    ? mission.evidence.find((record) => record.id === selectedEvidence)
    : undefined;
  const nav = (
    <nav className="room-nav" aria-label="Training environments">
      {(["northwatch", "deep-vault", "trace-lab"] as const).map((id, index) => (
        <button
          key={id}
          aria-current={room === id && screen !== "entry" ? "page" : undefined}
          onClick={() => openRoom(id)}
        >
          <span className="room-index">0{index + 1}</span>
          <span>{roomName[id]}</span>
          {room === id && screen !== "entry" ? (
            <span className="room-mark" />
          ) : null}
        </button>
      ))}
      <button
        aria-current={screen === "academy" ? "page" : undefined}
        onClick={() => {
          setScreen("academy");
          cue("select");
        }}
      >
        <span className="room-index">04</span>
        <span>Academy</span>
      </button>
    </nav>
  );

  return (
    <main
      className={`product product-${screen} room-${room} ${panelCompact ? "panel-compact" : ""} ${motion ? "has-motion" : "no-motion"}`}
    >
      {screen === "entry" ? (
        <section className="arrival" aria-label="CyberShield AI introduction">
          <div className="arrival-photo" aria-hidden="true" />
          <Weather motion={motion} />
          <header className="topbar arrival-top">
            <div className="identity">
              <Icon name="shield" size={26} />
              <span>
                CYBERSHIELD AI <small>NORTHWATCH / SECURITY DIVISION</small>
              </span>
            </div>
            <div className="top-status">
              <span className="live-dot" />
              TRAINING GRID <b>OFFLINE / LOCAL</b>
              <button
                className="icon-button sound-button"
                onClick={() => {
                  setMutedUI(!muted);
                  setMuted(!muted);
                  if (muted) playCue("select", false);
                }}
                aria-label={
                  muted
                    ? "Sound off, unmute sound effects"
                    : "Sound on, mute sound effects"
                }
                aria-pressed={!muted}
              >
                <Icon name={muted ? "mute" : "sound"} />
                <span>{muted ? "Sound off" : "Sound on"}</span>
              </button>
              <button
                className="icon-button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Settings"
              >
                <span className="glyph-settings">☷</span>
              </button>
            </div>
          </header>
          <div className="arrival-copy">
            <div className="overline">
              <span className="signal-line" />
              CYBER DEFENSE / TRAINING DIVISION
            </div>
            <h1>
              CYBER
              <span>
                SHIELD<em>AI</em>
              </span>
            </h1>
            <p className="arrival-motto">Investigate. Defend. Survive.</p>
            <p className="arrival-summary">
              A contained training environment for disciplined incident
              response. Every system, identity and event is synthetic.
            </p>
            <div className="arrival-actions">
              <button
                className="primary-button"
                onClick={() => {
                  setScreen("headquarters");
                  setRoom("northwatch");
                  cue("open");
                }}
              >
                <Icon name="arrow" />
                ENTER NORTHWATCH
              </button>
              {missions.some(
                (item) =>
                  sim.progress[item.id].evidence.length ||
                  sim.progress[item.id].completed,
              ) && (
                <button
                  className="quiet-button"
                  onClick={() => {
                    begin(sim.activeMission);
                    setTab("evidence");
                  }}
                >
                  CONTINUE OPERATION <span>/{sim.activeMission}</span>
                </button>
              )}
            </div>
            <div className="arrival-meta">
              <span>
                <small>TRAINING SEED</small> 260129
              </span>
              <span>
                <small>MISSIONS</small> {progressText(sim)}
              </span>
              <span>
                <small>ANALYST</small> L{rank} / {xp} XP
              </span>
            </div>
          </div>
          <aside className="arrival-environments">
            <small>FACILITY SECTORS</small>
            {(["northwatch", "deep-vault", "trace-lab"] as const).map(
              (id, index) => (
                <button key={id} onClick={() => openRoom(id)}>
                  <span>0{index + 1}</span>
                  {roomName[id]}
                  <Icon name="arrow" />
                </button>
              ),
            )}
          </aside>
          <footer className="arrival-footer">
            <span>100% ISOLATED / NO EXTERNAL NETWORK OPERATIONS</span>
            <span>STATION 07 · 66° 04′ N / 23° 08′ W</span>
          </footer>
        </section>
      ) : (
        <>
          <div className="world-underlay" aria-hidden="true" />
          {hasWebgl && !sceneFailed && (
            <div
              className="world-canvas"
              role="group"
              aria-label={`${roomName[room]} 3D training environment`}
            >
              <SceneBoundary onFailure={() => setSceneFailed(true)}>
                <Suspense
                  fallback={
                    <div className="scene-loading">
                      <i />
                      PREPARING {roomName[room]} / LOCAL ASSETS
                    </div>
                  }
                >
                  <Scene
                    key={room}
                    kind={roomForScene[room]}
                    vaultModel={room === "deep-vault"}
                    work
                    motion={motion}
                    view={{
                      turn: 0,
                      pitch: 0,
                      zoom: 1,
                      pan: 0,
                      height: compact
                        ? room === "deep-vault"
                          ? 100
                          : 166
                        : 0,
                    }}
                    links={screen === "mission" && mission.id === "M02"}
                    focus={focusedNode}
                    spread={1.18}
                    quality={quality}
                    onFailure={() => setSceneFailed(true)}
                  />
                </Suspense>
              </SceneBoundary>
            </div>
          )}
          {(!hasWebgl || sceneFailed) && screen !== "academy" && (
            <FallbackMap room={room} onChoose={chooseNode} />
          )}
          <div className="scene-shade" aria-hidden="true" />
          <header className="topbar command-top">
            <button
              className="identity identity-button"
              onClick={() => setScreen("headquarters")}
            >
              <Icon name="shield" size={25} />
              <span>
                CYBERSHIELD <b>AI</b>
                <small>MISSION OPERATIONS</small>
              </span>
            </button>
            <div className="location">
              <span>STATION 07</span>
              <b>/</b>
              <span>{roomName[room].toUpperCase()}</span>
              {screen === "mission" && (
                <>
                  <b>/</b>
                  <strong>{mission.id}</strong>
                </>
              )}
            </div>
            <div className="top-status">
              <span className="experience">
                L{rank} / {xp} XP
              </span>
              <button
                className="icon-button sound-button"
                onClick={() => {
                  setMutedUI(!muted);
                  setMuted(!muted);
                  if (muted) playCue("select", false);
                }}
                aria-label={
                  muted
                    ? "Sound off, unmute sound effects"
                    : "Sound on, mute sound effects"
                }
                aria-pressed={!muted}
              >
                <Icon name={muted ? "mute" : "sound"} />
                <span>{muted ? "Muted" : "Sound"}</span>
              </button>
              <button
                className="icon-button panel-size-button"
                onClick={() => setPanelCompact((value) => !value)}
                aria-label={panelCompact ? "Expand headquarters panel" : "Compact headquarters panel"}
                aria-pressed={panelCompact}
              >
                <span>{panelCompact ? "Expand" : "Compact"}</span>
              </button>
              <button
                className="icon-button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
              >
                <span className="glyph-settings">☷</span>
              </button>
            </div>
          </header>
          <div className="environment-nav">{nav}</div>
          {isScene &&
            screen !== "academy" &&
            roomNodes[room].map((node, index) => (
              <button
                key={node.label}
                id={`pin${index}`}
                className={`world-pin world-pin-${room} ${index === focusedNode ? "pin-focused" : ""} ${index === 0 && room === "northwatch" ? "pin-alert" : ""}`}
                onClick={() => {
                  setFocusedNode(index);
                  setTab(node.tab);
                  setSelectedEvidence(null);
                  cue("inspect");
                }}
                aria-label={`Inspect ${node.label}`}
              >
                <i>
                  <Icon name={node.icon} />
                </i>
                <span>{node.label}</span>
              </button>
            ))}
          <section
            className={`command-panel ${screen === "academy" ? "academy-panel" : ""}`}
          >
            {screen === "headquarters" && (
              <Headquarters
                sim={sim}
                feedback={feedback}
                onFeedback={setFeedback}
                onSelect={chooseMission}
                onBegin={() => begin("M01")}
                onAcademy={() => setScreen("academy")}
                cue={cue}
              />
            )}
            {screen === "mission" && (
              <MissionWorkspace
                mission={mission}
                sim={sim}
                tab={tab}
                setTab={(value) => {
                  setTab(value);
                  setSelectedEvidence(null);
                }}
                dispatch={dispatch}
                feedback={feedback}
                setFeedback={setFeedback}
                readiness={readiness}
                selectedEvidence={selectedEvidence}
                setSelectedEvidence={setSelectedEvidence}
                hint={hint}
                onHint={makeHint}
                onSubmit={submit}
                firewall={firewall}
                setFirewall={setFirewall}
                firewallTested={firewallTested}
                setFirewallTested={setFirewallTested}
                cue={cue}
              />
            )}
            {screen === "debrief" && (
              <Debrief
                mission={mission}
                sim={sim}
                onReplay={() => {
                  dispatch({ type: "reset", missionId: mission.id });
                  if (mission.id === "M02") {
                    setFirewall({
                      source: "ANY",
                      destination: "0.0.0.0",
                      protocol: "TCP",
                      port: "*",
                      action: "allow",
                    });
                    setFirewallTested(false);
                  }
                  begin(mission.id);
                }}
                onNext={() => {
                  const next = nextMission(sim, mission.id);
                  if (next) begin(next);
                  else setScreen("headquarters");
                }}
                onOpenHQ={() => setScreen("headquarters")}
                cue={cue}
              />
            )}
            {screen === "academy" && (
              <Academy
                lesson={lesson}
                setLesson={(id) => {
                  setLesson(id);
                  setLessonAnswer(null);
                }}
                answer={lessonAnswer}
                setAnswer={setLessonAnswer}
              />
            )}
          </section>
          {screen !== "academy" && (
            <footer
              className="environment-dock"
              aria-label="Facility navigation"
            >
              <span className="dock-caption">ACTIVE ENVIRONMENT /</span>
              {(["northwatch", "deep-vault", "trace-lab"] as const).map(
                (id, index) => (
                  <button
                    key={id}
                    aria-current={room === id ? "location" : undefined}
                    onClick={() => openRoom(id)}
                  >
                    <b>0{index + 1}</b>
                    {roomName[id]}
                    {room === id && <i />}
                  </button>
                ),
              )}
              <button
                className="dock-hub"
                onClick={() => setScreen("headquarters")}
              >
                NORTHSTAR / HQ
              </button>
            </footer>
          )}
          {currentRecord && screen === "mission" && (
            <dialog
              className="evidence-dialog"
              open
              aria-label={`Evidence detail: ${currentRecord.title}`}
              onClick={(event) => {
                if (event.target === event.currentTarget)
                  setSelectedEvidence(null);
              }}
            >
              <div className="dialog-rule" />
              <div className="panel-eyebrow">
                {currentRecord.source}{" "}
                <button
                  onClick={() => setSelectedEvidence(null)}
                  aria-label="Close evidence detail"
                >
                  <Icon name="close" size={17} />
                </button>
              </div>
              <h2>{currentRecord.title}</h2>
              <p>{currentRecord.detail}</p>
              <code>{currentRecord.indicator}</code>
              <button
                className={`primary-button evidence-save ${p.evidence.includes(currentRecord.id) ? "saved" : ""}`}
                onClick={() => {
                  dispatch({
                    type: "collect",
                    missionId: mission.id,
                    evidenceId: currentRecord.id,
                  });
                  setSelectedEvidence(null);
                  cue("save");
                }}
              >
                <Icon
                  name={
                    p.evidence.includes(currentRecord.id) ? "check" : "case"
                  }
                />
                {p.evidence.includes(currentRecord.id)
                  ? "EVIDENCE RECORDED"
                  : "ADD TO CASE FILE"}
              </button>
            </dialog>
          )}
        </>
      )}
      <dialog
        className="settings-dialog"
        ref={dialog}
        onCancel={() => setSettingsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setSettingsOpen(false);
        }}
      >
        <div className="dialog-rule" />
        <div className="panel-eyebrow">
          FACILITY SETTINGS{" "}
          <button
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <h2>Simulation controls</h2>
        <label className="setting-row">
          <span>
            Interface sound effects
            <small>Locally generated cues. No music or remote audio.</small>
          </span>
          <input
            type="checkbox"
            checked={!muted}
            onChange={(event) => {
              setMutedUI(!event.target.checked);
              setMuted(!event.target.checked);
              if (event.target.checked) playCue("select", false);
            }}
          />
        </label>
        <label className="setting-row">
          <span>
            Reduced motion
            <small>Pause camera drift and transition movement.</small>
          </span>
          <input
            type="checkbox"
            checked={!motion}
            onChange={(event) => {
              setMotion(!event.target.checked);
              try {
                localStorage.setItem(
                  "cybershield-reduced-motion",
                  String(event.target.checked),
                );
              } catch {
                /* local preference is optional */
              }
            }}
          />
        </label>
        <label className="setting-row">
          <span>
            3D quality
            <small>
              Lower resolution on modest devices; all case data remains
              accessible.
            </small>
          </span>
          <select
            value={quality}
            onChange={(event) => {
              const value = event.target.value as typeof quality;
              setQuality(value);
              try {
                localStorage.setItem("cybershield-quality", value);
              } catch {
                /* local preference is optional */
              }
            }}
          >
            <option value="low">Low / efficient</option>
            <option value="balanced">Balanced</option>
            <option value="high">High detail</option>
          </select>
        </label>
        <p className="safe-note">
          <Icon name="lock" size={17} /> All identities, traffic and evidence
          are synthetic. No real scanning, password capture or external network
          activity is performed.
        </p>
      </dialog>
    </main>
  );
}

function FallbackMap({
  room,
  onChoose,
}: {
  room: Room;
  onChoose: (index: number) => void;
}) {
  return (
    <section
      className={`fallback-map fallback-${room}`}
      aria-label={`${roomName[room]} accessible 2D device map`}
    >
      <div className="fallback-header">
        <span>2D FLOOR PLAN / ACCESSIBLE MODE</span>
        <span>WEBGL UNAVAILABLE</span>
      </div>
      <svg
        className="fallback-plan"
        viewBox="0 0 800 450"
        role="img"
        aria-labelledby="map-title map-description"
      >
        <title id="map-title">{roomName[room]} system map</title>
        <desc id="map-description">
          A diagram of the isolated training location. Select a labelled device
          from the controls below.
        </desc>
        <path d="M115 64h555v308H115zM115 236h555M379 64v308" />
        <path d="m141 348 98-64 120 57 158-173 125 98" strokeDasharray="7 9" />
      </svg>
      <p>
        Use the labelled device controls to inspect this virtual environment.
      </p>
      <div className="fallback-buttons">
        {roomNodes[room].map((node, i) => (
          <button key={node.label} onClick={() => onChoose(i)}>
            <Icon name={node.icon} />
            {node.label}
            <Icon name="arrow" />
          </button>
        ))}
      </div>
    </section>
  );
}

function PanelHeader({
  eyebrow,
  title,
  subtitle,
  onBack,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  onBack?: () => void;
}) {
  return (
    <>
      <div className="panel-eyebrow">
        {eyebrow}
        {onBack && (
          <button className="back-inline" onClick={onBack}>
            <Icon name="back" size={15} /> HEADQUARTERS
          </button>
        )}
      </div>
      <h1 className="panel-title">{title}</h1>
      {subtitle && <p className="panel-subtitle">{subtitle}</p>}
    </>
  );
}

function Headquarters({
  sim,
  feedback,
  onFeedback,
  onSelect,
  onBegin,
  onAcademy,
  cue,
}: {
  sim: SimulationState;
  feedback: string;
  onFeedback: (message: string) => void;
  onSelect: (id: MissionId) => void;
  onBegin: () => void;
  onAcademy: () => void;
  cue: (cue: Cue) => void;
}) {
  const [showMissions, setShowMissions] = useState(true);
  const active = missionById(sim.activeMission);
  return (
    <div className="panel-scroll">
      <PanelHeader
        eyebrow="NORTHSTAR / MORNING BRIEF · 01"
        title="Headquarters"
        subtitle="Four linked environments. One contained training grid."
      />
      <div className="facility-status">
        <span>
          <i className="live-dot" /> TRAINING SERVICES NOMINAL
        </span>
        <span>SEED / {sim.seed}</span>
      </div>
      <section className="selected-operation">
        <div className="operation-number">
          {active.id}
          <small>{active.difficulty}</small>
        </div>
        <div className="operation-main">
          <div className="panel-eyebrow">
            CURRENT ASSIGNMENT / {roomName[active.environment]}
          </div>
          <h2>{active.title}</h2>
          <p>{active.subtitle}</p>
          <div className="operation-meta">
            <span>
              <b>{active.minutes} MIN</b> EST.
            </span>
            <span>
              <b>
                {sim.progress[active.id].evidence.length}/
                {active.evidence.length}
              </b>{" "}
              EVIDENCE
            </span>
            <span>
              <b>{sim.progress[active.id].acknowledged ? "ACK" : "OPEN"}</b>{" "}
              SIEM
            </span>
          </div>
          <button className="primary-button" onClick={onBegin}>
            <Icon name="arrow" />
            {sim.progress[active.id].completed
              ? "REPLAY MISSION 01"
              : sim.progress[active.id].evidence.length
                ? "RESUME INVESTIGATION"
                : "OPEN MISSION BRIEF"}
          </button>
        </div>
      </section>
      <div className="mission-index">
        <div className="mission-index-heading">
          <div className="panel-eyebrow">
            OPERATION REGISTER <span>{progressText(sim)} COMPLETE</span>
          </div>
          <button
            className="text-button"
            onClick={() => setShowMissions(!showMissions)}
            aria-expanded={showMissions}
          >
            {showMissions ? "COLLAPSE" : "EXPAND"}
          </button>
        </div>
        {showMissions && (
          <ol className="mission-list">
            {missions.map((item, index) => {
              const unlocked = isUnlocked(sim, item.id);
              const done = sim.progress[item.id].completed;
              const environment =
                item.environment === "northwatch"
                  ? "NORTHWATCH"
                  : item.environment === "deep-vault"
                    ? "DEEP VAULT"
                    : "TRACE LAB";
              return (
                <li key={item.id}>
                  <button
                    className={`mission-row ${done ? "is-complete" : ""} ${!unlocked ? "is-locked" : ""}`}
                    onClick={() => onSelect(item.id)}
                  >
                    <span className="mission-row-index">0{index + 1}</span>
                    <span className="mission-row-content">
                      <b>{item.title}</b>
                      <small>
                        {environment} · {item.difficulty} · {item.minutes} MIN
                      </small>
                    </span>
                    <span className="mission-state">
                      {done ? (
                        <>
                          <Icon name="check" size={17} />
                          <span className="sr-only">COMPLETED</span>
                        </>
                      ) : unlocked ? (
                        "READY"
                      ) : (
                        <>
                          <Icon name="lock" size={16} />
                          <span className="sr-only">LOCKED</span>
                        </>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <section className="zone-index">
        <div className="panel-eyebrow">
          SPECIALIST SECTORS / CONNECTED TO STATION 07
        </div>
        <div className="zone-lines">
          <button
            onClick={() => {
              onFeedback(
                "Northwatch: mission briefings, office devices and security operations.",
              );
              cue("open");
            }}
          >
            <b>01 / HQ</b>
            <span>Incident command</span>
            <Icon name="arrow" />
          </button>
          <button
            onClick={() => {
              onFeedback(
                "Deep Vault: synthetic network flows, the firewall rule builder and alert correlation.",
              );
              cue("open");
            }}
          >
            <b>02 / VAULT</b>
            <span>Network and SIEM</span>
            <Icon name="arrow" />
          </button>
          <button
            onClick={() => {
              onFeedback(
                "Trace Lab: read-only synthetic exhibits, hash checks and chain-of-custody records.",
              );
              cue("open");
            }}
          >
            <b>03 / TRACE</b>
            <span>Forensic investigation</span>
            <Icon name="arrow" />
          </button>
        </div>
        <button className="academy-link" onClick={onAcademy}>
          OPEN TRAINING ACADEMY <Icon name="arrow" size={17} />
        </button>
      </section>
      {feedback && (
        <p className="feedback" role="status">
          {feedback}
          <button
            className="dismiss-feedback"
            onClick={() => onFeedback("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </p>
      )}
    </div>
  );
}

function MissionWorkspace({
  mission,
  sim,
  tab,
  setTab,
  dispatch,
  feedback,
  setFeedback,
  readiness,
  selectedEvidence,
  setSelectedEvidence,
  hint,
  onHint,
  onSubmit,
  firewall,
  setFirewall,
  firewallTested,
  setFirewallTested,
  cue,
}: {
  mission: MissionDefinition;
  sim: SimulationState;
  tab: MissionTab;
  setTab: (tab: MissionTab) => void;
  dispatch: React.Dispatch<Parameters<typeof simulationReducer>[1]>;
  feedback: string;
  setFeedback: (message: string) => void;
  readiness: ReturnType<typeof reportReadiness>;
  selectedEvidence: string | null;
  setSelectedEvidence: (id: string | null) => void;
  hint: number;
  onHint: () => void;
  onSubmit: () => void;
  firewall: FirewallRule;
  setFirewall: (rule: FirewallRule) => void;
  firewallTested: boolean;
  setFirewallTested: (tested: boolean) => void;
  cue: (cue: Cue) => void;
}) {
  const p = sim.progress[mission.id];
  const [filter, setFilter] = useState("");
  const [eventFilter, setEventFilter] = useState("ALL");
  const filteredEvidence = mission.evidence.filter((item) =>
    `${item.title} ${item.source} ${item.detail}`
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );
  const selected = mission.evidence.find(
    (item) => item.id === selectedEvidence,
  );
  return (
    <div className="panel-scroll mission-panel">
      <PanelHeader
        eyebrow={`${mission.id} / ${mission.difficulty} · ${mission.minutes} MIN`}
        title={mission.title}
        subtitle={mission.subtitle}
        onBack={() => {
          /* The room selector remains available in the dock. */ setTab(
            "brief",
          );
        }}
      />
      <div className="mission-progress">
        <span>
          <b>{p.evidence.length}</b>/{mission.evidence.length} EVIDENCE
        </span>
        <span>
          <b>{p.acknowledged ? 1 : 0}</b>/1 SIEM
        </span>
        <span>
          <b>
            {
              p.actions.filter((id) => mission.requiredActions.includes(id))
                .length
            }
          </b>
          /{mission.requiredActions.length} RESPONSE
        </span>
        <div className="progress-track">
          <i
            style={{
              width: `${Math.min(100, (p.evidence.length / mission.evidence.length) * 45 + (p.acknowledged ? 15 : 0) + (p.conclusion ? 10 : 0) + (p.actions.length / mission.requiredActions.length) * 30)}%`,
            }}
          />
        </div>
      </div>
      <div
        className="mission-tabs"
        role="tablist"
        aria-label="Mission workflow"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`panel-${item.id}`}
            onClick={() => {
              setTab(item.id);
              cue("select");
            }}
          >
            <span>{item.short}</span>
            {item.id === "evidence" && (
              <b>
                {p.evidence.length}/{mission.evidence.length}
              </b>
            )}
            {item.id === "siem" && <b>{p.acknowledged ? "ACK" : "1"}</b>}
          </button>
        ))}
      </div>
      <section
        role="tabpanel"
        id={`panel-${tab}`}
        aria-label={`${mission.title} — ${tabs.find((item) => item.id === tab)?.label}`}
        className="workflow-panel"
      >
        {tab === "brief" && (
          <>
            <div className="panel-eyebrow">
              SHIFT BRIEF / SYNTHETIC SCENARIO
            </div>
            <p className="briefing-copy">{mission.context}</p>
            <div className="panel-eyebrow objective-heading">
              OPERATIONAL OBJECTIVES
            </div>
            <ol className="objective-list">
              {mission.objectives.map((objective, i) => (
                <li
                  key={objective}
                  className={
                    (i === 0 && p.evidence.length === mission.evidence.length
                      ? "objective-done"
                      : "") +
                    (i === 2 && p.acknowledged ? " objective-done" : "")
                  }
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {objective}
                </li>
              ))}
            </ol>
            <div className="brief-callout">
              <Icon name="lock" size={17} />
              <span>
                <b>CONTAINED SIMULATION</b> / No external network calls, actual
                users, credentials or executable files.
              </span>
            </div>
            <button
              className="primary-button"
              onClick={() => {
                setTab("evidence");
                cue("open");
              }}
            >
              BEGIN EVIDENCE REVIEW <Icon name="arrow" />
            </button>
          </>
        )}
        {tab === "evidence" && (
          <>
            <div className="evidence-heading">
              <div>
                <div className="panel-eyebrow">
                  CASE FILE / {p.evidence.length} OF {mission.evidence.length}{" "}
                  VERIFIED SOURCES
                </div>
                <p className="workflow-intro">
                  Records are fixed to the mission seed. Open each source and
                  save it to the case file.
                </p>
              </div>
              <label className="search-evidence">
                <span className="sr-only">Search evidence</span>
                <input
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  placeholder="Search case file"
                />
              </label>
            </div>
            <div className="evidence-list">
              {filteredEvidence.map((item, index) => {
                const collected = p.evidence.includes(item.id);
                return (
                  <article
                    className={`evidence-entry ${collected ? "is-collected" : ""}`}
                    key={item.id}
                  >
                    <div className="evidence-time">
                      {item.time}
                      <span>{collected ? "· VERIFIED" : "· SOURCE"}</span>
                    </div>
                    <div className="evidence-row">
                      <button
                        className="evidence-open"
                        onClick={() => {
                          setSelectedEvidence(item.id);
                          cue("inspect");
                        }}
                      >
                        <span className="evidence-index">0{index + 1}</span>
                        <span>
                          <b>{item.title}</b>
                          <small>{item.source}</small>
                        </span>
                        <Icon name="arrow" size={16} />
                      </button>
                      <button
                        className="collect-button"
                        onClick={() => {
                          dispatch({
                            type: "collect",
                            missionId: mission.id,
                            evidenceId: item.id,
                          });
                          setSelectedEvidence(null);
                          setFeedback(
                            `${item.title} recorded in the case file.`,
                          );
                          cue("save");
                        }}
                        aria-pressed={collected}
                        aria-label={`${collected ? "Remove" : "Record"} ${item.title}`}
                      >
                        {collected ? (
                          <Icon name="check" size={16} />
                        ) : (
                          <Icon name="case" size={16} />
                        )}
                      </button>
                    </div>
                    {collected && (
                      <p className="evidence-indicator">{item.indicator}</p>
                    )}
                  </article>
                );
              })}
              {filteredEvidence.length === 0 && (
                <p className="empty-state">
                  No source matches that search. Try a host, source type or
                  event ID.
                </p>
              )}
            </div>
            {selected && (
              <aside className="inline-evidence" aria-live="polite">
                <button
                  className="inline-close"
                  onClick={() => setSelectedEvidence(null)}
                  aria-label="Close evidence detail"
                >
                  <Icon name="close" size={16} />
                </button>
                <div className="panel-eyebrow">
                  {selected.source} / {selected.time}
                </div>
                <h2>{selected.title}</h2>
                <p>{selected.detail}</p>
                <code>{selected.indicator}</code>
                <button
                  className="text-button"
                  onClick={() => {
                    dispatch({
                      type: "collect",
                      missionId: mission.id,
                      evidenceId: selected.id,
                    });
                    setSelectedEvidence(null);
                    cue("save");
                  }}
                >
                  RECORD IN CASE FILE <Icon name="arrow" size={15} />
                </button>
              </aside>
            )}
          </>
        )}
        {tab === "siem" && (
          <>
            <div className="panel-eyebrow">
              SIEM / RULE-BASED CORRELATION / SEED {sim.seed}
            </div>
            <p className="workflow-intro">
              Every alert below is reproducible and explained by its linked
              synthetic source records.
            </p>
            <div className="alert-summary">
              <span className="severity high">
                {
                  mission.events.filter((event) => event.severity === "HIGH")
                    .length
                }{" "}
                HIGH
              </span>
              <span className="severity medium">
                {
                  mission.events.filter((event) => event.severity === "MEDIUM")
                    .length
                }{" "}
                MEDIUM
              </span>
              <span className="severity low">
                {
                  mission.events.filter(
                    (event) =>
                      event.severity === "LOW" || event.severity === "INFO",
                  ).length
                }{" "}
                INFO / LOW
              </span>
            </div>
            <label className="filter-label">
              EVENT SEVERITY
              <select
                value={eventFilter}
                onChange={(event) => setEventFilter(event.target.value)}
              >
                <option>ALL</option>
                <option>HIGH</option>
                <option>MEDIUM</option>
                <option>LOW</option>
                <option>INFO</option>
              </select>
            </label>
            <div className="siem-events">
              {mission.events
                .filter(
                  (event) =>
                    eventFilter === "ALL" || event.severity === eventFilter,
                )
                .map((event) => (
                  <details className="siem-event" key={event.id}>
                    <summary>
                      <span
                        className={`severity-dot severity-${event.severity.toLowerCase()}`}
                      />
                      <time>{event.time}</time>
                      <b>{event.host}</b>
                      <strong>{event.summary}</strong>
                      <span
                        className={`severity severity-${event.severity.toLowerCase()}`}
                      >
                        {event.severity}
                      </span>
                    </summary>
                    <div className="event-detail">
                      <code>
                        {event.id} · {event.category} · {event.rule}
                      </code>
                      <p>{event.rationale}</p>
                      <div className="event-source">
                        {mission.evidence
                          .filter(
                            (record) =>
                              record.time === event.time ||
                              event.summary
                                .toLowerCase()
                                .includes(
                                  record.title.split(" ")[0].toLowerCase(),
                                ),
                          )
                          .map((record) => record.title)
                          .join(" · ") ||
                          "Synthetic rules and sources from this seeded mission"}
                      </div>
                    </div>
                  </details>
                ))}
            </div>
            <div className="alert-ack">
              <div>
                <b>INCIDENT CORRELATION / {mission.events.length} EVENTS</b>
                <small>
                  {p.acknowledged
                    ? "Reviewed by this analyst"
                    : "Review the linked source rationale, then acknowledge."}
                </small>
              </div>
              <button
                className={`secondary-button ${p.acknowledged ? "acknowledged" : ""}`}
                onClick={() => {
                  dispatch({ type: "acknowledge", missionId: mission.id });
                  cue("save");
                }}
              >
                {p.acknowledged ? (
                  <>
                    <Icon name="check" />
                    ALERT ACKNOWLEDGED
                  </>
                ) : (
                  "ACKNOWLEDGE ALERT"
                )}
              </button>
            </div>
          </>
        )}
        {tab === "response" && (
          <>
            <div className="panel-eyebrow">
              DEFENSIVE CONTROL / SIMULATED STATE ONLY
            </div>
            <p className="workflow-intro">
              Select only actions supported by the evidence. The system records
              simulated decisions; it never changes real devices or policies.
            </p>
            {mission.id === "M02" && (
              <FirewallBuilder
                rule={firewall}
                setRule={setFirewall}
                tested={firewallTested}
                setTested={setFirewallTested}
                onSave={(valid) => {
                  dispatch({
                    type: "firewall",
                    missionId: mission.id,
                    rule: firewall,
                  });
                  setFirewallTested(valid);
                  if (valid) {
                    dispatch({
                      type: "response",
                      missionId: mission.id,
                      actionId: "block-destination",
                      enabled: true,
                    });
                    dispatch({
                      type: "response",
                      missionId: mission.id,
                      actionId: "keep-internal-allow",
                      enabled: true,
                    });
                    setFeedback("");
                    cue("save");
                  } else {
                    dispatch({
                      type: "response",
                      missionId: mission.id,
                      actionId: "block-destination",
                      enabled: false,
                    });
                    setFeedback(
                      "Rule test failed. Scope WS-14 → 203.0.113.44 / TCP 443 and choose BLOCK; preserve the internal allow.",
                    );
                    cue("alert");
                  }
                }}
              />
            )}
            <div className="action-list">
              {mission.availableActions.map((action) => {
                const checked = p.actions.includes(action.id);
                return (
                  <label
                    key={action.id}
                    className={`action-option ${checked ? "action-selected" : ""} ${action.disruptive ? "action-disruptive" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => {
                        dispatch({
                          type: "response",
                          missionId: mission.id,
                          actionId: action.id,
                          enabled: event.target.checked,
                        });
                        setFeedback("");
                        cue(event.target.checked ? "select" : "inspect");
                      }}
                    />
                    <span className="action-check">
                      <Icon name="check" size={14} />
                    </span>
                    <span className="action-copy">
                      <b>{action.label}</b>
                      <small>{action.detail}</small>
                    </span>
                    {action.recommended ? (
                      <em>RECOMMENDED</em>
                    ) : action.disruptive ? (
                      <em className="warning-label">HIGH IMPACT</em>
                    ) : null}
                  </label>
                );
              })}
            </div>
            {mission.id === "M04" && (
              <div className="password-safe">
                <Icon name="lock" />
                <span>
                  <b>Password hygiene exercise</b>
                  <small>
                    The lab never asks for, stores or displays a password.
                    Recommend a unique generated secret in an approved manager
                    and phishing-resistant MFA.
                  </small>
                </span>
              </div>
            )}
          </>
        )}
        {tab === "report" && (
          <>
            <div className="panel-eyebrow">
              INCIDENT REPORT / EVIDENCE-BOUNDED CONCLUSION
            </div>
            <label className="report-label" htmlFor="analyst-conclusion">
              ANALYST FINDING
            </label>
            <div
              className="conclusion-list"
              role="radiogroup"
              aria-label="Analyst finding"
            >
              {mission.conclusions.map((item) => (
                <label
                  key={item.id}
                  className={`conclusion-option ${p.conclusion === item.id ? "conclusion-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="analyst-conclusion"
                    id={`conclusion-${item.id}`}
                    checked={p.conclusion === item.id}
                    onChange={() => {
                      dispatch({
                        type: "conclude",
                        missionId: mission.id,
                        conclusionId: item.id,
                      });
                      setFeedback("");
                      cue("select");
                    }}
                  />
                  <span className="radio-mark" />
                  <span>
                    <b>{item.title}</b>
                    <small>{item.explanation}</small>
                  </span>
                </label>
              ))}
            </div>
            {p.conclusion && (
              <div
                className={`finding-explanation ${p.conclusion === mission.correctConclusion ? "finding-supported" : "finding-caution"}`}
                aria-live="polite"
              >
                <b>
                  {p.conclusion === mission.correctConclusion
                    ? "SUPPORTED BY THE RECORDED EVIDENCE"
                    : "REVIEW THE SOURCE RECORDS"}
                </b>
                <p>
                  {
                    mission.conclusions.find((item) => item.id === p.conclusion)
                      ?.explanation
                  }
                </p>
              </div>
            )}
            <label className="report-label" htmlFor="analyst-notes">
              ANALYST NOTES / OPTIONAL, LOCAL ONLY
            </label>
            <textarea
              id="analyst-notes"
              maxLength={480}
              value={p.reportNotes}
              onChange={(event) =>
                dispatch({
                  type: "notes",
                  missionId: mission.id,
                  value: event.target.value,
                })
              }
              placeholder="Summarize what is observed, what is not confirmed, and the response taken."
            />
            <span className="character-count">{p.reportNotes.length}/480</span>
            <div className="readiness-list">
              <div className="panel-eyebrow">SUBMISSION CHECKLIST</div>
              {[
                `${p.evidence.length}/${mission.evidence.length} synthetic sources recorded`,
                p.acknowledged
                  ? "SIEM correlation acknowledged"
                  : "SIEM correlation not yet acknowledged",
                p.conclusion === mission.correctConclusion
                  ? "Finding is supported by the source records"
                  : p.conclusion
                    ? "Finding needs review against source records"
                    : "Choose an analyst finding",
                mission.requiredActions.every((id) => p.actions.includes(id))
                  ? "Required defensive actions recorded"
                  : "Required defensive actions are incomplete",
                mission.id !== "M02" || validFirewall(p.firewall)
                  ? mission.id === "M02"
                    ? "Narrow firewall rule saved"
                    : "Response scope reviewed"
                  : "Firewall rule needs review",
              ].map((line, i) => {
                const ok =
                  i === 0
                    ? p.evidence.length === mission.evidence.length
                    : i === 1
                      ? p.acknowledged
                      : i === 2
                        ? p.conclusion === mission.correctConclusion
                        : i === 3
                          ? mission.requiredActions.every((id) =>
                              p.actions.includes(id),
                            )
                          : mission.id !== "M02" || validFirewall(p.firewall);
                return (
                  <div key={line} className={ok ? "check-ok" : "check-pending"}>
                    <Icon name={ok ? "check" : "case"} size={15} />
                    {line}
                  </div>
                );
              })}
              {p.actions.some(
                (id) =>
                  mission.availableActions.find((action) => action.id === id)
                    ?.disruptive,
              ) && (
                <div className="check-pending">
                  <Icon name="hint" size={15} />
                  High-impact action selected; score penalty will apply.
                </div>
              )}
            </div>
            <button
              className="primary-button submit-button"
              onClick={onSubmit}
              aria-disabled={!readiness.ready}
            >
              {p.completed ? "OPEN MISSION DEBRIEF" : "SUBMIT INCIDENT REPORT"}
              <Icon name="arrow" />
            </button>
            {p.completed && (
              <button
                className="text-button"
                onClick={() => {
                  setFeedback(
                    "This mission is already complete. Use Replay in the debrief to run a clean attempt.",
                  );
                }}
              >
                VIEW SAVED RESULT
              </button>
            )}
          </>
        )}
      </section>
      {feedback && (
        <p className="feedback" role="status">
          {feedback}
          <button
            className="dismiss-feedback"
            onClick={() => setFeedback("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </p>
      )}
      <button className="hint-button" onClick={onHint}>
        <Icon name="hint" size={16} />
        REQUEST GUIDANCE / {Math.min(p.hintsUsed, 3)} OF 3{" "}
        <span>−3 SCORE PER HINT</span>
      </button>
      {hint > 0 && (
        <aside className="hint-copy" role="status">
          <span className="panel-eyebrow">
            ANALYST GUIDANCE / {Math.min(hint, 3)}
          </span>
          {mission.hints[Math.min(hint - 1, 2)]}
        </aside>
      )}
      <div className="panel-footnote">
        SCENARIO SEED {sim.seed} · STATE STORED ON THIS DEVICE
      </div>
    </div>
  );
}

function FirewallBuilder({
  rule,
  setRule,
  tested,
  setTested,
  onSave,
}: {
  rule: FirewallRule;
  setRule: (rule: FirewallRule) => void;
  tested: boolean;
  setTested: (tested: boolean) => void;
  onSave: (valid: boolean) => void;
}) {
  const update = (value: Partial<FirewallRule>) => {
    setRule({ ...rule, ...value });
    setTested(false);
  };
  const valid = validFirewall(rule);
  return (
    <section className="firewall-builder">
      <div className="panel-eyebrow">RULE COMPOSER / SIMULATION ONLY</div>
      <div className="rule-grid">
        <label>
          VIRTUAL SOURCE
          <select
            value={rule.source}
            onChange={(event) => update({ source: event.target.value })}
          >
            <option>ANY</option>
            <option>WS-14</option>
            <option>VLAN-20</option>
          </select>
        </label>
        <label>
          DOCUMENTATION DESTINATION
          <select
            value={rule.destination}
            onChange={(event) => update({ destination: event.target.value })}
          >
            <option>0.0.0.0</option>
            <option>203.0.113.44</option>
            <option>192.168.20.10</option>
          </select>
        </label>
        <label>
          PROTOCOL
          <select
            value={rule.protocol}
            onChange={(event) => update({ protocol: event.target.value })}
          >
            <option>TCP</option>
            <option>UDP</option>
          </select>
        </label>
        <label>
          PORT
          <input
            inputMode="numeric"
            value={rule.port}
            onChange={(event) =>
              update({
                port: event.target.value.replace(/[^0-9*]/g, "").slice(0, 5),
              })
            }
          />
        </label>
        <label>
          DECISION
          <select
            value={rule.action}
            onChange={(event) =>
              update({ action: event.target.value as FirewallRule["action"] })
            }
          >
            <option value="allow">ALLOW</option>
            <option value="block">BLOCK</option>
          </select>
        </label>
      </div>
      <div className="rule-preview">
        <span>WS-14 → 203.0.113.44:443</span>
        <b>{valid ? "BLOCK" : "MATCH EXACT SYNTHETIC FLOW"}</b>
      </div>
      <button
        className="secondary-button"
        onClick={() => {
          setTested(valid);
          onSave(valid);
        }}
      >
        {valid ? "TEST AND SAVE RULE" : "SAVE RULE / REVIEW MATCH"}
        <Icon name="arrow" size={15} />
      </button>
      {tested && valid && (
        <p className="firewall-result" role="status">
          <Icon name="check" size={16} />
          203.0.113.44:443 → BLOCK · 192.168.20.10:443 → ALLOW
        </p>
      )}
    </section>
  );
}

function Debrief({
  mission,
  sim,
  onReplay,
  onNext,
  onOpenHQ,
  cue,
}: {
  mission: MissionDefinition;
  sim: SimulationState;
  onReplay: () => void;
  onNext: () => void;
  onOpenHQ: () => void;
  cue: (cue: Cue) => void;
}) {
  const p = sim.progress[mission.id];
  const correct = mission.conclusions.find(
    (item) => item.id === mission.correctConclusion,
  )!;
  const xp = points(sim);
  const next = nextMission(sim, mission.id);
  const disruptionPenalty = p.actions.reduce(
    (sum, id) =>
      sum +
      (mission.availableActions.find((action) => action.id === id)?.disruptive
        ? 12
        : 0),
    0,
  );
  return (
    <div className="panel-scroll debrief-view">
      <PanelHeader
        eyebrow={`${mission.id} / AFTER-ACTION REVIEW`}
        title="Mission debrief"
        subtitle="A source-grounded review of this synthetic exercise."
        onBack={onOpenHQ}
      />
      <div className="debrief-score">
        <div className="score-seal">
          <b>{p.score}</b>
          <small>/ 100</small>
        </div>
        <div>
          <div className="panel-eyebrow">
            RESPONSE EFFECTIVENESS /{" "}
            {p.score >= 90
              ? "DISCIPLINED"
              : p.score >= 70
                ? "EFFECTIVE"
                : "DEVELOPING"}
          </div>
          <h2>{mission.title}</h2>
          <p>
            {p.score >= 90
              ? "Strong evidence coverage and proportionate controls."
              : "The review below identifies useful next steps for a stronger response."}
          </p>
          <div className="experience-line">
            ANALYST LEVEL <b>L{Math.min(4, 1 + Math.floor(xp / 100))}</b> · {xp}{" "}
            XP · {progressText(sim)} MISSIONS COMPLETE
          </div>
        </div>
      </div>
      <div className="panel-eyebrow after-action-title">
        FINDING / VERIFIED SOURCES / DECISIONS
      </div>
      <article className="debrief-report">
        <span className="panel-eyebrow">RECORDED CONCLUSION</span>
        <h3>
          {p.conclusion
            ? mission.conclusions.find((item) => item.id === p.conclusion)
                ?.title
            : correct.title}
        </h3>
        <p>{correct.explanation}</p>
        <div className="score-breakdown">
          <span>
            Evidence coverage{" "}
            <b>
              {Math.round((p.evidence.length / mission.evidence.length) * 40)} /
              40
            </b>
          </span>
          <span>
            SIEM review <b>{p.acknowledged ? "15 / 15" : "0 / 15"}</b>
          </span>
          <span>
            Conclusion{" "}
            <b>
              {p.conclusion === mission.correctConclusion
                ? "25 / 25"
                : "0 / 25"}
            </b>
          </span>
          <span>
            Proportionate response{" "}
            <b>
              {Math.round(
                (mission.requiredActions.filter((id) => p.actions.includes(id))
                  .length /
                  mission.requiredActions.length) *
                  20,
              )}{" "}
              / 20
            </b>
          </span>
          {disruptionPenalty > 0 && (
            <span>
              High-impact action <b>−{disruptionPenalty}</b>
            </span>
          )}
          <span>
            Guidance <b>−{p.hintsUsed * 3}</b>
          </span>
        </div>
        {p.reportNotes && (
          <p className="saved-report-notes">
            <b>ANALYST NOTES</b>
            <br />
            {p.reportNotes}
          </p>
        )}
      </article>
      <article className="debrief-report debrief-outcome">
        <span className="panel-eyebrow">SIMULATED ORGANIZATIONAL IMPACT</span>
        <p>
          {p.actions.some(
            (id) =>
              mission.availableActions.find((item) => item.id === id)
                ?.disruptive,
          )
            ? "The selected high-impact action carries an avoidable disruption penalty. The training grid simulated no real outage."
            : "All consequences are confined to the deterministic training grid. No real device, account or network was modified."}
        </p>
      </article>
      <div className="debrief-actions">
        <button className="secondary-button" onClick={onReplay}>
          <Icon name="replay" />
          REPLAY MISSION
        </button>
        <button
          className="primary-button"
          onClick={() => {
            onNext();
            cue("open");
          }}
        >
          {next ? `NEXT OPERATION / ${next}` : "RETURN TO HEADQUARTERS"}
          <Icon name="arrow" />
        </button>
      </div>
    </div>
  );
}

const lessons = [
  {
    id: "phishing",
    category: "INCIDENT RESPONSE",
    title: "Phishing indicators",
    copy: "Display names are easy to copy. Compare the actual sender and reply-to with a trusted directory. Preserve headers and check proxy and authentication records before stating impact.",
    question:
      "The link was denied before it loaded and the user entered no credentials. What is supported?",
    answers: [
      {
        id: "bounded",
        label:
          "A likely phishing attempt was blocked; verify scope and report the finding.",
      },
      { id: "takeover", label: "The organization is confirmed compromised." },
      { id: "ignore", label: "A familiar logo makes it safe." },
    ],
    right: "bounded",
    explain:
      "Correct. The header mismatch warrants action; a DENY plus no credential entry does not support a confirmed takeover.",
  },
  {
    id: "passwords",
    category: "IDENTITY SECURITY",
    title: "Password security",
    copy: "Use a unique, long password generated and kept by an approved password manager. Use phishing-resistant MFA where available. Never paste passwords, recovery codes or MFA approvals into a training exercise or incident chat.",
    question:
      "An employee receives MFA prompts they did not request. What should a responder do first?",
    answers: [
      {
        id: "approve",
        label: "Approve one prompt to see whether it resolves.",
      },
      {
        id: "secure",
        label:
          "Tell them to deny prompts, report the event, and review/revoke only unverified sessions.",
      },
      {
        id: "share",
        label: "Ask the employee to send their password for verification.",
      },
    ],
    right: "secure",
    explain:
      "Correct. Never approve an unexpected MFA request or collect a secret. Verify session evidence and scope before a proportionate response.",
  },
  {
    id: "network",
    category: "NETWORK DEFENSE",
    title: "Traffic & firewalls",
    copy: "Correlate source, destination, protocol, port and timing. A single port or repeated cadence is an indicator, not attribution. A narrow firewall rule limits one supported flow while preserving trusted services.",
    question:
      "One virtual host repeatedly calls an unapproved lab address on TCP 443. Which policy is best scoped?",
    answers: [
      {
        id: "narrow",
        label:
          "Block that host and destination; verify known internal HTTPS stays allowed.",
      },
      {
        id: "segment",
        label: "Block all TCP 443 throughout the organization.",
      },
      {
        id: "allow-all",
        label: "Allow every destination because HTTPS is encrypted.",
      },
    ],
    right: "narrow",
    explain:
      "Correct. Protocol alone does not establish trust. Scope the deny to the observed host/destination and validate the allow path.",
  },
  {
    id: "siem",
    category: "DETECTION",
    title: "Explainable SIEM",
    copy: "A useful alert links normalized events to a named rule and original synthetic sources. Acknowledge only after reviewing the rule logic and distinguishing indicators from confirmed impact.",
    question: "A rule fires on a reply-to mismatch. What does that alert mean?",
    answers: [
      { id: "proof", label: "It is proof that the sender stole credentials." },
      {
        id: "indicator",
        label:
          "It is an explainable indicator that needs contextual investigation.",
      },
      { id: "delete", label: "Dismiss it without reviewing linked evidence." },
    ],
    right: "indicator",
    explain:
      "Correct. Detection rules surface indicators; the analyst checks corroborating message, proxy, endpoint and authentication sources.",
  },
  {
    id: "forensics",
    category: "DIGITAL FORENSICS",
    title: "Evidence & custody",
    copy: "Preserve a read-only original, make a working copy and document every transfer. A matching digest supports byte integrity for the recorded copy; it cannot, alone, prove attribution or intent.",
    question:
      "The working-copy digest matches the collection manifest. What can you conclude?",
    answers: [
      {
        id: "integrity",
        label:
          "The recorded copy matches the manifest; continue with documented, bounded analysis.",
      },
      { id: "guilt", label: "A named employee is guilty." },
      { id: "tamper", label: "The evidence was modified." },
    ],
    right: "integrity",
    explain:
      "Correct. The match supports integrity in scope. Keep custody documented and avoid unsupported attribution.",
  },
  {
    id: "network-basics",
    category: "FOUNDATIONS",
    title: "Network segmentation",
    copy: "Subnets and explicit policies limit which systems may communicate. Map a synthetic source and destination to their expected segment and policy before changing a route or rule.",
    question:
      "A training device needs its known internal update service. What should you check?",
    answers: [
      {
        id: "baseline",
        label:
          "Compare the expected internal flow to the recorded network baseline.",
      },
      { id: "open", label: "Open inbound access from any source." },
      { id: "guess", label: "Guess a route from the address alone." },
    ],
    right: "baseline",
    explain:
      "Correct. Establish the approved source/service baseline and validate an isolated change.",
  },
];
function Academy({
  lesson,
  setLesson,
  answer,
  setAnswer,
}: {
  lesson: string;
  setLesson: (id: string) => void;
  answer: string | null;
  setAnswer: (id: string) => void;
}) {
  const current = lessons.find((item) => item.id === lesson) ?? lessons[0];
  return (
    <div className="panel-scroll academy-view">
      <PanelHeader
        eyebrow="NORTHSTAR / TRAINING ACADEMY"
        title="Practice the reasoning."
        subtitle="Short guided exercises using the same synthetic records as the missions."
      />
      <div className="lesson-nav" role="tablist" aria-label="Training lessons">
        {lessons.map((item, i) => (
          <button
            role="tab"
            aria-selected={item.id === current.id}
            key={item.id}
            onClick={() => setLesson(item.id)}
          >
            <b>{String(i + 1).padStart(2, "0")}</b>
            <span>{item.title}</span>
          </button>
        ))}
      </div>
      <article className="lesson-card">
        <div className="panel-eyebrow">{current.category} / 4 MIN</div>
        <h2>{current.title}</h2>
        <p>{current.copy}</p>
        <div className="lesson-question">
          <div className="panel-eyebrow">CHECK YOUR REASONING</div>
          <h3>{current.question}</h3>
          {current.answers.map((option) => (
            <button
              key={option.id}
              className={`lesson-answer ${answer === option.id ? (option.id === current.right ? "answer-correct" : "answer-wrong") : ""}`}
              onClick={() => setAnswer(option.id)}
              aria-pressed={answer === option.id}
            >
              {option.label}
              <Icon
                name={
                  answer === option.id
                    ? option.id === current.right
                      ? "check"
                      : "close"
                    : "arrow"
                }
                size={16}
              />
            </button>
          ))}
          {answer && (
            <p
              className={
                answer === current.right
                  ? "answer-explanation correct"
                  : "answer-explanation"
              }
              aria-live="polite"
            >
              {answer === current.right
                ? current.explain
                : `Review the source record, then try again. ${current.explain}`}
            </p>
          )}
        </div>
        <div className="lesson-footer">
          <span>NO PASSWORDS, KEYS OR PERSONAL DATA ARE COLLECTED.</span>
          <span>
            EXERCISE {lessons.indexOf(current) + 1} / {lessons.length}
          </span>
        </div>
      </article>
    </div>
  );
}

export default App;
