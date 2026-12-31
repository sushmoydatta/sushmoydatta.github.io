// Single source of truth for the site. Mirrors the "Master Profile" doc.
// Edit text here; components read from this file only.

export const profile = {
  name: "Sushmoy Datta",
  title: "Telecom & network engineer",
  tagline:
    "I build tools that turn network data into decisions: root causes engineers trust, spectrum views planners use, and costs management can trace.",
  location: "Dhaka, Bangladesh",
  email: "sushmoi007@gmail.com",
  linkedin: "https://www.linkedin.com/in/sushmoydatta",
  github: "https://github.com/sushmoydatta",
};

/* The story. Each chapter has one job title or place, one or two sentences, and a scene in src/story/. */
export type Chapter = { id: string; name: string; where?: string; title: string; text?: string[]; note?: string };

export const story: Chapter[] = [
  {
    id: "top",
    name: "Start",
    title: "Sushmoy Datta",
    text: ["I started with one antenna.", "Now I work on a whole network."],
  },
  {
    id: "antenna",
    name: "One antenna",
    where: "Chattogram, 2021 to 2022",
    title: "One antenna, one heartbeat",
    text: [
      "My B.Sc. thesis was a patch antenna for a wearable heart rate monitor, made for simple daily checks in elderly care.",
      "It had to be small, use a cheap board, and work on the body.",
    ],
  },
  {
    id: "elements",
    name: "A thousand elements",
    where: "Dhanbad, 2024 to 2025",
    title: "Then a wall of a thousand",
    text: [
      "When a building blocks the signal, a reflecting surface can send it around. For my M.Tech. thesis, an algorithm learned which 30 of its 1,000 elements to switch on while the channel kept changing.",
    ],
    note: "An imagined scene. The thesis was a simulation. A real 1,100-element surface at 5.8 GHz is about 80 by 31 cm.",
  },
  {
    id: "between",
    name: "Chapters 3 to 6",
    title: "Chapters 3 to 6 go here",
    text: ["The night shift, 17.7 million records, the country's airwaves, and keeping it running: outages, field workflow and cost."],
    note: "This stop is only in the preview.",
  },
  {
    id: "next",
    name: "What I want to master next",
    where: "My independent research, ongoing",
    title: "What I want to master next",
    text: [
      "Power, core, transport and radio are run as separate layers. But a fault in one shows up as alarms in the others.",
      "I want to understand how they are linked, so that one better decision can improve both cost and service.",
    ],
  },
  {
    id: "healing",
    name: "Self-healing",
    title: "A network that repairs itself",
    text: ["When a site fails, its neighbours can adjust to cover the gap. I study how a network can choose that repair on its own, and keep improving it."],
    note: "An illustration. Tap any tower to switch it off.",
  },
  {
    id: "question",
    name: "The open question",
    title: "How accurate and how fresh must a network's knowledge be before it can repair itself?",
    text: [
      "To practise, I am building a simulation of nine 5G sites in Vienna from public street measurements. The failures and repairs are simulated.",
      "So far, a simple rule has kept a more accurate map than my learning method, yet recovery did not clearly change. That result is why I ask.",
    ],
    note: "Filled: coverage now. Dashed: the coverage an old map remembers.",
  },
];

export type Project = {
  id: string;
  kind: "Work" | "Personal" | "Research";
  title: string;
  summary: string;
  stack: string[];
  figures?: { v: string; l: string }[];
  link?: string;
  demo?: string; // live demo on dummy data; takes the card click over `link`
  shot?: "rca" | "spectrum" | "powercut"; // screenshot of the live demo, in src/assets/work
  shotAlt?: string;
  note?: string;
};

export const projects: Project[] = [
  {
    id: "rca",
    kind: "Work",
    title: "Root Cause Analyser",
    summary:
      "Processes millions of network records and alarms, links them into mother–child alarm chains, groups them into incidents and surfaces recurring root causes. Senior Grameenphone engineers reviewed the chains and validated its root causes. Results are shown in a Flask dashboard.",
    stack: ["Python", "Pandas", "SQL", "Flask", "alarm correlation"],
    demo: "https://sushmoydatta.github.io/portfolio-demos/alarm-rca/",
    figures: [
      { v: "17.7M+", l: "records" },
      { v: "6.3M+", l: "alarms" },
      { v: "119K+", l: "incidents" },
      { v: "16K+", l: "root causes" },
    ],
    shot: "rca",
    shotAlt: "The demo tracing one lost power supply through a failed generator to the cells that went down",
    note: "Grameenphone, 2026",
  },
  {
    id: "spectrum",
    kind: "Work",
    title: "Spectrum Intelligence Dashboard",
    summary:
      "A market-wide view of spectrum across all four Bangladesh mobile operators, reconciled against BTRC gazette data, with scenario modelling and an executive Present Mode for planning and refarming decisions.",
    stack: ["Python", "dashboards", "scenario modelling"],
    shot: "spectrum",
    shotAlt: "The demo's band plan sheet, showing which operator holds each block of spectrum",
    note: "Grameenphone, 2026",
    demo: "https://sushmoydatta.github.io/portfolio-demos/spectrum-map/",
  },
  {
    id: "cost",
    kind: "Work",
    title: "Cost Governance Platform",
    summary:
      "One reliable view of technology spending for Grameenphone's Technology Division, built from 2 years of PR, PO and BOQ data across 37 vendors and 7 Central Operations teams. Every figure traces back to its source.",
    stack: ["Python", "SQL", "ETL", "CapEx / OpEx"],
    note: "Searchlite, in progress",
  },
  {
    id: "powercut",
    kind: "Personal",
    title: "Summer Power Cut Planner",
    summary:
      "Pick which mobile sites get a portable generator, press Play and see if you can beat the planner in the same power cut. Behind the replay are a dispatch plan, a 14-day test, long-term site fixes and a check of past trips and fuel. A working prototype on invented data.",
    stack: ["Python", "Node.js", "TypeScript", "optimisation", "cost analysis"],
    link: "https://github.com/sushmoydatta/sushmoydatta.github.io/tree/main/projects/power-cut-planner",
    demo: "https://sushmoydatta.github.io/power-cut-planner/",
    shot: "powercut",
    shotAlt: "The demo replaying one power cut twice: the visitor's generator plan beside the planner's",
    note: "Runs on invented data",
  },
  {
    id: "cover",
    kind: "Personal",
    title: "Job Apply Helper",
    summary:
      "Paste a job posting and a resume to get a live ATS score with ranked fixes, an AI recruiter review, a tailored cover letter, bullet rewrites, interview prep and a Kanban tracker. Every output is grounded in the real resume, and it is free to use: a Cloudflare Worker keeps the API key server-side.",
    stack: ["JavaScript", "Cloudflare Workers", "Groq, Llama 3.3 70B", "ATS scoring", "Python CLI"],
    link: "https://github.com/sushmoydatta/Cover-Letter-Generator",
    demo: "https://sushmoydatta.github.io/Cover-Letter-Generator/",
  },
  {
    id: "recommend",
    kind: "Personal",
    title: "Recommend-It",
    summary:
      "Content-based movie recommender. It combines genres, keywords, tagline, cast and director, ranks films by TF-IDF cosine similarity, and fuzzy-matches misspelled titles.",
    stack: ["Python", "scikit-learn", "TF-IDF", "CLI"],
    link: "https://github.com/sushmoydatta/Recommend-It",
  },
  {
    id: "wellbeing",
    kind: "Personal",
    title: "Student Wellbeing Assistant",
    summary:
      "Prototype campus support chatbot. A crisis check routes flagged messages to a safety response; other questions are answered from campus wellbeing documents through embedding search and an LLM.",
    stack: ["FastAPI", "sentence-transformers", "Groq", "JS"],
    link: "https://github.com/sushmoydatta/IIT-ISM-Student-Wellbeing-Assistant",
  },
  {
    id: "irs",
    kind: "Research",
    title: "Online Policies for Control of Intelligent Reflecting Surfaces",
    summary:
      "M.Tech thesis, IIT (ISM) Dhanbad, under Prof. Samrat Mukhopadhyay. Online learning that chooses which reflecting elements to switch on when the channel changes fast. Simulated under Rayleigh fading, comparing FTRL with FTPL.",
    stack: ["Online learning", "FTRL", "IRS", "Python"],
    figures: [
      { v: "1,000", l: "elements simulated" },
      { v: "30", l: "active at a time" },
      { v: "7,000", l: "time steps" },
    ],
    note: "Jul 2024 to May 2025",
  },
  {
    id: "antenna",
    kind: "Research",
    title: "2.4 GHz Patch Antenna for Heart Rate Monitoring",
    summary:
      "B.Sc thesis, IIUC. A miniaturised FR-4 patch antenna designed in CST Microwave Studio as the core of a simple wearable for elderly heart care.",
    stack: ["CST Microwave Studio", "RF design"],
    note: "Aug 2021 to Sep 2022",
  },
];

export type Role = {
  when: string;
  title: string;
  org: string;
  place: string;
  current?: boolean;
  points: string[];
};

export const experience: Role[] = [
  {
    when: "Sep 2026 to now",
    title: "Executive, Network Site Operations & Analytics",
    org: "Searchlite Communications Ltd., Grameenphone Technology Projects",
    place: "Dhaka",
    current: true,
    points: [
      "Analysing site outage data and how long portable generators run to keep sites on air during power cuts.",
      "Studying fault workflow data from every circle in Bangladesh, to find overlapping field tasks and where more people or resources are needed.",
      "Building a cost governance platform over 2 years of PR, PO and BOQ data across 37 vendors and 7 Central Operations teams, and presenting findings to managers.",
    ],
  },
  {
    when: "Jun to Sep 2026",
    title: "Intern, Radio Platform Operation, Technology Division",
    org: "Grameenphone Ltd",
    place: "Dhaka",
    points: [
      "Built the Root Cause Analyser: 17.7M+ records and 6.3M+ alarms grouped into 119K+ incidents and 16K+ recurring root causes, validated by senior GP engineers.",
      "Built a telecom log processing pipeline and a Spectrum Intelligence Dashboard covering all four Bangladesh operators.",
      "Worked across RAN, Transmission and Core in a multivendor network (Ericsson, Huawei, ZTE).",
    ],
  },
  {
    when: "Mar to May 2026",
    title: "Technical Support Executive (NOC)",
    org: "Chittagong Online Limited",
    place: "Chattogram",
    points: [
      "Monitored more than 300 network devices around the clock with Zabbix and MRTG.",
      "Coordinated field and technical teams on 15+ incidents a day across backbone, fiber and wireless networks.",
    ],
  },
  {
    when: "Jan to Dec 2025",
    title: "Teaching Assistant",
    org: "IIT (ISM) Dhanbad",
    place: "Dhanbad, India",
    points: ["Assisted in teaching Basic Electronics and mentored 50+ students."],
  },
];

export const skills: { group: string; items: string[] }[] = [
  { group: "Telecom", items: ["5G NR", "LTE", "RAN", "Transmission", "Core Network", "Microwave", "Alarm Correlation", "Fault Management"] },
  { group: "Programming & data", items: ["Python", "SQL", "C", "MATLAB", "Pandas", "scikit-learn", "ETL Pipelines", "Continuous Data Ingestion", "Data Validation", "FastAPI", "Flask", "React"] },
  { group: "AI / LLM", items: ["Machine Learning", "Online Learning", "NLP", "RAG", "LangChain", "ChromaDB", "sentence-transformers"] },
  { group: "VLSI", items: ["Verilog", "SystemVerilog", "Cadence Virtuoso", "Xilinx Vivado", "FPGA"] },
  { group: "Analytics", items: ["KPI Reporting", "Cost Analytics", "Dashboarding", "Statistical Analysis", "Anomaly Detection", "Root Cause Analysis"] },
  { group: "Networking & tools", items: ["TCP/IP", "VLAN", "GPON", "DWDM", "MikroTik", "Zabbix", "MRTG", "MySQL", "Docker", "Git", "Linux", "CST Microwave Studio"] },
];

export const education = [
  { degree: "M.Tech, Electronics & Communication Engineering", school: "IIT (Indian School of Mines), Dhanbad", when: "2024 to 2025", result: "CGPA 7.17 / 10" },
  { degree: "B.Sc, Electronic & Telecommunication Engineering", school: "International Islamic University Chittagong", when: "2018 to 2023", result: "CGPA 3.19 / 4" },
];

export const leadership = [
  { title: "President, Hostel Executive Committee", detail: "International Hostel, IIT (ISM) Dhanbad. Led the committee serving 45 residents from 11 countries." },
  { title: "Organizer, Concetto'24", detail: "IIT (ISM) Dhanbad. Managed logistics and volunteer teams for a techno-management fest with 20,000+ participants." },
  { title: "Institute Merit Scholarship", detail: "75% tuition fee waiver, IIT (ISM) Dhanbad." },
];

export const certifications = [
  { name: "21st Century Technologies", by: "Ericsson", year: "2026" },
  { name: "VLSI Design Flow", by: "ChipXpert", year: "2025" },
  { name: "VLSI for Beginners", by: "NIELIT", year: "2025" },
  { name: "Sensor Technology and System Integration", by: "IIT (ISM)", year: "2024" },
  { name: "CCNA: Introduction to Networks", by: "Cisco", year: "2023" },
];
