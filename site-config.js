/*
 * site-config.js
 *
 * The one file to edit. Every concept reads its content from here:
 * your name, links, projects, and the contact form endpoint.
 *
 * Anything written in [square brackets] is a placeholder. Placeholder links
 * render with a dashed outline and are not clickable until you replace them.
 */
window.SITE_CONFIG = {
  name: "Vihaan Agarwal",
  initials: "VA",
  title: "Student Engineer",
  tagline: "Software, AI and hardware",
  location: "Bengaluru, India",
  timezone: "Asia/Kolkata", // IANA name, used for the local-time clock in some concepts
  status: "Grade 12, The Cambridge International School (Class of 2027)",

  // Drafted from your portfolio. Edit freely: 2 to 3 sentences reads best.
  bio: [
    "I build things that compute and things that conduct.",
    "Recent work includes a pipeline that ran 500,000 three-body simulations, fully local AI systems, and Equistatix, my research into battery-free quartz watches powered by electrostatic energy harvesting."
  ],

  // Shown on the back of the ID card. Any string works.
  idNumber: "VA-2027-0412",
  // Access level on the ID card. It switches automatically on the given date.
  clearance: "Aspiring Engineer",
  clearanceLater: { from: "2027-08-01", value: "Engineer" },

  // Put your photo at website/assets/photo.jpg. Until then the placeholder is shown.
  photo: "assets/photo.jpg",
  photoFallback: "assets/photo-placeholder.svg",
  photoAlt: "Portrait of Vihaan Agarwal",

  // Icon names come from Phosphor Icons: https://phosphoricons.com
  links: [
    { label: "GitHub", handle: "NehvX", url: "https://github.com/NehvX", icon: "github-logo" },
    { label: "Email", handle: "agarwal.vihaan@gmail.com", url: "mailto:agarwal.vihaan@gmail.com", icon: "envelope-simple" },
    { label: "LinkedIn", handle: "vihaanagarwal66", url: "https://www.linkedin.com/in/vihaanagarwal66/", icon: "linkedin-logo" },
    { label: "Instagram", handle: "@vihaan.agarwxl", url: "https://www.instagram.com/vihaan.agarwxl/", icon: "instagram-logo" }
  ],

  // Your name in another script. The hacker concept flips between the two.
  nameAlt: "विहान अग्रवाल",

  // Life outside projects, from your portfolio.
  extras: [
    { icon: "planet", title: "Amateur astronomer", text: "8 years of telescope nights from inside Bengaluru's light pollution: Saturn's rings, Jupiter's moons, deep-sky objects." },
    { icon: "basketball", title: "State-level basketball", text: "2nd place (Grade 8) and 4th place (Grade 9) at state tournaments." },
    { icon: "mountains", title: "Trekker", text: "5+ routes across Karnataka. Summited Savandurga, one of Asia's largest monoliths, three times." },
    { icon: "film-slate", title: "Lead actor", text: "Played the protagonist in an independent short film." },
    { icon: "camera", title: "Photography club", text: "Composition and lighting, the same eye that goes into the telescope." }
  ],

  // Credits page (the hidden easter egg). Replace with the real list later.
  credits: ["Vihaan", "Vihaan", "Vihaan", "Vihaan", "Vihaan", "Vihaan", "Vihaan", "Vihaan", "Vihaan", "Vihaan", "Vihaan", "Vihaan"],

  // Headline numbers used by some concepts.
  stats: [
    { value: "500,000", label: "three-body simulations run" },
    { value: "97.2%", label: "ICSE Grade 10 boards" },
    { value: "8 yrs", label: "of telescope observation" },
    { value: "160k+", label: "views on festival reels" }
  ],

  skills: [
    { group: "Languages", icon: "code", items: ["Python", "Java", "SQL", "C++ (intro)", "HTML", "CSS"] },
    { group: "AI and ML", icon: "brain", items: ["Ollama", "llama.cpp", "Hugging Face", "LangChain", "Chroma DB"] },
    { group: "Systems", icon: "hard-drives", items: ["Docker", "Linux", "MySQL", "Alpaca API"] },
    { group: "Hardware", icon: "cpu", items: ["ESP32", "Arduino", "LTspice", "Power electronics"] }
  ],

  // Each project gets its own page (project.html?p=<id>) in every concept.
  // kind: "software" or "hardware". status: "active" or "done".
  // short: a one-line hook. metric: one headline number shown big.
  // details: bullet points for the project page. featured: shown first.
  // Links in [brackets] are placeholders.
  projects: [
    {
      id: "three-body",
      name: "Three-Body Orbital Stability Simulation",
      short: "500,000 simulated universes",
      date: "Aug 2026 – Present",
      kind: "software",
      status: "active",
      featured: true,
      icon: "planet",
      metric: { value: "500,000", label: "simulations run" },
      summary: "A Python pipeline that ran 500,000 three-body simulations to find the rare orbits that stay stable, with a real-time visualiser to watch them.",
      details: [
        "Built a high-throughput Python pipeline that ran and analysed 500,000 three-body simulations.",
        "Varied the starting masses, positions and velocities to map where orbits turn chaotic.",
        "Isolated the rare configurations where all three bodies stay in stable orbits.",
        "Built a real-time visual simulation that renders the orbits, so the chaos is easy to see.",
        "Key finding: tiny differences in starting position and velocity lead to completely different orbits.",
        "Guided by an external mentor."
      ],
      tags: ["Python", "Physics", "Data analysis"],
      link: "https://github.com/NehvX/3bodyproblem",
      linkLabel: "GitHub"
    },
    {
      id: "simulated-society",
      name: "Simulated Society",
      short: "An AI society you can tweak live",
      date: "Feb 2026 – Present",
      kind: "software",
      status: "active",
      featured: true,
      icon: "users-three",
      metric: { value: "Live", label: "change the rules, watch society react" },
      summary: "An agent-based model where AI agents share resources and interact over many cycles. Change the starting conditions and watch the outcome shift in real time.",
      details: [
        "Designed an agent-based model that simulates how a society shares resources and interacts.",
        "Each agent makes decisions using several personal attributes, over many cycles.",
        "Collects data in real time and produces analysis as the simulation runs.",
        "Visitors tweak the starting parameters live and directly see how outcomes change.",
        "Runs as a web app in the browser.",
        "Mentored by a Chief Engineer at Oracle."
      ],
      tags: ["Python", "Simulation", "AI"],
      link: "https://github.com/NehvX/simulated-society",
      linkLabel: "GitHub"
    },
    {
      id: "rag-review-expert",
      name: "Local AI Product Review Expert",
      short: "Ask an AI that has read every review",
      date: "May 2026",
      kind: "software",
      status: "done",
      featured: true,
      icon: "robot",
      metric: { value: "100%", label: "runs on my own machine" },
      summary: "A fully local AI that reads a pile of product reviews and answers your questions about the product, grounded in what real buyers said.",
      details: [
        "Turns an e-commerce review dataset into an AI shopping expert you can question.",
        "Tested on Polaroid camera reviews.",
        "Built with LangChain, Chroma DB and Ollama running llama3.2 locally, with no cloud APIs.",
        "Answers are grounded in the actual reviews (retrieval-augmented generation), through a chat loop in the terminal."
      ],
      tags: ["LangChain", "Chroma DB", "Ollama"],
      link: "https://github.com/NehvX/Local-RAG-Powered-Product-Review-Expert",
      linkLabel: "GitHub"
    },
    {
      id: "equistatix",
      name: "Equistatix: The Battery-Free Watch",
      short: "A watch powered by static electricity",
      date: "Apr 2024 – Present",
      kind: "hardware",
      status: "active",
      featured: true,
      icon: "watch",
      metric: { value: "0", label: "batteries needed (the goal)" },
      summary: "My startup's research into quartz watches that never need a battery, running instead on electrostatic energy harvested from their surroundings.",
      details: [
        "Researching whether high-voltage capacitor storage can replace the chemical battery in quartz watch movements.",
        "The power comes from ambient electrostatic energy harvested from the environment.",
        "Simulated and documented the circuit in LTspice.",
        "Founded Equistatix in May 2025 to develop and commercialise the idea.",
        "Proof of concept is in research and development."
      ],
      tags: ["Electronics", "LTspice", "Startup"],
      link: "",
      linkLabel: ""
    },
    {
      id: "paper-trading",
      name: "Algorithmic Trading Bot",
      short: "A trading bot that made $1,000 (on paper)",
      date: "Grade 12",
      kind: "software",
      status: "active",
      featured: false,
      icon: "chart-line-up",
      metric: { value: "$1,000+", label: "paper profit on day one" },
      summary: "A Python bot that backtests and runs trading strategies with play money, plus a drag-and-drop builder so anyone can make a strategy without code.",
      details: [
        "Automated paper-trading framework in Python on the Alpaca API.",
        "Backtests and runs algorithmic strategies without risking real money.",
        "Recorded over $1,000 in paper profit on its first day.",
        "Building a companion visual builder where strategies snap together from Scratch-like blocks. The core logic already works end to end."
      ],
      tags: ["Python", "Alpaca API", "Finance"],
      link: "",
      linkLabel: ""
    },
    {
      id: "private-cloud",
      name: "My Own Private Google Photos",
      short: "Half a million photos, zero cloud",
      date: "Grade 11",
      kind: "software",
      status: "done",
      featured: false,
      icon: "cloud",
      metric: { value: "500,000+", label: "photos and videos indexed" },
      summary: "Turned an old computer into a private photo cloud with AI search and face recognition, so the photos never leave the house.",
      details: [
        "Turned repurposed hardware into a Linux server running Immich in Docker.",
        "A private, self-hosted alternative to Google Photos.",
        "Set up local AI search and face recognition across 500,000+ photos and videos."
      ],
      tags: ["Linux", "Docker", "Self-hosting"],
      link: "",
      linkLabel: ""
    },
    {
      id: "cubesat",
      name: "CubeSat Prototype",
      short: "A mini satellite on my desk",
      date: "Sep – Dec 2023",
      kind: "hardware",
      status: "done",
      featured: false,
      icon: "satellite",
      metric: { value: "2", label: "microcontrollers working as one" },
      summary: "A desk-sized satellite prototype that collects data like a real one in low Earth orbit and runs on its own solar power.",
      details: [
        "Modular satellite bus prototype built with an ESP32 and an Arduino.",
        "Simulates the data collection of a satellite in low Earth orbit.",
        "Solar cells feed a power distribution network so it can run on its own."
      ],
      tags: ["ESP32", "Arduino", "Space"],
      link: "",
      linkLabel: ""
    },
    {
      id: "thermoelectric",
      name: "Electricity From Waste Heat",
      short: "An LED lit by heat alone",
      date: "Jun 2023",
      kind: "hardware",
      status: "done",
      featured: false,
      icon: "thermometer-hot",
      metric: { value: "24 hrs", label: "LED lit by waste heat" },
      summary: "Used thermoelectric modules to turn waste heat into electricity, and kept an LED glowing for a full day.",
      details: [
        "Converted waste heat into electricity with Peltier (thermoelectric) modules.",
        "Tested several heatsink setups to find the highest, most stable output.",
        "Kept an LED lit for 24 hours straight, using a joule thief circuit to boost the voltage."
      ],
      tags: ["Energy", "Circuits"],
      link: "",
      linkLabel: ""
    },
    {
      id: "credential-vault",
      name: "Secure Password Vault",
      short: "A locked box for passwords",
      date: "Grade 12",
      kind: "software",
      status: "done",
      featured: false,
      icon: "lock-key",
      metric: { value: "100%", label: "of stored secrets encrypted" },
      summary: "An encrypted database for storing passwords and API keys safely.",
      details: [
        "Designed and deployed encrypted MySQL databases for passwords and API keys.",
        "Applied custom encryption to every credential stored."
      ],
      tags: ["MySQL", "Security"],
      link: "",
      linkLabel: ""
    },
    {
      id: "web-utilities",
      name: "Web Apps",
      short: "Three small apps on the web",
      date: "Grade 10",
      kind: "software",
      status: "done",
      featured: false,
      icon: "browsers",
      metric: { value: "3", label: "web apps shipped" },
      summary: "A WhatsApp chat analyzer, an interactive odds simulator, and a live-streaming app prototype.",
      details: [
        "WhatsApp Chat Analyzer: turns an exported chat into charts and stats.",
        "Odds and Probability Simulator: interactive demos of probability and risk.",
        "Live-Streaming Prototype: recreates the core live-stream experience of social apps."
      ],
      tags: ["JavaScript", "Web"],
      link: "[Hosted site URL]",
      linkLabel: "Live site"
    }
  ],

  experience: [
    {
      role: "Founder",
      org: "Equistatix",
      date: "May 2025 – Present",
      bullets: [
        "Founded to develop battery-free watch research started in April 2024.",
        "Leads circuit design, LTspice simulation and prototyping."
      ]
    },
    {
      role: "Campaign Manager",
      org: "Student Council Elections",
      date: "Grades 10 – 11",
      bullets: ["Ran end-to-end campaigns for two candidates. Both won."]
    },
    {
      role: "Organizing Team and Content Strategy",
      org: "Euphoria Festival",
      date: "Mar 2024",
      bullets: [
        "Co-organised logistics for 8,000+ participants.",
        "Directed short videos and reels that reached 160,000+ views."
      ]
    },
    {
      role: "Early Beta Tester",
      org: "Yupp AI",
      date: "Grades 10 – 11",
      bullets: ["Tested the app before launch. Found a major bug in its payment system."]
    }
  ],

  education: [
    {
      school: "The Cambridge International School (TCIS), Bengaluru",
      detail: "Grades 11 – 12, CBSE",
      year: "Class of 2027"
    },
    {
      school: "Greenwood High School, Bengaluru",
      detail: "Grades 7 – 10, ICSE. 97.2% in Grade 10 boards",
      year: "2025"
    }
  ],

  certifications: [
    { name: "Google AI Professional Certificate", issuer: "Google, all 8 courses" },
    { name: "SQL Foundations", issuer: "Microsoft" }
  ],

  honors: [
    "1st place in one of three rounds, Mercatus Plutus business competition (Grade 10)",
    "State-level basketball: 2nd place (Grade 8), 4th place (Grade 9)",
    "Amateur astronomer since 2018, observing from inside Bengaluru's light pollution",
    "Community service: EdDeed admissions volunteer, charity bake sales, Prakriya tree plantation"
  ],

  languages: ["English", "Hindi", "Kannada"],

  // Visitor analytics written to your Google Sheet (see analytics/SETUP.md).
  // Paste the Apps Script web app URL (ends in /exec). Only runs on these hosts.
  analytics: {
    endpoint: "https://script.google.com/macros/s/AKfycbwdJSDW3B5TuNOOMjvdGMcBVyD71otbmgFTauwgSn4ps27s_dLARTSWyV_eqJIiv3qD3A/exec",
    hosts: ["nehvx.github.io"]
  },

  contact: {
    // Free, static-friendly form service. Create a form at https://formspree.io,
    // then paste its endpoint here, e.g. "https://formspree.io/f/abcdwxyz".
    // Any service that accepts a POST of form data and answers JSON works
    // (for Web3Forms, use "https://api.web3forms.com/submit" and set
    // extraFields: { access_key: "your-key" }).
    endpoint: "https://formspree.io/f/[your-form-id]",
    subject: "New message from your portfolio site",
    extraFields: {}
  }
};
