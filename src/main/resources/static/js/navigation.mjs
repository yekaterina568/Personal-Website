export function hrefWithCurrentHash(linkHref, currentHref, currentHash) {
  const destination = new URL(linkHref, currentHref);
  destination.hash = currentHash;
  return destination.href;
}
