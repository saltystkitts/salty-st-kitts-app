import { registerPlugin } from "@capacitor/core";
import { isAndroidApp } from "@/lib/iap";

const InstallLink = registerPlugin<{
  getReferrer(): Promise<{ referrer: string }>;
  getOpenedCode(): Promise<{ code: string }>;
}>("InstallLink");

// Per launch only, never saved: a saved flag could come back from an Android backup and block a reinstall.
let referrerChecked = false;

/** true = good code, false = wrong code. Throws when offline so it is tried again later. */
async function codeIsValid(code: string): Promise<boolean> {
  const res = await fetch("/api/unlock", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!res.ok) throw new Error("server");
  return !!(await res.json()).valid;
}

/**
 * Friends link (Android), app.saltystkitts.com/fam. Nothing to type:
 *  - app already installed: the link opens it through saltystkitts://fam/<code>
 *  - not installed: the link goes to Google Play with referrer=fam-<code>, read on first open
 * Codes are checked with the server, so changing unlock_code_friends kills old links.
 */
export async function unlockedByInstallLink(): Promise<boolean> {
  if (!isAndroidApp()) return false;
  try {
    const { code } = await InstallLink.getOpenedCode();
    if (code && (await codeIsValid(code))) return true;
  } catch {}
  if (referrerChecked) return false;
  try {
    const { referrer } = await InstallLink.getReferrer();
    const code = /(?:^|&)fam-([A-Za-z0-9]+)/.exec(decodeURIComponent(referrer || ""))?.[1];
    const ok = code ? await codeIsValid(code) : false;
    referrerChecked = true;
    return ok;
  } catch {
    return false; // no signal or Google Play not ready: tried again when the app is reopened
  }
}
