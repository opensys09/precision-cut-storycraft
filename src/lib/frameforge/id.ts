let localSequence = 0;

export function createId(prefix: string): string {
  localSequence += 1;
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ? `${prefix}-${uuid}` : `${prefix}-${Date.now()}-${localSequence}`;
}
