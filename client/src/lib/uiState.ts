export const OPENING_GUIDE_SEEN_KEY = "ekitty-opening-guide-seen-v1";

type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function shouldShowOpeningGuide(storage: StorageLike) {
  try {
    return storage.getItem(OPENING_GUIDE_SEEN_KEY) !== "true";
  } catch {
    return true;
  }
}

export function writeOpeningGuideSeen(storage: StorageLike) {
  try {
    storage.setItem(OPENING_GUIDE_SEEN_KEY, "true");
  } catch {
    // The guidance remains dismissible when storage is blocked.
  }
}
