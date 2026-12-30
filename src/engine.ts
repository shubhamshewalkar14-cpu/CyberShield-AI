export type MissionId = "M01" | "M02" | "M03" | "M04";
export type MissionTab = "brief" | "evidence" | "siem" | "response" | "report";

export interface EvidenceRecord {
  id: string;
  time: string;
  title: string;
  source: string;
  detail: string;
  indicator: string;
}

export interface SimEvent {
  id: string;
  time: string;
  category: "Email security" | "Network" | "Authentication" | "Endpoint" | "Forensics";
  severity: "INFO" | "LOW" | "MEDIUM" | "HIGH";
  host: string;
  summary: string;
  rule: string;
  rationale: string;
}

export interface MissionDefinition {
  id: MissionId;
  title: string;
  subtitle: string;
  environment: "northwatch" | "deep-vault" | "trace-lab";
  difficulty: "FOUNDATION" | "INTERMEDIATE" | "ADVANCED" | "PRACTITIONER";
  minutes: number;
  objectives: string[];
  objective: string;
  context: string;
  evidence: EvidenceRecord[];
  events: SimEvent[];
  correctConclusion: string;
  conclusions: { id: string; title: string; explanation: string }[];
  requiredActions: string[];
  availableActions: { id: string; label: string; detail: string; recommended?: boolean; disruptive?: boolean }[];
  hints: string[];
}

const baseMessage: SimEvent[] = [
  {
    id: "EVT-0714-A",
    time: "08:41:06",
    category: "Email security",
    severity: "HIGH",
    host: "MAIL-GW-01",
    summary: "Reply-to domain differs from the sender's claimed Northstar domain.",
    rule: "MAIL-REPLY-04 · External reply-to mismatch",
    rationale: "The display name and sending domain are not proof of identity. This rule flags the external reply-to for review; it does not prove who sent the message.",
  },
  {
    id: "EVT-0714-B",
    time: "08:42:18",
    category: "Network",
    severity: "MEDIUM",
    host: "WS-14",
    summary: "Invoice URL request denied by the web proxy; no page loaded.",
    rule: "WEB-DENY-11 · Untrusted destination",
    rationale: "The synthetic proxy decision is DENY. The observed request is not evidence that a session was established or data left the device.",
  },
  {
    id: "EVT-0714-C",
    time: "08:44:03",
    category: "Endpoint",
    severity: "LOW",
    host: "WS-14",
    summary: "Employee report references message MSG-0714. No credentials were entered.",
    rule: "USER-REPORT-02 · Employee-reported message",
    rationale: "The report matches the mail gateway message ID and records the employee's account. No sign-in or credential submission was observed in this scenario.",
  },
];

const phishingEvidence: EvidenceRecord[] = [
  {
    id: "employee-report",
    time: "08:44:03",
    title: "Employee report",
    source: "Security desk · WS-14",
    detail: "Mira Chen reported 'Revised invoice' and supplied message ID MSG-0714. The synthetic report says she did not enter credentials.",
    indicator: "MSG-0714 · Report received",
  },
  {
    id: "message-header",
    time: "08:41:06",
    title: "Mail header",
    source: "Mail gateway · MAIL-GW-01",
    detail: "The display name says Northstar Billing, but billing@northstar-pay.example is outside Northstar's established northstar.example domain. Reply-To is settle@inbox.example.",
    indicator: "From: billing@northstar-pay.example · Reply-To: settle@inbox.example",
  },
  {
    id: "proxy-denied",
    time: "08:42:18",
    title: "Blocked invoice request",
    source: "Web proxy · WS-14",
    detail: "The employee's browser requested invoice-sync.example. The proxy returned DENY before a page loaded. This confirms an attempted request, not a successful compromise.",
    indicator: "invoice-sync.example · DENY · page not loaded",
  },
  {
    id: "sign-in-review",
    time: "08:43:20",
    title: "Authentication review",
    source: "Identity service · synthetic audit",
    detail: "The training audit contains the employee's expected sign-in and no new session from the invoice destination or unusual sign-in location.",
    indicator: "0 unexpected sign-ins · synthetic event set",
  },
];

const definitions: MissionDefinition[] = [
  {
    id: "M01",
    title: "The Suspicious Email",
    subtitle: "A reported invoice. One blocked request. Establish what actually happened.",
    environment: "northwatch",
    difficulty: "FOUNDATION",
    minutes: 12,
    objective: "Verify the report, establish scope, and contain the message without disrupting a clean endpoint.",
    context: "At 08:44, analyst Mira Chen reported an unexpected invoice request. The organization's security desk preserved message ID MSG-0714. All records below are fictional training data.",
    objectives: ["Inspect the mail header and sender domains", "Correlate the proxy and sign-in records", "Acknowledge the explainable SIEM alert", "Choose proportionate containment and file an incident report"],
    evidence: phishingEvidence,
    events: baseMessage,
    correctConclusion: "phishing-contained",
    conclusions: [
      { id: "phishing-contained", title: "Likely phishing attempt; link blocked before credential entry.", explanation: "This matches the header mismatch, proxy DENY and employee report. It describes observed evidence without claiming a successful compromise or naming an attacker." },
      { id: "confirmed-compromise", title: "Credentials were stolen and the workstation is compromised.", explanation: "The scenario contains no credential submission, established page or unexpected sign-in. This conclusion goes beyond the available evidence." },
      { id: "benign-vendor", title: "Routine vendor message; no response is needed.", explanation: "The sending and reply-to domains do not match the known organization domain and the proxy blocked the destination. Those facts require a defensive response." },
    ],
    requiredActions: ["quarantine-message", "block-sender"],
    availableActions: [
      { id: "quarantine-message", label: "Quarantine message MSG-0714", detail: "Remove this message from synthetic recipient mailboxes while retaining its header for investigation.", recommended: true },
      { id: "block-sender", label: "Block the sending domain at the mail gateway", detail: "Prevent matching synthetic messages from entering this organization's mail simulation.", recommended: true },
      { id: "notify-user", label: "Notify Mira that the link was blocked", detail: "Give the reporter a clear, non-alarmist update and a safe reporting route." },
      { id: "isolate-endpoint", label: "Disconnect WS-14 from the network", detail: "Broadly disrupt a workstation despite a blocked request and no observed compromise.", disruptive: true },
      { id: "force-reset", label: "Force an immediate password reset", detail: "No credential entry or suspicious authentication was observed in this scenario.", disruptive: true },
    ],
    hints: [
      "Start with verifiable evidence: inspect the message header, employee report, proxy decision and authentication review.",
      "Compare the sender and reply-to domains to northstar.example. Then check whether the link loaded and whether an unexpected sign-in exists.",
      "Quarantine the message and block its sender. The proxy denied the request; a device isolation or forced reset is not supported by these records.",
    ],
  },
  {
    id: "M02",
    title: "Traffic After Hours",
    subtitle: "Follow synthetic flows through the vault. Write the narrowest useful firewall rule.",
    environment: "deep-vault",
    difficulty: "INTERMEDIATE",
    minutes: 16,
    objective: "Identify a repeated unapproved outbound flow and block only that destination while preserving trusted internal traffic.",
    context: "A training SIEM correlated repeated outbound attempts from WS-14. The designated investigation range uses documentation-only TEST-NET addresses; no public host is contacted.",
    objectives: ["Compare normal service traffic with repeated outbound attempts", "Trace source, destination, protocol and interval", "Create a narrow simulated firewall rule", "Validate that unrelated internal traffic remains allowed"],
    evidence: [
      { id: "flow-baseline", time: "21:11:00", title: "Normal internal service flow", source: "Network mirror · VLAN 20", detail: "WS-14 reached the internal update service 192.168.20.10 on TCP 443 once. The rule set recognizes this internal destination.", indicator: "192.168.20.14 → 192.168.20.10:443 · ALLOW" },
      { id: "flow-repeat", time: "21:12:00", title: "Repeated outbound attempts", source: "Network mirror · WS-14", detail: "The virtual endpoint attempted TCP 443 to documentation address 203.0.113.44 at regular one-minute intervals. The destination is unapproved in this lab dataset.", indicator: "WS-14 → 203.0.113.44:443 · repeated / 60 s" },
      { id: "flow-dns", time: "21:13:00", title: "Correlated DNS observation", source: "Resolver log · synthetic", detail: "The synthetic resolver maps lab name beacon.training.invalid to 203.0.113.44. The observation supports scoping this flow; it does not establish a real-world actor or malware family.", indicator: "beacon.training.invalid → 203.0.113.44" },
      { id: "flow-policy", time: "21:14:00", title: "Segment policy", source: "Firewall · policy FW-SEG-20", detail: "Internal services are permitted by explicit destination. Unapproved outbound destinations require a case-specific rule. Preserve required internal updates.", indicator: "VLAN 20 · least-privilege rule set" },
    ],
    events: [
      { id: "EVT-2101", time: "21:12:00", category: "Network", severity: "HIGH", host: "WS-14", summary: "Repeated one-minute HTTPS attempts to unapproved 203.0.113.44.", rule: "NET-PERIODIC-07 · Repeated egress", rationale: "The flow cadence and unapproved lab destination warrant investigation. A repeated pattern is an indicator, not proof of malware or data theft." },
      { id: "EVT-2102", time: "21:13:00", category: "Network", severity: "MEDIUM", host: "DNS-SVC-01", summary: "Synthetic resolver maps beacon.training.invalid to the observed documentation address.", rule: "DNS-OBSERVE-02 · Correlated destination", rationale: "The resolver record corroborates which synthetic destination to contain; it is not external threat intelligence." },
      { id: "EVT-2103", time: "21:14:00", category: "Network", severity: "INFO", host: "FW-SEG-20", summary: "Internal update destination remains an approved service.", rule: "FW-ALLOW-03 · Internal service", rationale: "A narrow deny should not interrupt the explicitly trusted internal update path." },
    ],
    correctConclusion: "unapproved-periodic-flow",
    conclusions: [
      { id: "unapproved-periodic-flow", title: "Repeated unapproved outbound flow; scope is one virtual destination.", explanation: "The flow cadence, synthetic DNS observation and baseline support containment of the destination—not blanket isolation or a claim of data theft." },
      { id: "internal-update", title: "Normal internal update traffic; no change is needed.", explanation: "The repeated flow to 203.0.113.44 is distinct from the one approved internal update to 192.168.20.10." },
      { id: "exfiltration-proven", title: "Confirmed data exfiltration to a known attacker.", explanation: "The records show blocked/attempted synthetic flows but no payload, recipient or proof of data transfer or attribution." },
    ],
    requiredActions: ["block-destination", "keep-internal-allow"],
    availableActions: [
      { id: "block-destination", label: "Block the unapproved destination", detail: "Use the rule builder below for WS-14 → 203.0.113.44 / TCP 443.", recommended: true },
      { id: "keep-internal-allow", label: "Preserve the internal update service", detail: "Validate WS-14 → 192.168.20.10 / TCP 443 remains allowed.", recommended: true },
      { id: "isolate-vlan", label: "Block the entire VLAN 20", detail: "Interrupt every user and service on the segment instead of containing the specific destination.", disruptive: true },
    ],
    hints: ["Compare the destination and interval—not just the word HTTPS. One internal update is normal; repeated outbound attempts are not.", "The suspicious destination is 203.0.113.44 on TCP 443. Internal updates use 192.168.20.10 on TCP 443.", "Block that destination from WS-14 and preserve the explicit internal-service allow. Then test both decisions."],
  },
  {
    id: "M03",
    title: "Digital Footprints",
    subtitle: "Preserve the read-only copy. Reconstruct the timeline without unsupported attribution.",
    environment: "trace-lab",
    difficulty: "ADVANCED",
    minutes: 18,
    objective: "Verify evidence integrity, maintain custody and submit a source-grounded timeline.",
    context: "The lab provides a static read-only forensic image and synthetic audit exports. Hashes are illustrative training data; the browser does not acquire or inspect a real device.",
    objectives: ["Inspect the collection record and source metadata", "Compare image and manifest digests", "Preserve a read-only working copy", "Record chain of custody and make a bounded finding"],
    evidence: [
      { id: "forensic-collection", time: "09:04:11", title: "Collection record", source: "Trace Lab · intake", detail: "Exhibit TL-204 is a static synthetic disk image exported from virtual WS-14. The original is write-protected in this exercise.", indicator: "EXHIBIT TL-204 · ORIGINAL · READ ONLY" },
      { id: "forensic-manifest", time: "09:06:32", title: "Signed manifest", source: "Trace Lab · manifest", detail: "The lab manifest records SHA-256: 7d3e9f841a267d4c7b0a35f81624c1090f8a3d6b54e2c19a76b05d3f4c8e2a11. Verify the synthetic exhibit matches this reference before analysis.", indicator: "SHA-256 · 7d3e9f841a267d4c7b0a35f81624c1090f8a3d6b54e2c19a76b05d3f4c8e2a11" },
      { id: "forensic-copy", time: "09:08:07", title: "Working-copy digest", source: "Trace Lab · integrity check", detail: "The training tool recalculated the same digest for the static copy. A matching digest supports integrity in this simulation; it does not authenticate a person or prove intent.", indicator: "MATCH · exhibit TL-204 / working copy" },
      { id: "forensic-browser", time: "09:12:44", title: "Browser event metadata", source: "Trace Lab · synthetic browser log", detail: "The cache contains an entry for invoice-sync.example at 08:42:18. The correlated proxy record denied the request before a page loaded.", indicator: "08:42:18 · blocked URL reference" },
    ],
    events: [
      { id: "EVT-301", time: "09:04:11", category: "Forensics", severity: "INFO", host: "TL-204", summary: "Read-only synthetic exhibit collected with intake record.", rule: "CUSTODY-01 · Collection documented", rationale: "A documented source and write-protected original maintain provenance in the learning exercise." },
      { id: "EVT-302", time: "09:08:07", category: "Forensics", severity: "MEDIUM", host: "TL-204", summary: "Working-copy SHA-256 matches the synthetic manifest.", rule: "INTEGRITY-02 · Digest match", rationale: "The match supports unchanged bytes in this exercise. It is one integrity check, not attribution." },
      { id: "EVT-303", time: "09:12:44", category: "Forensics", severity: "LOW", host: "WS-14", summary: "Browser cache references a destination denied by the proxy.", rule: "TIMELINE-03 · Source correlation", rationale: "Independent source timestamps align with the blocked request; no loaded page is recorded." },
    ],
    correctConclusion: "integrity-bounded",
    conclusions: [
      { id: "integrity-bounded", title: "The exhibit matches its manifest; the timeline confirms a blocked request.", explanation: "This finding is supported by a matching digest and correlated proxy metadata. Preserve the limits of what those records establish." },
      { id: "employee-guilty", title: "The employee intentionally caused an incident.", explanation: "No evidence establishes intent. A digest and a blocked browser request cannot justify accusing a person." },
      { id: "image-altered", title: "The forensic image was modified after collection.", explanation: "The synthetic working-copy digest matches the manifest; there is no mismatch indicator in the supplied evidence." },
    ],
    requiredActions: ["preserve-read-only", "record-custody"],
    availableActions: [
      { id: "preserve-read-only", label: "Preserve the original as read-only", detail: "Analyze the synthetic working copy; do not alter the original exhibit.", recommended: true },
      { id: "record-custody", label: "Record analyst and transfer in chain of custody", detail: "Attach the source, digest result and handling step to the local training record.", recommended: true },
      { id: "attribute-person", label: "Name an employee as responsible", detail: "The provided records do not support an attribution or intent finding.", disruptive: true },
    ],
    hints: ["Begin with exhibit identity, collection method and manifest. Do not infer intent from a filename or cache reference.", "The recorded SHA-256 is 7d3e9f841a267d4c7b0a35f81624c1090f8a3d6b54e2c19a76b05d3f4c8e2a11. Check the copy result and proxy timestamp.", "Keep the original read-only, document custody, and state only that the matching digest and timestamps support integrity and a blocked request."],
  },
  {
    id: "M04",
    title: "Identity Under Pressure",
    subtitle: "Secure a synthetic account while preserving access and user dignity.",
    environment: "northwatch",
    difficulty: "PRACTITIONER",
    minutes: 14,
    objective: "Review sign-in evidence and apply layered, proportionate account safeguards—without ever handling a real password.",
    context: "The identity-lab dataset records a synthetic account receiving repeated MFA prompts after an unexpected sign-in challenge. No password or real user information exists in the simulation.",
    objectives: ["Correlate identity and service events", "Distinguish an attempted challenge from a confirmed session", "Revoke the unverified session and require phishing-resistant MFA", "Recommend unique, generated passwords without collecting credentials"],
    evidence: [
      { id: "identity-challenge", time: "15:20:09", title: "Unexpected sign-in challenge", source: "Identity service · LAB-ACCT-04", detail: "A synthetic account was prompted for sign-in from an unrecognized lab location. The audit marks the attempt as unverified; it contains no password.", indicator: "LAB-ACCT-04 · challenge · no secret stored" },
      { id: "identity-mfa", time: "15:20:42", title: "Repeated MFA prompts", source: "Identity service · synthetic audit", detail: "The lab records five prompts in 33 seconds. The simulated user denies initiating them. No successful MFA approval is recorded.", indicator: "5 denied prompts · 0 approvals" },
      { id: "identity-session", time: "15:21:05", title: "Session review", source: "Identity service · session ledger", detail: "One pending session token is unverified. The prior expected session remains valid. Revoke only the pending session; no credential dump or raw password is shown.", indicator: "1 pending · 1 expected · synthetic only" },
      { id: "identity-guidance", time: "15:22:10", title: "Password hygiene check", source: "Academy · policy record", detail: "The exercise confirms only that the account's reuse status is unknown. Recommend a unique password from an approved manager and phishing-resistant MFA; never ask the user to disclose a password.", indicator: "Secret value: never collected or displayed" },
    ],
    events: [
      { id: "EVT-402", time: "15:20:09", category: "Authentication", severity: "MEDIUM", host: "LAB-ACCT-04", summary: "Sign-in challenge from an unrecognized simulated location.", rule: "IDENTITY-NEWLOC-02 · New location", rationale: "A new-location challenge needs verification; by itself, it is not proof of a successful sign-in." },
      { id: "EVT-403", time: "15:20:42", category: "Authentication", severity: "HIGH", host: "LAB-ACCT-04", summary: "Five MFA prompts without an expected user action; zero approvals.", rule: "MFA-FATIGUE-05 · Repeated unapproved prompts", rationale: "Repeated unrequested prompts can indicate an account protection issue. The exercise records no approval and no password." },
      { id: "EVT-404", time: "15:21:05", category: "Authentication", severity: "LOW", host: "LAB-ACCT-04", summary: "One pending session; expected prior session remains available.", rule: "SESSION-PENDING-03 · Unverified token", rationale: "Revoke the unverified session only and preserve known-good service access." },
    ],
    correctConclusion: "unverified-session",
    conclusions: [
      { id: "unverified-session", title: "Unrequested MFA challenge; one pending session needs protection.", explanation: "Five denied prompts and one unverified token support containment. No approval, password, or confirmed account takeover is recorded." },
      { id: "confirmed-takeover", title: "A confirmed account takeover and password theft occurred.", explanation: "No successful MFA approval or password exposure appears in this synthetic evidence set." },
      { id: "normal-login", title: "Normal login activity; no user notification is needed.", explanation: "The user denied starting five MFA prompts, and a pending unverified session remains." },
    ],
    requiredActions: ["revoke-pending", "require-resistant-mfa"],
    availableActions: [
      { id: "revoke-pending", label: "Revoke the pending unverified session", detail: "Contain one unverified session while retaining the expected prior session.", recommended: true },
      { id: "require-resistant-mfa", label: "Require phishing-resistant MFA for the lab account", detail: "Offer a passkey or hardware security key; never ask for an MFA code or password in chat.", recommended: true },
      { id: "coach-manager", label: "Recommend a unique password in an approved password manager", detail: "No password value is collected, displayed or submitted by this training flow." },
      { id: "disable-account", label: "Disable all account access immediately", detail: "Disconnect legitimate work despite only an unverified challenge in the evidence.", disruptive: true },
    ],
    hints: ["Count successful approvals separately from prompts. Inspect the pending session and expected session before deciding scope.", "Five requests were denied and no approval is recorded. One pending token can be revoked without terminating the known-good session.", "Protect the single unverified session and require phishing-resistant MFA; recommend unique passwords without collecting secrets."],
  },
];

export const missions = definitions;
export const missionById = (id: MissionId) => definitions.find((mission) => mission.id === id)!;

export interface MissionProgress {
  evidence: string[];
  acknowledged: boolean;
  hintsUsed: number;
  conclusion: string | null;
  actions: string[];
  firewall: FirewallRule | null;
  reportNotes: string;
  completed: boolean;
  score: number;
}

export interface FirewallRule {
  source: string;
  destination: string;
  protocol: string;
  port: string;
  action: "allow" | "block";
}

export interface SimulationState {
  seed: number;
  activeMission: MissionId;
  progress: Record<MissionId, MissionProgress>;
}

const emptyProgress = (): MissionProgress => ({
  evidence: [], acknowledged: false, hintsUsed: 0, conclusion: null,
  actions: [], firewall: null, reportNotes: "", completed: false, score: 0,
});

export const initialSimulation = (): SimulationState => ({
  seed: 260129,
  activeMission: "M01",
  progress: { M01: emptyProgress(), M02: emptyProgress(), M03: emptyProgress(), M04: emptyProgress() },
});

export type SimulationAction =
  | { type: "start"; missionId: MissionId }
  | { type: "collect"; missionId: MissionId; evidenceId: string }
  | { type: "acknowledge"; missionId: MissionId }
  | { type: "hint"; missionId: MissionId }
  | { type: "conclude"; missionId: MissionId; conclusionId: string }
  | { type: "response"; missionId: MissionId; actionId: string; enabled: boolean }
  | { type: "firewall"; missionId: MissionId; rule: FirewallRule }
  | { type: "notes"; missionId: MissionId; value: string }
  | { type: "submit"; missionId: MissionId }
  | { type: "reset"; missionId: MissionId };

export const isUnlocked = (state: SimulationState, id: MissionId) => {
  const index = definitions.findIndex((mission) => mission.id === id);
  if (index < 0) return false;
  if (index === 0) return true;
  const prerequisite = definitions[index - 1];
  return prerequisite ? state.progress[prerequisite.id].completed : false;
};

export function validFirewall(rule: FirewallRule | null): boolean {
  return !!rule && rule.source === "WS-14" && rule.destination === "203.0.113.44" &&
    rule.protocol === "TCP" && rule.port === "443" && rule.action === "block";
}

export function reportReadiness(state: SimulationState, id: MissionId) {
  const mission = missionById(id);
  const p = state.progress[id];
  const missing: string[] = [];
  if (p.evidence.length < mission.evidence.length) missing.push(`Inspect all ${mission.evidence.length} evidence sources`);
  if (!p.acknowledged) missing.push("Acknowledge the explainable SIEM alert");
  if (!p.conclusion) missing.push("Write an evidence-based conclusion");
  else if (p.conclusion !== mission.correctConclusion) missing.push("Revise the conclusion to match the observed evidence");
  const missingActions = mission.requiredActions.filter((action) => !p.actions.includes(action));
  if (missingActions.length) missing.push("Select all required, proportionate defensive actions");
  if (id === "M02" && !validFirewall(p.firewall)) missing.push("Save and validate the narrow WS-14 firewall rule");
  return { ready: missing.length === 0, missing };
}

export function missionScore(state: SimulationState, id: MissionId): number {
  const mission = missionById(id);
  const p = state.progress[id];
  const evidence = Math.round((p.evidence.length / mission.evidence.length) * 40);
  const alert = p.acknowledged ? 15 : 0;
  const analysis = p.conclusion === mission.correctConclusion ? 25 : 0;
  const actions = Math.round((mission.requiredActions.filter((action) => p.actions.includes(action)).length / mission.requiredActions.length) * 20);
  const disruption = p.actions.reduce((penalty, action) => penalty + (mission.availableActions.find((item) => item.id === action)?.disruptive ? 12 : 0), 0);
  return Math.max(0, Math.min(100, evidence + alert + analysis + actions - disruption - p.hintsUsed * 3));
}

export function simulationReducer(state: SimulationState, action: SimulationAction): SimulationState {
  if (action.type === "start") {
    if (!isUnlocked(state, action.missionId)) return state;
    return { ...state, activeMission: action.missionId };
  }
  if (action.type === "reset") {
    const next = { ...state.progress, [action.missionId]: emptyProgress() };
    return { ...state, activeMission: action.missionId, progress: next };
  }
  const previous = state.progress[action.missionId];
  const progress = { ...previous };
  switch (action.type) {
    case "collect":
      if (!missionById(action.missionId).evidence.some((item) => item.id === action.evidenceId)) return state;
      if (!progress.evidence.includes(action.evidenceId)) progress.evidence = [...progress.evidence, action.evidenceId];
      break;
    case "acknowledge": progress.acknowledged = true; break;
    case "hint": progress.hintsUsed = Math.min(3, progress.hintsUsed + 1); break;
    case "conclude": progress.conclusion = action.conclusionId; break;
    case "response":
      if (!missionById(action.missionId).availableActions.some((item) => item.id === action.actionId)) return state;
      progress.actions = action.enabled
        ? [...new Set([...progress.actions, action.actionId])]
        : progress.actions.filter((id) => id !== action.actionId);
      break;
    case "firewall": progress.firewall = { ...action.rule }; break;
    case "notes": progress.reportNotes = action.value.slice(0, 480); break;
    case "submit": {
      if (!reportReadiness(state, action.missionId).ready) return state;
      progress.completed = true;
      progress.score = missionScore(state, action.missionId);
      break;
    }
  }
  return { ...state, activeMission: action.missionId, progress: { ...state.progress, [action.missionId]: progress } };
}

export function nextMission(state: SimulationState, id: MissionId): MissionId | null {
  const index = definitions.findIndex((mission) => mission.id === id);
  const next = definitions[index + 1];
  return next && state.progress[id].completed ? next.id : null;
}
