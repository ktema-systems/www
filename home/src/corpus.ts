import { blog, corpusHub, site } from './config';

// The line the index carries under its name. The site states it once, in config.ts.
export const summary = site.description;

// The addresses the corpus cannot state as page text: the places the company is
// reached. Everything else the corpus carries is a page.
export const references: string[] = [
  `- [${corpusHub.label}](${corpusHub.href})`,
  `- [${corpusHub.label} as text](${new URL('llms.txt', corpusHub.href).href}): the index that links every surface, run, and bay.`,
  `- [${blog.label}](${blog.href})`,
  `- [Email](mailto:${site.contact})`,
  `- [Documentation](${site.docs})`,
  `- [Source](${site.github})`,
];
