export type QuickSellDraft = {
  title: string;
  category: string;
  price: string;
};

const KEY = "ittifaq.quickSellDraft";

export function readQuickSellDraft(): QuickSellDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuickSellDraft>;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      title: typeof parsed.title === "string" ? parsed.title : "",
      category: typeof parsed.category === "string" ? parsed.category : "",
      price: typeof parsed.price === "string" ? parsed.price : "",
    };
  } catch {
    return null;
  }
}

export function saveQuickSellDraft(draft: QuickSellDraft) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // ignore storage failures (private mode / quota)
  }
}

export function clearQuickSellDraft() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
