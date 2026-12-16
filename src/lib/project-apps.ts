export type ProjectScreenshot = {
  src: string;
  alt?: string;
};

export type ProjectApp = {
  slug: string;
  name: string;
  description: string;
  image: string;
  link: string;
  previews: ProjectScreenshot[];
  linkDomain?: string;
  logoScale?: number;
  backgroundColor?: string;
  portrait?: boolean;
  hidden?: boolean;
};

function previews(
  slug: string,
  { extension = "webp", alt }: { extension?: string; alt?: [string, string, string] } = {},
): ProjectScreenshot[] {
  return [1, 2, 3].map((index) => ({
    src: `/projects/previews/${slug}-${index}.${extension}`,
    alt: alt?.[index - 1],
  }));
}

export const PSFR = {
  name: "PSFR",
  description: "PS5 Remote Play on Mac with frame generation from 30 to 60 FPS",
  image: "/projects/psfr.png",
  link: "https://psfr.jeremybosma.nl/",
};

export const INDIVIDU_URL = "https://individu.ai/";

export const FULLDEV_PREVIEWS = previews("fulldev", {
  extension: "jpg",
  alt: [
    "Fulldev’s app catalog, featuring Sites and Comments",
    "Fulldev Sites public website editor preview",
    "Fulldev Scan public demo showing the progress of an example scan",
  ],
});

export const AGENCY_APPS: ProjectApp[] = [
  {
    slug: "individu",
    name: "Individu",
    description: "Let AI work in the apps you use everyday",
    image: "/projects/individu.png",
    link: INDIVIDU_URL,
    linkDomain: "individu.ai",
    previews: previews("individu", {
      alt: [
        "Individu’s assistant workspace with a daily briefing, chat and tasks",
        "An example voice message in Individu’s morning briefing",
        "Individu’s mobile homepage and daily workspace preview",
      ],
    }),
  },
  {
    slug: "integrate",
    hidden: true,
    name: "Integrate",
    description: "Devtool to connect AI agents to services without shipping new backends",
    image: "/projects/integrate-app.png",
    backgroundColor: "#faf9f6",
    link: "/site/integrate",
    previews: previews("integrate", { extension: "jpg" }),
  },
  {
    slug: "hedge-club",
    hidden: true,
    name: "Hedge Club",
    description: "An iPhone research desk for observing prediction markets and reviewing paper-trading decisions",
    image: "/projects/hedge-club.png",
    link: "/site/hedge-club",
    previews: previews("hedge-club"),
    portrait: true,
  },
  {
    slug: "forge",
    hidden: true,
    name: "Forge",
    description: "The AI-native operating system for software companies: docs, code, deploys, marketing, and revenue in one workspace",
    image: "/projects/forge-mark.svg",
    backgroundColor: "#925b2a",
    link: "/site/forge",
    previews: previews("forge"),
  },
  {
    slug: "restyle",
    hidden: true,
    name: "Restyle",
    description: "Turn a website URL into a visual redesign preview and a drop-in Next.js and Tailwind patch",
    image: "/projects/restyle.png",
    link: "/site/restyle",
    previews: previews("restyle"),
  },
  {
    slug: "viavia",
    name: "VIA VIA",
    description: "A referral marketplace that pays real cash for trusted introductions to talent, services, and customers",
    image: "/projects/viavia-mark.svg",
    link: "/site/viavia",
    previews: previews("viavia", {
      alt: [
        "VIA VIA’s growth dashboard with options for hiring and introductions",
        "VIA VIA analytics comparing revenue and referral bounties over six months",
        "Opportunities and rewards in the VIA VIA mobile app",
      ],
    }),
  },
  {
    slug: "recastery",
    name: "Recastery",
    description: "AI-assisted financial due diligence with source-linked analysis, quality of earnings, and CPA review",
    image: "/projects/recastery-mark.svg",
    backgroundColor: "#36543b",
    link: "/site/recastery",
    previews: previews("recastery", {
      alt: [
        "Recastery tracing a sample report figure to its source row",
        "Recastery product overview showing seller requests, findings and source evidence",
        "Recastery sample engagement showing QoE, working capital and net debt figures",
      ],
    }),
  },
  {
    slug: "sfina",
    name: "Sfina",
    description: "Vessel operations for crews and fleet operators: maintenance, safety, schedules, and container planning",
    image: "/projects/sfina-mark.svg",
    backgroundColor: "#19293c",
    link: "/site/sfina",
    previews: previews("sfina", {
      alt: [
        "Sfina’s homepage with a sample defect report over an inland vessel underway",
        "A sample engine service record with the next oil change due",
        "A sample voyage from Rotterdam to Dordrecht on Sfina’s route map",
      ],
    }),
  },
  {
    slug: "forma",
    name: "Forma",
    description: "A new perspective on property: floor plans, interior concepts, and beautifully branded digital listings",
    image: "/projects/forma.png",
    link: "/site/forma",
    previews: previews("forma", {
      alt: [
        "Forma’s property showcase with a courtyard framed by red trees",
        "The Stone House listing with a sunlit living room and red armchair",
        "A 3D floor plan of the furnished living area and kitchen",
      ],
    }),
  },
  {
    slug: "gluiss",
    hidden: true,
    name: "Gluiss",
    description: "A composable React interface system with adaptive layouts, accessible controls, liquid glass, and motion",
    image: "/projects/gluiss-mark.svg",
    link: "/site/gluiss",
    previews: previews("gluiss"),
  },
  {
    slug: "revyocollect",
    name: "Revyo Collect",
    description: "Connect QuickBooks, automate follow-ups, and manage customer email, payment promises, and disputes in one collections workspace",
    image: "/projects/revyocollect.svg",
    backgroundColor: "#b73c1a",
    link: "/site/revyocollect",
    previews: previews("revyocollect", {
      alt: [
        "Revyo Collect’s overdue invoice overview",
        "Revyo Collect’s sample Aging report showing overdue balances in USD and CAD and a breakdown by customer account",
        "A schedule of three invoice reminders and a sample email preview",
      ],
    }),
  },
  {
    slug: "yieldbuddy",
    name: "Yieldbuddy",
    description: "A desktop workspace for portfolio planning, investment research, and Treasury ladders",
    image: "/projects/yieldbuddy-mark.svg",
    backgroundColor: "#3ee08f",
    link: "/site/yieldbuddy",
    previews: previews("yieldbuddy", {
      alt: [
        "Yieldbuddy’s dividend income homepage with the Dividend core plan",
        "Monte Carlo forecasts comparing two investment plans",
        "The Treasury ladder workspace showing annual coupon income and maturity dates",
      ],
    }),
  },
  {
    slug: "outfitsbio",
    name: "outfits.bio",
    description: "Share your outfits, discover clothing, get AI styling advice, and shop the looks you love",
    image: "/projects/outfitsbio.svg",
    backgroundColor: "#E75900",
    link: "/site/outfitsbio",
    previews: previews("outfitsbio", {
      alt: [
        "Outfits.bio’s mobile outfit feed alongside a breakdown of the look",
        "Clothing and price tags for an outfit in Outfits.bio",
        "Product details for a Louis Vuitton varsity jacket",
      ],
    }),
  },
];

export const FULLDEV_APPS: ProjectApp[] = [
  {
    slug: "plantsome",
    hidden: true,
    name: "Plantsome",
    description: "An online plant shop with plant discovery, care advice, and delivery to your door",
    image: "/projects/plantsome.png",
    logoScale: 0.78,
    link: "/site/plantsome",
    previews: previews("plantsome"),
  },
  {
    slug: "fulldev-ui",
    name: "Fulldev UI",
    description: "A collection of Astro components and blocks for building websites",
    image: "/projects/fulldev-ui-mark.svg",
    link: "https://ui.full.dev/",
    previews: previews("fulldev-ui", {
      alt: ["Fulldev UI landing page for Astro, React, and Liquid", "Fulldev UI accordion component demo and documentation", "Fulldev UI block library"],
    }),
  },
];
