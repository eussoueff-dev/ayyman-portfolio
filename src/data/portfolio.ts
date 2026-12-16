/**
 * Everything the home page says lives here. Values set to `null` are details that have not been
 * supplied yet; the page shows them as an explicit "to be added" placeholder instead of guessing.
 */

export interface NavigationItem {
  label: string;
  href: `/${string}`;
  /** Id of the home-page section the link points at, used for the active indicator. */
  section?: string;
}

interface ProfileFact {
  label: string;
  value: string;
}

interface ProjectLink {
  label: string;
  href: `https://${string}`;
}

export interface Project {
  slug: string;
  index: string;
  title: string;
  kind: string;
  year: string | null;
  summary: string;
  detail: string;
  /** My role. `null` until it is confirmed. */
  role: string | null;
  contributionsLabel: string;
  /** What I did, or the features delivered. `null` until confirmed. */
  contributions: readonly string[] | null;
  stack: readonly string[];
  /** File name in `src/assets/work/`, or `null` while no screenshot exists. */
  image: string | null;
  imageAlt: string;
  caseStudy: `/work/${string}/` | null;
  live: ProjectLink | null;
  /** Public repository. `null` means not public yet or not supplied; see `repositoryNote`. */
  repository: ProjectLink | null;
  repositoryNote: string;
  recognition: readonly string[];
  tone: "forest" | "olive" | "moss";
}

export interface Experiment {
  title: string;
  summary: string;
  stack: readonly string[];
  image: string | null;
  caseStudy: `/work/${string}/` | null;
  live: ProjectLink | null;
  repository: ProjectLink | null;
}

export interface ExperienceEntry {
  period: string | null;
  role: string;
  organization: string;
  type: string;
  location: string | null;
  description: string;
  focus: readonly string[];
}

interface TimelineEntry {
  period: string;
  title: string;
  organization: string;
  description: string;
}

export interface SkillGroup {
  title: string;
  note: string;
  items: readonly { name: string; evidence: readonly string[] }[];
}

export const NAVIGATION = [
  { label: "Home", href: "/#home", section: "home" },
  { label: "About", href: "/#about", section: "about" },
  { label: "Work", href: "/#work", section: "work" },
  { label: "Experience", href: "/#experience", section: "experience" },
  { label: "Contact", href: "/#contact", section: "contact" },
] as const satisfies readonly NavigationItem[];

export const PORTFOLIO = {
  profile: {
    name: "Ayyman Eussoueff",
    initials: "AE",
    title: "Software Developer",
    status: "Developer in progress",
    location: "Kuala Lumpur, Malaysia",
    institution: "Politeknik Ungku Omar",
    programme: "Diploma in Information Technology",
    availability: "Open to work and internships",
    positioning:
      "I build digital experiences, explore emerging technologies and turn ideas into working products.",
    about: {
      lead: "I am Ayyman Eussoueff, an Information Technology student specialising in Software Development.",
      paragraphs: [
        "I enjoy building digital products, exploring new technologies and solving practical problems through software.",
        "I am particularly interested in full-stack development, artificial intelligence, application development and emerging technologies.",
      ],
    },
    interests: [
      "Full-stack development",
      "Frontend & UI/UX",
      "Backend & architecture",
      "AI integration",
      "Machine learning & computer vision",
      "Web & mobile apps",
      "Creative coding",
    ],
  },
  links: {
    email: "mailto:eussoueff@gmail.com",
    github: "https://github.com/eussoueff-dev",
    linkedin: "https://www.linkedin.com/in/ayyman-eussoueff-ab446b2b8/",
    site: "https://ayyman.my",
  },
  facts: [
    { label: "Based in", value: "Kuala Lumpur" },
    { label: "Studying", value: "Diploma in IT, PUO" },
    { label: "Focus", value: "Software development" },
    { label: "Open to", value: "Work & internships" },
  ],
  projects: [
    {
      slug: "autoconstruct",
      index: "01",
      title: "AutoConstruct",
      kind: "Final-year team project",
      year: "2026",
      summary:
        "A web-based construction management platform with AI-powered features, including PDF document reading, customer service assistance and dashboard summarisation.",
      detail:
        "Built for AB BIZ ONE, a construction and renovation SME. Role-based staff and client portals connect quotations, projects, schedules, documents, payments and management reporting.",
      role: "Integration, security & reporting",
      contributionsLabel: "What I did",
      contributions: [
        "Moved cross-record operations into transactional, idempotent Cloud Functions.",
        "Strengthened role checks and Firestore and Storage security rules.",
        "Built the controlled publication flow for official PDF documents.",
        "Connected project dates to delay states and management reports.",
      ],
      stack: ["JavaScript", "Firebase", "Cloud Functions", "Firestore", "Security Rules"],
      image: "autoconstruct-staff-login.png",
      imageAlt:
        "AutoConstruct staff sign-in screen with role badges for Admin, Supervisor and Top Management",
      caseStudy: "/work/autoconstruct/",
      live: { label: "abbizone.my", href: "https://abbizone.my/" },
      repository: null,
      repositoryNote: "Private team repository",
      recognition: [
        "APEX 2026 — Champion, Social Sciences",
        "ICE II JTMK 2026 — 1st Place, Software & App Development",
        "SIC-16 2026 — Gold Medal, Novice Innovation",
      ],
      tone: "forest",
    },
    {
      slug: "abbizone",
      index: "02",
      title: "ABBIZONE",
      kind: "Public website",
      year: null,
      summary:
        "A web project that demonstrates my software development and product-building experience.",
      detail:
        "The public construction and renovation website for AB BIZ ONE: services, project portfolio, an English and Bahasa Melayu interface, a quotation request flow, and the way in to AutoConstruct's staff and client portals.",
      role: null,
      contributionsLabel: "What I did",
      contributions: null,
      stack: ["HTML", "CSS", "JavaScript", "Firebase Hosting"],
      image: "abbizone-home.png",
      imageAlt: "AB BIZ ONE home page: 'We build with clarity.' over a dark interior photograph",
      caseStudy: null,
      live: { label: "abbizone.my", href: "https://abbizone.my/" },
      repository: null,
      repositoryNote: "Private team repository",
      recognition: [],
      tone: "olive",
    },
    {
      slug: "java-user-registration",
      index: "03",
      title: "Java User Registration System",
      kind: "Desktop application",
      year: null,
      summary:
        "A Java Swing desktop application developed using NetBeans, featuring user registration, input validation and registration summaries.",
      detail:
        "A desktop form application: a user fills in their details, the program checks the input, and a summary of the registration is shown back.",
      role: null,
      contributionsLabel: "Features",
      contributions: ["User registration form", "Input validation", "Registration summary"],
      stack: ["Java", "Java Swing", "NetBeans"],
      image: null,
      imageAlt: "",
      caseStudy: null,
      live: null,
      repository: null,
      repositoryNote: "Repository link to be added",
      recognition: [],
      tone: "moss",
    },
  ],
  experiments: [
    {
      title: "Miss-Compete",
      summary:
        "A local-first Android prototype that helps college students find competitions before the announcement disappears.",
      stack: ["Kotlin", "Jetpack Compose", "Room"],
      image: null,
      caseStudy: "/work/miss-compete/",
      live: null,
      repository: null,
    },
    {
      title: "Annotation Reviewer",
      summary:
        "A browser tool that checks video-annotation text against a team's rules. It never sees the video, and your data stays in your browser.",
      stack: ["TypeScript", "Vitest", "GitHub Actions"],
      image: "annotation-reviewer.png",
      caseStudy: null,
      live: {
        label: "Open the tool",
        href: "https://eussoueff-dev.github.io/annotation-reviewer/",
      },
      repository: {
        label: "GitHub",
        href: "https://github.com/eussoueff-dev/annotation-reviewer",
      },
    },
    {
      title: "Deriv Shield",
      summary:
        "A support-message verifier that flags impersonation scams and phishing messages. Built for DevFest KL 2026.",
      stack: ["HTML", "CSS", "JavaScript"],
      image: "deriv-shield.png",
      caseStudy: null,
      live: { label: "Try it", href: "https://deriv-shield.vercel.app/" },
      repository: { label: "GitHub", href: "https://github.com/eussoueff-dev/deriv-shield" },
    },
    {
      title: "ChronoRisk",
      summary: "An educational micromort and microlife calculator for everyday risk.",
      stack: ["HTML", "Tailwind CSS", "JavaScript"],
      image: null,
      caseStudy: null,
      live: null,
      repository: { label: "GitHub", href: "https://github.com/eussoueff-dev/ChronoRisk" },
    },
    {
      title: "This portfolio",
      summary:
        "Astro, a hand-written WebGL light shader, and GSAP motion that steps aside for reduced-motion settings.",
      stack: ["Astro", "TypeScript", "GSAP", "WebGL"],
      image: null,
      caseStudy: null,
      live: null,
      repository: {
        label: "GitHub",
        href: "https://github.com/eussoueff-dev/ayyman-portfolio",
      },
    },
  ],
  experience: [
    {
      period: null,
      role: "Annotation Corrector — Video Annotation",
      organization: "WeRide Malaysia Sdn Bhd",
      type: "Internship",
      location: null,
      description:
        "Reviewing and refining AI-generated video annotations using the Pulse platform, focusing on data accuracy, chronological action descriptions and annotation guideline compliance.",
      focus: ["Data accuracy", "Action chronology", "Guideline compliance"],
    },
    {
      period: "5 months",
      role: "Part-time Server",
      organization: "Nando's TRX",
      type: "Part-time",
      location: "Kuala Lumpur",
      description:
        "Customer service in a fast-paced restaurant: keeping orders accurate and working closely with front-of-house colleagues while balancing my studies.",
      focus: ["Customer service", "Teamwork", "Accuracy under pressure"],
    },
  ],
  education: [
    {
      period: "2024 — Present",
      title: "Diploma in Information Technology",
      organization: "Politeknik Ungku Omar",
      description:
        "CGPA 3.61. Coursework in cloud computing, mobile and web development, server administration and systems analysis.",
    },
  ],
  achievements: [
    {
      period: "2026",
      title: "Champion — Social Sciences Category",
      organization: "APEX 2026 · Applied Project Excellence Exhibition",
      description: "AutoConstruct.",
    },
    {
      period: "2026",
      title: "1st Place — Software & Application Development",
      organization: "ICE II JTMK 2026",
      description: "AutoConstruct.",
    },
    {
      period: "2026",
      title: "Gold Medal — Category B: Novice Innovation",
      organization: "SIC-16 2026 · UiTM Perlis",
      description: "AutoConstruct.",
    },
  ],
  community: [
    {
      period: "2026",
      title: "Co-organiser",
      organization: "Kiro AI Hackathon @ PUO",
      description: "Participant coordination, briefings and hands-on building sessions.",
    },
    {
      period: "2026",
      title: "Co-organiser",
      organization: "krackeddevs Build Day: Build & Ship",
      description: "Supported participants through a day of building and shipping.",
    },
  ],
  skills: [
    {
      title: "Frontend",
      note: "Interfaces people actually use.",
      items: [
        { name: "HTML", evidence: ["AutoConstruct", "ABBIZONE"] },
        { name: "CSS", evidence: ["AutoConstruct", "ABBIZONE"] },
        { name: "JavaScript", evidence: ["AutoConstruct", "Deriv Shield"] },
        { name: "TypeScript", evidence: ["Annotation Reviewer", "This portfolio"] },
        { name: "React", evidence: [] },
        { name: "Astro", evidence: ["This portfolio"] },
      ],
    },
    {
      title: "Backend & data",
      note: "Logic, rules and records behind the screen.",
      items: [
        { name: "Java", evidence: ["Java User Registration System"] },
        { name: "Firebase", evidence: ["AutoConstruct"] },
        { name: "Cloud Functions", evidence: ["AutoConstruct"] },
        { name: "Firestore & security rules", evidence: ["AutoConstruct"] },
        { name: "SQL", evidence: [] },
        { name: "Python", evidence: [] },
      ],
    },
    {
      title: "Mobile",
      note: "Native Android, local-first.",
      items: [
        { name: "Kotlin", evidence: ["Miss-Compete"] },
        { name: "Jetpack Compose", evidence: ["Miss-Compete"] },
        { name: "Room", evidence: ["Miss-Compete"] },
      ],
    },
    {
      title: "Tools",
      note: "How the work gets made, tested and shipped.",
      items: [
        { name: "Git & GitHub", evidence: ["Every project"] },
        { name: "GitHub Actions", evidence: ["Annotation Reviewer"] },
        { name: "NetBeans", evidence: ["Java User Registration System"] },
        { name: "Vitest & Playwright", evidence: ["This portfolio"] },
        { name: "Figma", evidence: [] },
      ],
    },
    {
      title: "AI",
      note: "Integrating it, checking it, and learning how it works.",
      items: [
        { name: "AI integration", evidence: ["AutoConstruct"] },
        { name: "Annotation quality review", evidence: ["WeRide"] },
        { name: "Prompt engineering", evidence: [] },
        { name: "Machine learning & computer vision", evidence: ["Exploring"] },
      ],
    },
  ],
  resumeUrl: "/resume/",
  resumePdfUrl: "/ayyman-eussoueff-resume.pdf",
} as const satisfies {
  profile: Record<string, unknown>;
  links: Record<string, `https://${string}` | `mailto:${string}`>;
  facts: readonly ProfileFact[];
  projects: readonly Project[];
  experiments: readonly Experiment[];
  experience: readonly ExperienceEntry[];
  education: readonly TimelineEntry[];
  achievements: readonly TimelineEntry[];
  community: readonly TimelineEntry[];
  skills: readonly SkillGroup[];
  resumeUrl: string;
  resumePdfUrl: string;
};
