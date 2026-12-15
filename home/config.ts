// The company's own site: the root is Ktema Systems, and the engine has its own
// page under it. Everything that names the entity, its products, or its links is
// read from here, so the two pages cannot drift apart.
export const site = {
  name: 'Ktema Systems',
  legalName: 'Ktema Systems',
  // The company does not exist yet, so wherever the entity is named as if it did
  // it carries this qualifier. The preprints use the same one on the affiliation
  // line.
  legalStatus: 'pre-incorporation',
  tagline: 'Every autonomous act, answerable.',
  description:
    'Ktema Systems makes every autonomous act answerable: a portable record engine with memory that does not grow with the log, an execution layer that binds intent to work, a cockpit that replays the run, governance over what the work may do, and a key that proves who was in control.',
  github: 'https://github.com/ktema-systems',
  docs: 'https://docs.ktema.systems',
  // The address published on the documentation footer.
  contact: 'hello@ktema.systems',
} as const;

// The storage engine, which is the first product and the one with a page of its
// own. Its description is the engine's own statement, and it is what the product page
// publishes in its metadata.
export const product = {
  name: 'Ktema',
  href: '/ktema',
  description:
    'Ktema is a portable multi-dimensional query engine: working memory does not grow with the log, and a question is answered without an index to maintain.',
} as const;

export const aether = {
  name: 'Aether',
  href: '/aether',
  description:
    'Aether is the record transport layer of Ktema: records carried across physical links with the same address at each end.',
} as const;

// Delta is the Single-Space Agentic Operations Platform, with the cockpit as the surface a
// person reads the run from. A campaign is one run inside a project, and a
// finished run is a package that can be replayed and compared.
export const delta = {
  name: 'Delta',
  href: '/delta',
  title: 'the Single-Space Agentic Operations Platform',
  category: 'Single-Space Agentic Operations Platform',
  tagline: 'Every agent, mobilized in one space.',
  description:
    'Delta is the Single-Space Agentic Operations Platform where every kind of autonomous workforce is read in one space. It can run over any backend; on the Ktema stack it becomes the accountable cockpit.',
} as const;

export type NavLink = { label: string; href: string; note?: string };

export type NavItem = { label: string; href: string; items?: readonly NavLink[] };

// Dokime is the assurance product, a product of its own. It names no project: the station
// and the corpus it keeps are the product, and Ktema Systems is their first customer.
export const dokime = {
  name: 'Dokime',
  href: '/dokime',
  description:
    'Dokime is a physical-critical verification station: real parts across media and faults, every run recomputed on independent hardware and written into a record a machine checks at an address.',
} as const;

// The products the strip's Products item opens. Every product has a page of its
// own, so the menu is the way between them.
export const productMenu: readonly NavLink[] = [
  { label: 'Ktema', note: 'Record', href: product.href },
  { label: 'Aether', note: 'Transport', href: aether.href },
  { label: 'Kletos', note: 'Execution', href: '/kletos' },
  { label: 'Delta', note: 'Operation', href: delta.href },
  { label: 'Telos', note: 'Continuity', href: '/telos' },
  { label: 'Krisis', note: 'Judgment', href: '/krisis' },
  { label: 'Kleis', note: 'Security', href: '/kleis' },
  { label: 'Dokime', note: 'Assurance', href: dokime.href },
];

// The fallback strip for a page that carries no nav of its own. The homepage passes
// its own sections, because an anchor points at a section that page carries.
export const defaultNav: readonly NavItem[] = [
  { label: 'Products', href: '/#products', items: productMenu },
  { label: 'Contact', href: '/#contact' },
];

export const companyCta: NavItem = { label: 'Contact', href: '#contact' };

// The corpus hub holds every surface this corpus publishes, and the Corpus app is Delta's first customer: Ktema
// Systems' own records, served. The homepage's call to action opens the hub, and the bar carries the same one: its copy
// is only shown once the hero's has passed under it, so the two are one button that moves.
export const corpusHub: NavItem = {
  label: 'Corpus Hub', // Don't change this
  href: 'https://hub.ktema.systems/',
};

// The blog is the writing surface beside the corpus, and it is reached from the same calls the corpus is.
export const blog: NavItem = {
  label: 'Blog',
  href: 'https://blog.ktema.systems/',
};

/** The call to action the homepage and the product pages share. */
export const demoCta: NavItem = corpusHub;

// The release space's page, named relative to the hub, so the address a page links to is
// decided here rather than in each page that offers it.
export const buildHref = new URL('build/', corpusHub.href).href;

// The measurements, as the hub's own page states them.
export const measurementsHref = new URL('bench/', corpusHub.href).href;

// The coverage space: the evidence recorded for every part and kind.
export const coverageHref = new URL('coverage/', corpusHub.href).href;

export const papers = [
  {
    title: 'Scheme–Segment Composition Computing System',
    when: 'February 2026',
    href: 'https://doi.org/10.5281/zenodo.18759106',
  },
  {
    title: 'Tagma: Hashless coordinate primitive in the fixed 16-bit Unicode composition block',
    when: 'July 2026',
    href: 'https://doi.org/10.5281/zenodo.21302508',
  },
  {
    title: "Coordinate-indexed addressing for ROOT TTree I/O overhead for CERN's HEP analytics",
    when: 'August 2026',
    href: 'https://doi.org/10.5281/zenodo.21888670',
  },
  {
    title:
      'neXus: Content-Addressed State Fabric for Heterogeneous Systems',
    when: 'September 2026',
    href: 'https://doi.org/10.5281/zenodo.22303887',
  },
] as const;
