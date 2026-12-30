import { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/bodoni-moda/latin-400.css";
import "@fontsource/archivo-black/latin-400.css";
import "./styles.css";
import { invalidate } from "@react-three/fiber";
import Scene, { initial } from "./Scene";
import { concepts, evidence, indexOf, incident, type Concept } from "./data";

const paths = {
  arrow: "M3 12h17m-6-6 6 6-6 6",
  back: "M21 12H4m6 6-6-6 6-6",
  play: "M6 4v16l13-8z",
  resume: "M5 5v14m5-14v14l10-7z",
  academy: "M2 8l10-5 10 5-10 5z M6 10v6q6 5 12 0v-6M22 8v8",
  settings: "M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z",
  concepts: "M3 4h4v16H3zM10 4h4v16h-4zM17 4h4v16h-4z",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  close: "M5 5l14 14M5 19 19 5",
  reset: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
  links: "M9 5h6v5H9zm-7 11h6v5H2zm14 0h6v5h-6zM12 10v3m-7 3v-3h14v3",
  mail: "M2 5h20v14H2zM2 5l10 8L22 5",
  pin: "M6 3h12v18l-6-4-6 4z",

  check: "M3 12l6 6L21 6",
  compass:
    "M12 1v4M1 12h4M12 19v4M19 12h4M16 8l-3 5-5 3 3-5zM21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  rack: "M3 4h18v6H3zm0 10h18v6H3zM6 7h2m-2 10h2",
  monitor: "M2 4h20v13H2zm6 17h8m-4-4v4",
  mouse: "M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4",
};
type SymbolName = keyof typeof paths;
function Icon({ name }: { name: SymbolName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Mark({ kind }: { kind: string }) {
  if (kind === "b")
    return (
      <svg
        className="seal"
        viewBox="0 0 90 90"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        <circle cx="45" cy="45" r="36" />
        <circle cx="45" cy="45" r="40" strokeDasharray="1 3" />
        <path
          d="M45 0v90M0 45h90M20 32l25-14 25 14-25 42zM26 35l19-10 19 10-19 32zM35 40l10-6 10 6-10 17z"
          strokeWidth="1.5"
        />
      </svg>
    );
  return (
    <svg
      className="mark"
      viewBox="0 0 48 50"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M2 1h44v8H10v17l14 13 14-13v-4H23l-7-8h30v15L24 50 2 29z" />
      <path d="M16 22l12 10-4 3-8-7z" />
    </svg>
  );
}
function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem("cs-lab-" + key) ?? "null");
  } catch {
    return null;
  }
}
function save(key: string, val: unknown) {
  try {
    localStorage.setItem("cs-lab-" + key, JSON.stringify(val));
  } catch {
    /* Ephemeral mode */
  }
}
const webgl = !!document.createElement("canvas").getContext("webgl2");
function Lab({ concept }: { concept: Concept }) {
  const { key: k, labels } = concept,
    a = k === "a",
    b = k === "b",
    c = k === "c";
  const [work, setWork] = useState(false);
  const [checkpoint, setCheckpoint] = useState<{
    saved: number[];
    focus: number;
  } | null>(() => read(k));
  const [focus, setFocus] = useState(-1),
    [saved, setSaved] = useState<number[]>([]);
  const [modal, setModal] = useState(""),
    [answer, setAnswer] = useState("");
  const [motion, setMotion] = useState<boolean>(
    () =>
      read("motion") ?? !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [flat, setFlat] = useState<boolean>(() => !webgl || !!read("flat"));
  const [links, setLinks] = useState(false),
    [spread, setSpread] = useState(1.18);
  const view = useRef(initial()).current;
  const dialog = useRef<HTMLDialogElement>(null);
  const item = evidence[indexOf(concept)][focus];
  function reset() {
    invalidate();
    Object.assign(view, initial());
    setSpread(1.18);
    setFocus(-1);
  }
  function enter(resume = false) {
    reset();
    setLinks(false);
    setSaved(resume && checkpoint ? checkpoint.saved : []);
    if (resume && checkpoint) setFocus(checkpoint.focus);
    setWork(true);
  }
  function inspect(i: number) {
    reset();
    setFocus(i);
  }
  function back() {
    if (modal) setModal("");
    else if (focus >= 0) setFocus(-1);
    else if (work) {
      reset();
      setWork(false);
    }
  }
  function zoom(dir: number) {
    invalidate();
    view.zoom = Math.max(0.85, Math.min(1.62, view.zoom + dir * 0.15));
  }
  useEffect(() => {
    if (work) {
      const cp = { saved, focus };
      setCheckpoint(cp);
      save(k, cp);
    }
  }, [work, k, saved, focus]);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
    setAnswer("");
  }, [modal]);
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (modal || e.target instanceof HTMLInputElement) return;
      if (e.key === "Escape") back();
      else if (["1", "2", "3"].includes(e.key))
        location.hash = concepts[Number(e.key) - 1].key;
      else if (
        e.key === "Enter" &&
        !(e.target instanceof HTMLButtonElement) &&
        !work
      )
        enter();
      else if (work) {
        if (e.key.toLowerCase() === "r") reset();
        if (e.key === "+" || e.key === "=") zoom(1);
        if (e.key === "-") zoom(-1);
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const dir = e.key === "ArrowRight" ? 1 : -1;
          if (b)
            inspect(focus < 0 ? (dir === 1 ? 0 : 2) : (focus + dir + 3) % 3);
          else {
            view.turn += dir * 0.18;
            invalidate();
          }
        }
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });
  const conceptButton = (
    <button className="conceptBtn micro" onClick={() => setModal("Concepts")}>
      <Icon name="concepts" />
      Concepts
    </button>
  );
  const controls = (
    <div className="tools">
      {!flat && (
        <>
          {a && (
            <button
              aria-label="Network paths"
              title="Network paths"
              aria-pressed={links}
              onClick={() => setLinks(!links)}
            >
              <Icon name="links" />
              <span>Network</span>
            </button>
          )}
          <button
            aria-label={b ? "Step back" : "Zoom out"}
            title={b ? "Step back" : "Zoom out"}
            onClick={() => zoom(-1)}
          >
            <Icon name="minus" />
          </button>
          <button
            aria-label={b ? "Step forward" : "Zoom in"}
            title={b ? "Step forward" : "Zoom in"}
            onClick={() => zoom(1)}
          >
            <Icon name="plus" />
          </button>
          <button
            aria-label="Reset view"
            title="Reset view (R)"
            onClick={reset}
          >
            <Icon name="reset" />
          </button>
        </>
      )}
      <button
        aria-label="Settings"
        title="Settings"
        onClick={() => setModal("Settings")}
      >
        <Icon name="settings" />
      </button>
    </div>
  );
  const menu = (
    <nav aria-label="Main menu">
      {(
        [
          "Start Simulation",
          "Continue Mission",
          "Training Academy",
          "Settings",
        ] as const
      ).map((label, i) => (
        <button
          aria-label={label}
          key={label}
          className={"menuItem menu" + i}
          disabled={i === 1 && !checkpoint}
          title={
            i === 1 && !checkpoint
              ? "Start a simulation to create a checkpoint"
              : undefined
          }
          onClick={() => (i < 2 ? enter(i === 1) : setModal(label))}
        >
          {a && (
            <Icon
              name={(["play", "resume", "academy", "settings"] as const)[i]}
            />
          )}
          {c && <small>0{i + 1}</small>}
          {label}
          {((a && i === 0) || c) && <Icon name="arrow" />}
        </button>
      ))}
    </nav>
  );
  const evidencePanel = item && (
    <aside className="detail" aria-label="Evidence inspector">
      <div className="line micro">
        <span>
          {labels[focus]} &nbsp;/&nbsp; {item.time}
        </span>
        <button aria-label="Close evidence" onClick={() => setFocus(-1)}>
          <Icon name="close" />
        </button>
      </div>
      <h2>{item.title}</h2>
      <p>{item.text}</p>
      <small className="micro">{item.source}</small>
      <code>{item.value}</code>
      <button
        className="save"
        onClick={() =>
          setSaved(
            saved.includes(focus)
              ? saved.filter((n) => n !== focus)
              : [...saved, focus],
          )
        }
      >
        <Icon name={saved.includes(focus) ? "check" : "pin"} />
        {saved.includes(focus) ? "Remove from evidence" : "Save evidence"}
      </button>
    </aside>
  );
  return (
    <main
      className={[
        k,
        work ? "work" : "entry",
        motion ? "motion" : "",
        flat ? "flat" : "",
        focus >= 0 ? "focused" : "",
      ].join(" ")}
    >
      {!flat && (
        <Scene
          kind={k}
          work={work}
          motion={motion && !modal}
          view={view}
          links={links}
          focus={focus}
          spread={spread}
        />
      )}
      <div className="grade" />
      {!work ? (
        <section className="start">
          {a && (
            <>
              <header>
                <div className="brand">
                  <Mark kind={k} />
                  <div>
                    NORTHSTAR<small>SECURITY DIVISION</small>
                  </div>
                </div>
                {conceptButton}
              </header>
              <div className="titles">
                <div className="eyebrow micro">
                  <span />
                  Cybersecurity simulator
                </div>
                <h1>
                  CYBERSHIELD <em>AI</em>
                </h1>
                <div className="motto">Investigate. Defend. Survive.</div>
                {menu}
              </div>
              <footer>
                <div className="micro build">
                  <i />
                  Visual prototype &nbsp; / &nbsp; A
                </div>
                <div className="place">
                  <Icon name="compass" />
                  <div>
                    Northstar &nbsp;/&nbsp; Station 07
                    <small>66&deg; 04&prime; N 23&deg; 08&prime; W</small>
                  </div>
                </div>
              </footer>
            </>
          )}
          {b && (
            <>
              <header>
                <div className="micro">B &nbsp; / &nbsp; Deep Vault</div>
                {conceptButton}
              </header>
              <div className="titles">
                <Mark kind={k} />
                <h1>
                  CyberShield <em>AI</em>
                </h1>
                <div className="motto">Investigate. Defend. Survive.</div>
              </div>
              <footer>{menu}</footer>
            </>
          )}
          {c && (
            <>
              <header>
                <div className="brand">
                  <Mark kind={k} />
                  Trace Lab &nbsp; / &nbsp; C
                </div>
                {conceptButton}
              </header>
              <div className="titles">
                <div className="micro">Cybersecurity simulator</div>
                <h1>
                  CYBER<em>AI</em>
                  <br />
                  SHIELD
                </h1>
                <div className="motto">Investigate. Defend. Survive.</div>
                {menu}
              </div>
              <div className="specimen micro">
                <div className="barcode" />
                Fig. 01 &nbsp;/&nbsp; WS-14
                <br />
                Forensic disk image
              </div>
              {!flat && (
                <div className="rotate micro">
                  <Icon name="mouse" />
                  Drag to rotate
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <section className="desk">
          <header>
            <button
              className="return"
              onClick={() => {
                reset();
                setWork(false);
              }}
              aria-label="Main menu"
              title="Main menu"
            >
              <Icon name="back" />
            </button>
            <div className="mission">
              <div className="micro">
                {c ? "Case file" : b ? "Chapter" : "Mission"} 01 &nbsp; / &nbsp;{" "}
                {b ? "Hall B" : c ? "WS-14" : "Station 07"}
              </div>
              <h1>{incident}</h1>
            </div>
            <button
              aria-label="Evidence"
              className="journal micro"
              onClick={() => setModal("Evidence")}
            >
              <Icon name="pin" />
              Evidence <b>{saved.length}/3</b>
            </button>
          </header>
          {a && (
            <div className="level micro">
              <span />
              L1 &nbsp; / &nbsp; Operations floor
            </div>
          )}
          {c && focus === -1 && (
            <aside className="record">
              <div className="micro">
                Exhibit 01 <span className="barcode" />
              </div>
              <h2>Disk image</h2>
              <p>
                Mira Chen reported a suspicious invoice. Inspect the read-only
                copy of her workstation.
              </p>
              <div className="micro">Evidence sources</div>
              {labels.map((label, i) => (
                <button key={i} onClick={() => inspect(i)}>
                  <small>0{i + 1}</small>
                  {label}
                  <Icon name={saved.includes(i) ? "check" : "arrow"} />
                </button>
              ))}
            </aside>
          )}
          <div className="markers">
            {labels.map((label, i) => (
              <button
                id={"pin" + i}
                key={i}
                className={"pin p" + i + (i === 0 ? " alert" : "")}
                aria-label={"Inspect " + label}
                onClick={() => inspect(i)}
              >
                <span className="target">
                  {c ? (
                    "0" + (i + 1)
                  ) : (
                    <Icon
                      name={
                        saved.includes(i)
                          ? "check"
                          : i === 0
                            ? "mail"
                            : a && i === 2
                              ? "monitor"
                              : "rack"
                      }
                    />
                  )}
                </span>
                <span className="pinText">{label}</span>
              </button>
            ))}
          </div>
          {evidencePanel}
          <footer>
            {a ? (
              <div className="objective">
                <span className="micro">
                  {saved.length === 3
                    ? "Prototype complete"
                    : "Current objective"}
                </span>
                <strong>
                  {saved.length === 3
                    ? "All sample evidence saved"
                    : saved.includes(0)
                      ? saved.includes(1)
                        ? "Check the web request on SOC-02"
                        : "Check the header at the mail relay"
                      : "Review the employee report on WS-14"}
                </strong>
              </div>
            ) : b ? (
              <div className="aisleMove">
                <button
                  aria-label="Previous rack"
                  onClick={() => inspect(focus === -1 ? 2 : (focus + 2) % 3)}
                >
                  <Icon name="back" />
                </button>
                <div>
                  <span className="micro">Rack inspection</span>
                  {focus === -1 ? "Trace the message" : labels[focus]}
                </div>
                <button
                  aria-label="Next rack"
                  onClick={() => inspect((focus + 1) % 3)}
                >
                  <Icon name="arrow" />
                </button>
              </div>
            ) : !flat ? (
              <label className="spread micro">
                Layer spacing
                <input
                  type="range"
                  min=".46"
                  max="1.7"
                  step=".01"
                  value={spread}
                  onChange={(e) => setSpread(+e.target.value)}
                />
              </label>
            ) : null}
            {a && !flat && (
              <div className="hint micro">
                <Icon name="mouse" />
                Drag to orbit &nbsp; · &nbsp; Shift + drag to pan
              </div>
            )}
            {controls}
          </footer>
        </section>
      )}
      <dialog
        ref={dialog}
        onCancel={() => setModal("")}
        onClick={(e) => {
          if (e.target === e.currentTarget) setModal("");
        }}
      >
        <article>
          <div className="line micro">
            <span>CyberShield AI &nbsp; / &nbsp; Visual lab</span>
            <button aria-label="Close" onClick={() => setModal("")}>
              <Icon name="close" />
            </button>
          </div>
          <h2>{modal}</h2>
          {modal === "Concepts" &&
            concepts.map((co, i) => (
              <button
                className="choice"
                key={co.key}
                onClick={() => {
                  setModal("");
                  location.hash = co.key;
                }}
              >
                <b>{i + 1}</b>
                <span>
                  {co.name}
                  <small>{co.kind}</small>
                </span>
                <Icon name={k === co.key ? "check" : "arrow"} />
              </button>
            ))}
          {modal === "Settings" && (
            <>
              <label className="choice">
                Camera drift & particles
                <input
                  type="checkbox"
                  checked={motion}
                  disabled={flat}
                  onChange={() => {
                    save("motion", !motion);
                    setMotion(!motion);
                  }}
                />
              </label>
              <label className="choice">
                2D inspection mode
                <input
                  type="checkbox"
                  checked={flat}
                  disabled={!webgl}
                  onChange={() => {
                    save("flat", !flat);
                    setFlat(!flat);
                    reset();
                  }}
                />
              </label>
              <p>
                {!webgl
                  ? "WebGL 2 is unavailable. Use the evidence list to inspect sources."
                  : "In 3D, drag to change your view. Use + and − to move closer or farther away, and R to reset."}
              </p>
            </>
          )}
          {modal === "Training Academy" && (
            <>
              <p>
                An invoice comes from a familiar display name. What should you
                check before trusting it?
              </p>
              {["The sender and reply-to domains", "The company logo"].map(
                (s, i) => (
                  <button
                    key={s}
                    className="choice"
                    onClick={() =>
                      setAnswer(
                        i
                          ? "A copied logo proves nothing. Try again."
                          : "Correct. Check both addresses against a trusted directory. A mismatch warrants further investigation.",
                      )
                    }
                  >
                    {s}
                    <Icon name="arrow" />
                  </button>
                ),
              )}
              <p role="status">{answer}</p>
            </>
          )}
          {modal === "Evidence" && (
            <>
              {saved.length ? (
                saved.map((i) => (
                  <button
                    key={i}
                    className="choice"
                    onClick={() => {
                      inspect(i);
                      setModal("");
                    }}
                  >
                    {evidence[indexOf(concept)][i].title}
                    <Icon name="arrow" />
                  </button>
                ))
              ) : (
                <p>
                  No evidence saved. Inspect a marked source and choose Save
                  evidence.
                </p>
              )}
            </>
          )}
        </article>
      </dialog>
    </main>
  );
}
function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const change = () => setHash(location.hash);
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const concept = concepts.find((x) => "#" + x.key === hash) ?? concepts[0];
  return <Lab key={concept.key} concept={concept} />;
}
createRoot(document.getElementById("root")!).render(<App />);
