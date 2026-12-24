/** Prefix aset publik saat di-build untuk GitHub Pages (`/flipbook`); kosong di lokal/Vercel. */
export const ASSET_BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function assetUrl(path: string): string {
  return path.startsWith("/") ? `${ASSET_BASE}${path}` : path;
}
