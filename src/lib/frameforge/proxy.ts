export type ProxyStatus = "ready" | "missing" | "queued";

export type ProxyProfile = Readonly<{
  id: "playback-720" | "precision-intra";
  width: number;
  gop: "short" | "intra";
}>;

export const PLAYBACK_PROXY: ProxyProfile = { id: "playback-720", width: 1280, gop: "short" };
export const PRECISION_PROXY: ProxyProfile = { id: "precision-intra", width: 1280, gop: "intra" };

export function makeProxyCacheKey(
  mediaHash: string,
  profile: ProxyProfile,
  codec: string,
  engineVersion: string,
): string {
  return [mediaHash, profile.id, profile.gop, codec, engineVersion].join(":");
}
