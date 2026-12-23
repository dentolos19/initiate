/** Keeps a redirect on this site. Browsers read `/\` and `/<tab>/` as `//`, so the parsed origin decides. */
export function getAuthDestination(redirect: string | null) {
  if (!redirect?.startsWith("/")) return "/";

  const base = "http://localhost";
  const url = URL.parse(redirect, base);
  return url?.origin === base ? `${url.pathname}${url.search}${url.hash}` : "/";
}
