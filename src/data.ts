export const concepts = [
  {
    key: "a",
    name: "Northwatch",
    kind: "Facility cutaway",
    labels: ["WS-14", "Mail relay", "SOC-02"],
  },
  {
    key: "b",
    name: "Deep Vault",
    kind: "First-person aisle",
    labels: ["Mail relay", "Web proxy", "Event store"],
  },
  {
    key: "c",
    name: "Trace Lab",
    kind: "Exploded evidence",
    labels: ["Mail cache", "Browser history", "System log"],
  },
];
export type Concept = (typeof concepts)[number];
const message = {
  time: "08:41:06",
  title: "A new payment request",
  text: "Mira Chen received “Revised invoice” from billing@northstar-pay.example. Northstar’s internal domain is northstar.example.",
  source: "Message header",
  value: "Reply-To: settle@inbox.example",
};
const proxy = {
  time: "08:42:18",
  title: "Link blocked",
  text: "The browser on WS-14 requested the invoice link. The web proxy blocked the destination before a page loaded.",
  source: "Web request",
  value: "invoice-sync.example / DENY",
};
const report = {
  time: "08:44:03",
  title: "Employee report",
  text: "Mira reported the email to the security team. The report references the same message ID as the relay record.",
  source: "Report record",
  value: "WS-14  /  MSG-0714",
};
export const evidence = [
  [report, message, proxy],
  [message, proxy, report],
  [message, proxy, report],
];
export const indexOf = (concept: Concept) => concepts.indexOf(concept);
export const incident = "The Suspicious Email";
