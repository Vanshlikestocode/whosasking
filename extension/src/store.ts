export type Store = { trusted: string[]; pin: string; salt: string };
export const read = async (): Promise<Store> => (await chrome.storage.local.get({ trusted: [], pin: "", salt: "" })) as Store;
export async function hashPin(pin: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 200000 }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
