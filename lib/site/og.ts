// Share-image helpers the sites read at build time, so an article's social image comes
// from the same asset the page already draws rather than a second manual tag.

/** The MIME type of a share image, read from its file extension. */
export function imageType(source: string): string | undefined {
  const clean = source.split(/[?#]/)[0];
  const ext = clean.slice(clean.lastIndexOf('.') + 1).toLowerCase();
  switch (ext) {
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'avif':
      return 'image/avif';
    case 'svg':
      return 'image/svg+xml';
    default:
      return undefined;
  }
}
