/**
 * Web copies of official SHASTRA assets (see scripts/prepare-assets.mjs).
 * Dimensions are the intrinsic sizes of the generated files.
 */
export type Media = {
  src: string;
  width: number;
  height: number;
  alt: string;
};

export const logos = {
  horizontalInk: "/assets/logos/shastra-horizontal-ink.svg",
  horizontalWhite: "/assets/logos/shastra-horizontal-white.svg",
  markCornflower: "/assets/logos/shastra-mark-cornflower.svg",
  /** width ÷ height of the horizontal logo viewBox */
  horizontalAspect: 4116.39 / 820.28,
} as const;

export const media = {
  trackerHero: {
    src: "/assets/tracker/tracker-hero.webp",
    width: 1162,
    height: 1963,
    alt: "The SHASTRA tracker: a dark threaded body topped by a round bark-tone cap.",
  },
  trackerSide: {
    src: "/assets/tracker/tracker-side.webp",
    width: 912,
    height: 1600,
    alt: "Side elevation of the SHASTRA tracker showing the threaded body under the cap.",
  },
  trackerCapTop: {
    src: "/assets/tracker/tracker-cap-top.webp",
    width: 1200,
    height: 1200,
    alt: "Top view of the bark-tone cap, the only part of the tracker visible on the tree.",
  },
  /** The exploded render stood upright (cap on top) for narrow screens. */
  trackerExplodedUpright: {
    src: "/assets/tracker/tracker-exploded-upright.webp",
    width: 640,
    height: 1639,
    alt: "Exploded view of the SHASTRA tracker standing upright: the bark-tone cap at the top, then the antenna, cap mount, circuit board, battery and threaded body.",
  },
  trackerExploded: {
    src: "/assets/tracker/tracker-exploded.webp",
    width: 2400,
    height: 862,
    alt: "Exploded view of the SHASTRA tracker with its internal components laid out in a line.",
  },
  /** Narrow-screen stills of the Solution's 3D scene (scripts/solution-stills.mjs). */
  treeWhole: {
    src: "/assets/images/tree-broad.webp",
    width: 1200,
    height: 1360,
    alt: "A standing sandalwood tree, whole from its roots to its broad crown.",
  },
  solutionEntering: {
    src: "/assets/images/solution-entering.webp",
    width: 800,
    height: 1000,
    alt: "Close-up of the trunk: the SHASTRA tracker's threaded body entering the bark.",
  },
  solutionInstalled: {
    src: "/assets/images/solution-installed.webp",
    width: 800,
    height: 1000,
    alt: "Close-up of the trunk with the tracker installed: only its small bark-tone cap shows at the surface.",
  },
  trackerInTrunk: {
    src: "/assets/tracker/tracker-in-trunk.webp",
    width: 800,
    height: 800,
    alt: "Close-up of the SHASTRA tracker being screwed into a tree trunk: its threaded body enters the bark beneath the bark-tone cap.",
  },
  /** The tower render without the separate box and cable beside its
   *  plinth (not part of the gateway): see scripts/farms-scene-assets.mjs. */
  gatewayTower: {
    src: "/assets/gateway/gateway-tower-clean.webp",
    width: 411,
    height: 2400,
    alt: "Full-height view of the SHASTRA main gateway tower with its solar panel and antennas at the top.",
  },
  gatewayBox: {
    src: "/assets/gateway/gateway-box.webp",
    width: 1800,
    height: 1079,
    alt: "Close-up of the white SHASTRA gateway enclosure mounted on the tower crossarm.",
  },
  gatewayHead: {
    src: "/assets/gateway/gateway-head.webp",
    width: 926,
    height: 1600,
    alt: "Head of the SHASTRA main gateway: a solar panel and antennas above the white gateway enclosure.",
  },
  // The gateway drawing's detail view: a crop of the official head render
  // (G5), transparent, shown in a white disc.
  gatewayHeadDetail: {
    src: "/assets/gateway/gateway-head-detail.webp",
    width: 1200,
    height: 1500,
    alt: "Detail of the top of the SHASTRA gateway: a solar panel and antennas above the white gateway enclosure.",
  },
  gatewayHeadAngle: {
    src: "/assets/gateway/gateway-head-angle.webp",
    width: 1376,
    height: 2246,
    alt: "The SHASTRA main gateway head seen from below: solar panel, antennas and the white SHASTRA enclosure on the mast.",
  },
  appHome: {
    src: "/assets/images/app-home.webp",
    width: 712,
    height: 1512,
    alt: "SHASTRA app home screen design showing farm status, tree counts and a farm map, with sample data.",
  },
  appFarmMap: {
    src: "/assets/images/app-farm-map.webp",
    width: 712,
    height: 1512,
    alt: "SHASTRA app farm map design showing trees and the gateway on a satellite map, with sample data.",
  },
} satisfies Record<string, Media>;

/** Where the tracker enters the trunk in `media.treeWhole` (fractions of it; printed by scripts/solution-stills.mjs). */
export const TREE_CAP = { x: 0.499, y: 0.698 } as const;

/**
 * The gateway's farms, decorative: groves of the site's own tree, and the
 * ground its tower stands on (scripts/tree/render_groves.py).
 */
export const groves = [
  { src: "/assets/images/grove-1.webp", width: 960, height: 565 },
  { src: "/assets/images/grove-2.webp", width: 960, height: 568 },
  { src: "/assets/images/grove-3.webp", width: 960, height: 558 },
  { src: "/assets/images/grove-4.webp", width: 960, height: 559 },
] as const;
export const towerGround = { src: "/assets/images/tower-ground.webp", width: 560, height: 105 } as const;
