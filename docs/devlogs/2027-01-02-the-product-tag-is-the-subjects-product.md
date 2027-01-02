# The product tag is the demonstration's subject

date: 2027-01-02
project: ktema_www
related:

- docs/publishing-a-take.md
- hub/src/data/taxonomy.ts
- hub/src/posts/request-bound-record.md
- hub/src/posts/side-by-side-through-the-cut.md

## What forced the rule

The bound take carries the NUCLEO carrier and the iCESugar-Pro die as readers, and it was tagged
Dokime because the demo shows them. The same test tags nearly every take in the hub: the carrier
and the die sit in most of them. A product filter that returns every demonstration shows nothing.

## The rule

A product tag names a product the demonstration is about: the capability the take shows is the
tagged product's. A part that only appears in the take, as a reader, a bus, or a bench, does not
earn its product's tag. The rule is stated in `docs/publishing-a-take.md` beside the
`ktma.products` field, and in the taxonomy header the build reads.

Dokime is the case it was written for. The tag belongs to the demonstrations about the verification
station itself: `address-in-gates`, `one-bit-at-one-address`, `media-fact`,
`three-files-one-device`, and `host-failure-kept-on-the-mcu`, where a reader answers on its own
arithmetic, measures a fault, or refuses a value.

## The change

- `docs/publishing-a-take.md`: the `ktma.products` row and the paragraph that states the rule;
  `ktma.platforms` is stated as the environments the property is checked in.
- `hub/src/data/taxonomy.ts` and `hub/src/data/artifacts.ts`: the comment that described the
  product tag is rewritten to the rule.
- `hub/src/posts/request-bound-record.md`: `products` is Ktema, Kletos, and Krisis. The readers
  remain in the evidence, and `basis` keeps `gate`.
- `hub/src/posts/side-by-side-through-the-cut.md`: `products` is Ktema. The die latches the
  rail in that take, and the take is about the medium answering before the OS boots.

## What this does not settle

Recorded Dokime demonstrations. After this change the five Dokime demonstrations are planned
under `hub/src/further`, and no recorded take carries the tag. A take is tagged Dokime when it is
about the verification station, and none has been recorded yet.
