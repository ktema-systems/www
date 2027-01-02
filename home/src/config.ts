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
  tagline: 'Every autonomous act, accounted for.',
  description:
    'Ktema Systems makes every autonomous act accountable: three stacks for state, execution, and governance, running from OS-less edges and standard platforms to datacenters.',
  github: 'https://github.com/ktema-systems',
  docs: 'https://docs.ktema.systems',
  // The address published on the documentation footer.
  contact: 'hello@ktema.systems',
} as const;

// The state engine, which is the first product and the one with a page of its
// own. Its description is the engine's own statement, and it is what the product page
// publishes in its metadata.
export const product = {
  name: 'Ktema',
  href: '/ktema',
  description:
    "Ktema is a deterministic state engine: each record's contents determine its address, a commit writes state directly there in raw memory, and queries need no index, database, or server.",
} as const;

export const aether = {
  name: 'Aether',
  href: '/aether',
  description:
    "Aether is Ktema's transport auxiliary: records carried across physical links with the same address at each end.",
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

export type NavLink = { label: string; href: string; note?: string; is_core?: boolean };

export type NavItem = { label: string; href: string; items?: readonly NavLink[] };

// Dokime is the verification gate under Krisis, a product of its own. A domain's obligations
// arrive as a profile, checkers recompute the evidence, and the gate answers at an address.
export const dokime = {
  name: 'Dokime',
  href: '/dokime',
  description:
    'Dokime is the verification gate under Krisis: a domain profile declares the evidence a judgement needs, checkers recompute it on real hardware or a verification process, and the gate answers pass, partial, or unattested at a record address.',
} as const;

// The products the strip's Products item opens. Every product has a page of its
// own, so the menu is the way between them.
export const productMenu: readonly NavLink[] = [
  { label: 'Ktema', note: 'Deterministic State Engine', href: product.href, is_core: true },
  { label: 'Aether', note: 'Address-Preserving Transport', href: aether.href },
  { label: 'Kletos', note: 'Intent Execution Runtime', href: '/kletos', is_core: true },
  { label: 'Delta', note: 'Operations Cockpit', href: delta.href },
  { label: 'Telos', note: 'State Handoff Runtime', href: '/telos' },
  { label: 'Krisis', note: 'Policy Enforcement Engine', href: '/krisis', is_core: true },
  { label: 'Kleis', note: 'Cryptographic Gatekeeper', href: '/kleis' },
  { label: 'Dokime', note: 'Verification Gate', href: dokime.href },
];

// The fallback strip for a page that carries no nav of its own. The homepage passes
// its own sections, because an anchor points at a section that page carries.
export const defaultNav: readonly NavItem[] = [
  { label: 'Stack', href: '/#products', items: productMenu },
  { label: 'Contact', href: '/#contact' },
];

export const companyCta: NavItem = { label: 'Contact', href: '#contact' };

// The corpus hub holds every surface this corpus publishes, and Space is Delta's first customer: Ktema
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
export const releaseHref = new URL('release/', corpusHub.href).href;

// The measurements, as the hub's own page states them.
export const measurementsHref = new URL('bench/', corpusHub.href).href;

// The proofs: the evidence recorded for every part and kind.
export const proofsHref = new URL('proofs/', corpusHub.href).href;
