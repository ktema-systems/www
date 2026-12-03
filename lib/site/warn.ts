// A report is printed once.
//
// The same document is read by a listing, a page and a register, so a document that needed repair would otherwise say so
// once per reader. The build prints the first one and keeps going, because a document is a person's work in progress and
// the page can wait for it.
const said = new Set<string>();

export function warn(message: string): void {
  if (said.has(message)) return;
  said.add(message);
  console.warn(message);
}
