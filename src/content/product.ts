/**
 * Product copy for the SHASTRA website.
 *
 * Source of truth: SHASTRA pitch deck (DynVault Pvt Ltd, 2026) via
 * productinfo.md. Keep qualifiers ("about", "target") exactly as stated.
 * Pricing, market sizing, rollout targets, warranty, installation terms and
 * team details are intentionally excluded pending owner approval.
 */

export type IconName =
  | "lock"
  | "pulse"
  | "signal-off"
  | "bell"
  | "pin"
  | "file"
  | "share"
  | "grid"
  | "map"
  | "tower";

export type Feature = { icon: IconName; title: string; text: string };

export type Spec = { label: string; value: string; note?: string };

export const hero = {
  eyebrow: "Tree protection by DynVault",
  // Owner direction (v2): no full stop after the headline.
  title: ["A Heartbeat for", "Every Tree"],
  lead: "A tracker that screws into a high-value tree and alerts your phone when the tree is tilted, tampered with or goes silent.",
  emphasis: "No phone signal needed at the tree.",
  tagline: "Protecting what takes decades to grow.",
  facts: [
    { value: "1 min", label: "Heartbeat over LoRa" },
    { value: "62 mm", label: "Tracker body, hidden in the trunk" },
    { value: "No phone signal", label: "needed at the tree" },
  ],
};

/**
 * Scroll story inside the hero: the real tracker model separates into its
 * assemblies. Labels are the deck's own labels for its exploded render; the
 * small seal ring is not labelled there, so it is not labelled here either.
 */
export const trackerStory = {
  eyebrow: "Inside the tracker",
  title: ["Everything it needs,", "in 62 millimetres."],
  text: "A threaded body carrying its own battery, a custom 8-layer PCB with sensors, a cap mount and a tuned LoRa + GPS antenna, sealed under a bark-tone cap.",
  parts: [
    { part: "body", label: "Threaded body" },
    { part: "battery", label: "Battery" },
    { part: "electronics", label: "8-layer PCB" },
    { part: "mount", label: "Cap mount" },
    { part: "antenna", label: "LoRa + GPS antenna" },
    { part: "cap", label: "Bark-tone cap" },
  ],
} as const;

export const problem = {
  eyebrow: "The problem",
  title: ["Fifteen years to grow.", "One night to lose."],
  lead: "High-value trees are prime targets, and today’s protection can’t keep up.",
  points: [
    {
      title: "Trees are stolen every year",
      text: "Most thefts on private land go unreported.",
    },
    {
      title: "One theft wipes out years of value",
      text: "No income until harvest, and no insurance.",
    },
    {
      title: "Today’s security doesn’t stop it",
      text: "Costly guards and cameras still fail.",
    },
    {
      title: "Thefts are discovered too late",
      text: "Found next morning, after the wood is gone.",
    },
  ],
};

export const solution = {
  eyebrow: "The solution",
  title: ["Meet SHASTRA.", "Hidden in the trunk."],
  lead: "A compact tracker installed into the tree trunk. Only a small bark-tone cap is visible at the surface.",
  features: [
    { icon: "lock", title: "Hard to spot", text: "Only a small bark-tone cap shows." },
    { icon: "pulse", title: "A heartbeat every minute", text: "Alerts if the tracker is tilted or tampered with." },
    { icon: "signal-off", title: "No phone signal needed", text: "Runs on its own network." },
  ] satisfies Feature[],
};

export const howItWorks = {
  eyebrow: "How it works",
  title: ["From trunk to phone,", "every minute."],
  /**
   * The network, in order: the tree, the tracker screwed into its trunk, the
   * gateway, the phone. Short lines only; facts from the deck.
   */
  steps: [
    {
      place: "On the farm",
      name: "Your trees",
      text: "Real-time monitoring across farms, plantations and different tree species.",
    },
    {
      place: "Installed in the trunk",
      name: "SHASTRA Tracker",
      text: "Sends a heartbeat every minute over LoRa radio.",
    },
    {
      place: "Connectivity",
      name: "Main Gateway",
      text: "Relays every heartbeat to the cloud over NB\u2011IoT, with satellite backup.",
    },
    {
      place: "On your phone",
      name: "Mobile App",
      text: "Receive alerts when a tree is tilted, tampered with or goes silent.",
    },
  ],
  note: "No phone signal needed at the tree. SHASTRA runs on its own network.",
};

type TrackerViewId = "side" | "inside" | "cap" | "exploded";

export const tracker = {
  eyebrow: "The tracker",
  title: ["Small enough to hide.", "Smart enough to speak up."],
  lead: "A threaded body that installs into the trunk, carrying its own battery, a custom 8-layer PCB, sensors and a tuned LoRa + GPS antenna beneath a bark-tone cap.",
  components: [
    "Threaded body",
    "Battery",
    "Custom 8-layer PCB",
    "Tuned LoRa + GPS antenna",
    "Cap mount",
    "Bark-tone cap",
  ],
  /**
   * Scroll-driven views of the official renders, in presentation order.
   * Captions restate deck facts only (specs table and component labels).
   */
  views: [
    {
      id: "side",
      label: "Side View",
      caption: "A threaded body 62 mm long and Ø 18 mm, under a Ø 35 mm bark-tone cap.",
    },
    {
      id: "inside",
      label: "Inside",
      caption: "The battery, custom 8-layer PCB and sensors are carried inside the threaded body.",
    },
    {
      id: "cap",
      label: "Cap & Antenna",
      caption: "A tuned LoRa + GPS antenna sits beneath the bark-tone cap, at the surface.",
    },
    {
      id: "exploded",
      label: "Exploded View",
      caption:
        "A complete tracker in 62 mm: threaded body, battery, 8-layer PCB, cap mount, LoRa + GPS antenna and bark-tone cap.",
    },
  ] satisfies { id: TrackerViewId; label: string; caption: string }[],
  /** Battery life is a target in the pitch deck; keep the qualifier. */
  batteryHighlight: { value: "3+ years", label: "Battery life (target)" },
  specs: [
    { label: "Body", value: "62 mm long, Ø 18 mm" },
    { label: "Cap", value: "Ø 35 mm, 13 mm high" },
    { label: "Radio", value: "LoRa" },
    { label: "Location", value: "GPS" },
    { label: "Sensor", value: "6-axis IMU" },
    { label: "Heartbeat", value: "Every 1 minute" },
    { label: "Battery life", value: "3+ years", note: "Target" },
    { label: "Electronics", value: "Custom 8-layer PCB" },
  ] satisfies Spec[],
};

export const gateway = {
  eyebrow: "The gateway",
  title: ["One tower,", "many farms protected."],
  lead: "The main gateway sits about 35 ft up. It receives tracker heartbeats over LoRa and relays them to the cloud, and it can serve nearby farms through a shared gateway.",
  /** The elevation: the gateway's height on its tower (deck: about 35 ft up). */
  height: { value: "~35 ft", label: "Gateway height", scaleNote: "Person shown for scale." },
  /** Parts named on the official head render; facts from the deck only. */
  parts: [
    {
      name: "Solar panel",
      text: "Solar and battery, with about one week of backup without sun.",
    },
    {
      name: "Antennas",
      text: "LoRa from the trackers. NB-IoT to the cloud, with satellite backup.",
    },
    {
      name: "Gateway enclosure",
      text: "GPS, a 6-axis IMU and PIR sensors. It sends its own heartbeat every minute.",
    },
  ],
  /** One tower, many farms (deck: can serve nearby farms through a shared gateway). */
  reach: {
    title: "Shared by nearby farms",
    text: "Trackers on neighbouring farms send their heartbeats to the same tower, so the farms share one gateway’s cost.",
    caption: "Illustration. Farm layout and number are examples, not a coverage figure.",
  },
  specs: [
    { label: "Height", value: "About 35 ft up" },
    { label: "Radio", value: "LoRa" },
    { label: "To cloud", value: "NB-IoT + satellite backup" },
    { label: "Power", value: "Solar + battery" },
    { label: "Backup", value: "About 1 week without sun" },
    { label: "Sensors", value: "6-axis IMU, PIR" },
    { label: "Location", value: "GPS" },
    { label: "Heartbeat", value: "Every 1 minute" },
    { label: "Sharing", value: "Serves nearby farms" },
  ] satisfies Spec[],
};

export const app = {
  eyebrow: "The mobile app",
  title: ["Every tree,", "in your pocket."],
  features: [
    { icon: "grid", title: "All trees, one screen", text: "See every tree’s status at a glance." },
    { icon: "bell", title: "Instant alerts", text: "Know the moment a tree is tampered with." },
    { icon: "map", title: "Live farm map", text: "Every tree and the gateway on one map." },
    { icon: "tower", title: "Shared gateway", text: "Check the gateway and the farms on it." },
  ] satisfies Feature[],
  caption: "App design previews. Names, locations and figures shown are sample data.",
};

export const value = {
  eyebrow: "Customer value",
  title: ["What SHASTRA", "gives you."],
  features: [
    { icon: "bell", title: "Know in time", text: "Your phone is alerted the moment something is wrong." },
    { icon: "pin", title: "Find it faster", text: "The last GPS location shows where to search." },
    { icon: "file", title: "Proof on record", text: "A history for complaints, claims and permits." },
    { icon: "share", title: "Costs shared", text: "Neighbouring farms share one gateway’s cost." },
  ] satisfies Feature[],
};

export const audience = {
  eyebrow: "Who it’s for",
  title: ["Built for", "high-value trees."],
  segments: [
    { name: "Sandalwood growers", primary: true },
    { name: "Agarwood growers", primary: false },
    { name: "Teak & red sanders plantations", primary: false },
    { name: "Institutions & campuses", primary: false },
    { name: "State forest departments", primary: false },
  ],
};

export const contact = {
  eyebrow: "Get in touch",
  title: "Protecting what takes decades to grow.",
  lead: "Talk to the DynVault team about protecting your trees with SHASTRA.",
};

/** Footer: the three parts of the system, as a map of the page. */
export const system = [
  { name: "Tracker", place: "In the trunk", href: "#tracker" },
  { name: "Main gateway", place: "About 35 ft up", href: "#gateway" },
  { name: "Mobile app", place: "On your phone", href: "#app" },
] as const;

/** Keeps the deck's qualifier visible wherever the battery figure appears. */
export const qualifierNote = "Battery life of 3+ years is a target.";
