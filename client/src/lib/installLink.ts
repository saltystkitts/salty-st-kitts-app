import { registerPlugin } from "@capacitor/core";
import { isAndroidApp } from "@/lib/iap";

const InstallLink = registerPlugin<{ getReferrer(): Promise<{ referrer: string }> }>("InstallLink");
// Per launch only, never saved: a saved flag could come back from an Android backup and block a reinstall.
let checked = false;

/**
 * Friends link (Android): someone who installed from
 *   https://play.google.com/store/apps/details?id=com.saltystkitts.guide&referrer=fam-<FRIENDS CODE>
 * gets the unlock with nothing to type. The code is checked with the server, so changing
 * unlock_code_friends in the settings shuts the old link off for new installs.
 */
export async function unlockedByInstallLink(): Promise<boolean> {
  if (!isAndroidApp()) return false;
  try {
    if (checked) return false;
    const { referrer } = await InstallLink.getReferrer();
    const code = /(?:^|&)fam-([A-Za-z0-9]+)/.exec(decodeURIComponent(referrer || ""))?.[1];
    if (!code) {
      checked = true;
      return false;
    }
    const res = await fetch("/api/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (!res.ok) return false; // server trouble: try again next time the app opens
    const { valid } = await res.json();
    checked = true;
    return !!valid;
  } catch {
    return false; // no signal or Google Play not ready: try again next time
  }
}
