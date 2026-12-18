// Polyfills first, then Expo Router.
// localStorage on Android/iOS (backed by SQLite): used by the cart, the language
// setting, the demo backend and the Supabase session, same as on the website.
import "expo-sqlite/localStorage/install";
import * as Crypto from "expo-crypto";

if (!globalThis.crypto?.randomUUID) {
  const c = (globalThis.crypto ?? {}) as Crypto & { randomUUID?: () => string };
  c.randomUUID = Crypto.randomUUID as Crypto["randomUUID"];
  if (!globalThis.crypto) (globalThis as { crypto?: unknown }).crypto = c;
}

import "expo-router/entry";
