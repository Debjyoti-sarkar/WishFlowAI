import * as Clipboard from "expo-clipboard";
import { toast } from "@/stores/toast-store";

/** Copy text and confirm. Never fails silently: errors and hangs surface as a toast. */
export async function copyText(text: string, label = "Copied") {
  try {
    await Promise.race([
      Clipboard.setStringAsync(text),
      new Promise((_, rej) => setTimeout(() => rej(new Error("clipboard timeout")), 3000)),
    ]);
    toast.success(label);
  } catch (e) {
    console.warn("copyText failed", e instanceof Error ? e.message : String(e));
    toast.error("Couldn't copy to the clipboard.");
  }
}
