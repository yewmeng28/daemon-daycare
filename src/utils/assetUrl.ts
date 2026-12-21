/** Resolve a path under public/ so it works from any repository subpath (e.g. /daemon-daycare/). */
export function assetUrl(path: string, base: string = import.meta.env.BASE_URL): string {
  const b = base.endsWith("/") ? base : `${base}/`;
  return `${b}${path.replace(/^\/+/, "")}`;
}
