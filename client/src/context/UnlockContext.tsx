import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { isStoreApp, isAndroidApp, ownsUnlock, onUnlockTransaction, UNLOCK_ID, buy, restore as iapRestore, getPrice } from "@/lib/iap";
import { unlockedByInstallLink } from "@/lib/installLink";

interface UnlockContextType {
  unlocked: boolean;
  unlock: (code: string) => Promise<boolean>;
  stripeLink: string;
  /** iPhone app: Apple in-app purchase */
  ios: boolean;
  unlockPrice: string | null;
  buyUnlock: () => Promise<"ok" | "cancelled" | string>;
  restore: () => Promise<boolean>;
}

const UnlockContext = createContext<UnlockContextType>({
  unlocked: false,
  unlock: async () => false,
  stripeLink: "",
  ios: false,
  unlockPrice: null,
  buyUnlock: async () => "cancelled",
  restore: async () => false,
});

export function UnlockProvider({ children }: { children: ReactNode }) {
  // Store apps: Apple in-app purchase (iPhone) or Google Play Billing (Android).
  // Website: Stripe + codes. `ios` here means "store app" (either store).
  const ios = isStoreApp();
  const IOS_KEY = "salty_unlocked_ios";
  const [unlocked, setUnlocked] = useState(() => {
    if (ios) return localStorage.getItem(IOS_KEY) === "true";
    return localStorage.getItem("salty_unlocked") === "true";
  });
  const [unlockPrice, setUnlockPrice] = useState<string | null>(null);

  function markIOSUnlocked(v: boolean) {
    try { v ? localStorage.setItem(IOS_KEY, "true") : localStorage.removeItem(IOS_KEY); } catch {}
    setUnlocked(v);
  }

  useEffect(() => {
    if (!ios) return;
    // Check what the store says this account owns (works offline from the store's cache)
    // Android: restore first so Google Play purchases and promo codes redeemed in the
    // Play Store get acknowledged (unacknowledged ones are refunded after 3 days).
    const check = () => (isAndroidApp() ? iapRestore() : ownsUnlock())
      .then(owned => { if (owned) markIOSUnlocked(true); }).catch(() => {});
    const checkInstallLink = () => {
      if (localStorage.getItem(IOS_KEY) === "true") return;
      unlockedByInstallLink().then(ok => { if (ok) markIOSUnlocked(true); });
    };
    // Keep the last known price if a lookup fails
    const refreshPrice = () => getPrice(UNLOCK_ID).then(p => { if (p) setUnlockPrice(p); });
    check();
    checkInstallLink();
    refreshPrice();
    onUnlockTransaction(() => markIOSUnlocked(true));
    // Re-check when the app comes back to the front (e.g. after redeeming a code in the Play Store)
    const onVis = () => { if (document.visibilityState === "visible") { check(); checkInstallLink(); refreshPrice(); } };
    window.addEventListener("online", checkInstallLink);
    document.addEventListener("visibilitychange", onVis);
  }, []);

  async function buyUnlock() {
    const r = await buy(UNLOCK_ID);
    if (r === "ok") markIOSUnlocked(true);
    return r;
  }

  async function restore() {
    const owned = await iapRestore();
    if (owned) markIOSUnlocked(true);
    return owned;
  }
  const [stripeLink, setStripeLink] = useState("https://buy.stripe.com/8x200c8P86CgdsQg5XgEg0S");

  useEffect(() => {
    fetch("/api/stripe-link")
      .then(r => r.json())
      .then(d => { if (d.stripeLink) setStripeLink(d.stripeLink); })
      .catch(() => {});
  }, []);

  async function unlock(code: string): Promise<boolean> {
    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (data.valid) {
        localStorage.setItem("salty_unlocked", "true");
        setUnlocked(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  return (
    <UnlockContext.Provider value={{ unlocked, unlock, stripeLink, ios, unlockPrice, buyUnlock, restore }}>
      {children}
    </UnlockContext.Provider>
  );
}

export function useUnlock() {
  return useContext(UnlockContext);
}
