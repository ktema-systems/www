// The footage, served from this deployment's own origin.
//
// The proxy is the frame's, because what it answers is the media view's constraint rather than this deployment's: a
// video is sampled into a texture, a cross-origin video taints the canvas, and a static deployment has no dev server to
// hide that behind. The bucket is this deployment's.

import { mediaProxy } from '@ssccsorg/skene-frame/tools/media-proxy.mjs';

const FOOTAGE = 'https://pub-dc90fe2d3f7f431897f3c088a1130e0c.r2.dev';

const proxy = mediaProxy(FOOTAGE);

export const onRequest = proxy.onRequest;
