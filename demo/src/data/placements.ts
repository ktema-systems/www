// The entries a site draws in a second place.
//
// A placement is a view rather than a record: the item stays one document with one address in the
// corpus, and the second place draws a link to the page the item already has. Nothing is copied,
// so there is no second entry and no second record to keep in step.
//
// The declaration names the item by the id the corpus files it under. A name the corpus does not
// hold stops the build, because a link that has to be guessed is the defect this list exists to
// prevent.
export interface Placement {
  /** The item's id, as the corpus files it. */
  id: string;
  /** The place the item is drawn in as well. */
  place: 'grid';
}

export const placements: readonly Placement[] = [
  // The SpiderPi run is filed under Headless runs, and it also stands on the hub.
  { id: 'runs/spiderpi-servo', place: 'grid' },
];
