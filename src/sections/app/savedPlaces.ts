import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type Collection = "wishlist" | "favorites";
export type SavedPlace = { id: string; savedAt?: number };

type Collections = Record<Collection, SavedPlace[]>;
export type SaveNotice = {
  id: number;
  text: string;
  collection: Collection;
  undo?: () => void;
  focusUndo?: boolean;
};

let nextNoticeId = 0;

const storageKey = "wakaday.savedPlaces.v2";
const legacyKey = "wakaday.savedPlaces.v1";

function readCollection(value: unknown): SavedPlace[] {
  if (!Array.isArray(value)) return [];
  const entries = new Map<string, SavedPlace>();
  for (const item of value) {
    if (typeof item?.id !== "string" || !item.id || entries.has(item.id)) continue;
    const savedAt = item.savedAt;
    entries.set(item.id, Number.isFinite(savedAt) && savedAt > 0 ? { id: item.id, savedAt } : { id: item.id });
  }
  return [...entries.values()];
}

function readSavedPlaces(): Collections {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (Array.isArray(value?.wishlist) && Array.isArray(value?.favorites)) {
      return { wishlist: readCollection(value.wishlist), favorites: readCollection(value.favorites) };
    }
  } catch {
    // A malformed new record can still be recovered from the previous key.
  }
  try {
    const legacy: unknown = JSON.parse(localStorage.getItem(legacyKey) ?? "null");
    if (Array.isArray(legacy)) {
      return { wishlist: readCollection(legacy), favorites: readCollection(legacy.filter((item) => item?.favorite === true)) };
    }
  } catch {
    // Guests can still save places in memory for this visit.
  }
  return { wishlist: [], favorites: [] };
}

export function useSavedPlaces() {
  const [collections, setCollections] = useState(readSavedPlaces);
  const current = useRef(collections);
  const [notices, setNotices] = useState<SaveNotice[]>([]);
  const membership = useMemo(() => ({
    wishlist: new Set(collections.wishlist.map(({ id }) => id)),
    favorites: new Set(collections.favorites.map(({ id }) => id)),
  }), [collections]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(collections));
    } catch {
      // Keep the current lists in memory if storage is unavailable.
    }
  }, [collections]);

  const pushNotice = useCallback((entry: Omit<SaveNotice, "id">) => {
    const item: SaveNotice = { ...entry, id: ++nextNoticeId };
    setNotices((prev) => [item, ...prev].slice(0, 4));
  }, []);

  const dismissNotice = useCallback((id?: number) => {
    if (id === undefined) {
      setNotices([]);
      return;
    }
    setNotices((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toggle = useCallback((collection: Collection, id: string, focusUndo = false) => {
    function update(entries: SavedPlace[]) {
      current.current = { ...current.current, [collection]: entries };
      setCollections(current.current);
    }

    const entries = current.current[collection];
    const index = entries.findIndex((entry) => entry.id === id);
    const removed = entries[index];
    if (!removed) {
      update([...entries, { id, savedAt: Date.now() }]);
      pushNotice({ text: `Added to ${collection}`, collection });
      return;
    }

    update(entries.filter((entry) => entry.id !== id));
    const noticeId = ++nextNoticeId;
    setNotices((prev) => [{
      id: noticeId,
      text: `Removed from ${collection}`,
      collection,
      focusUndo,
      undo: () => {
        const latest = current.current[collection];
        if (latest.some((entry) => entry.id === id)) return;
        // Restore the original position and timestamp without modifying the other collection.
        update([...latest.slice(0, index), removed, ...latest.slice(index)]);
        setNotices((list) => [{
          id: ++nextNoticeId,
          text: `Restored to ${collection}`,
          collection,
        }, ...list.filter((item) => item.id !== noticeId)].slice(0, 4));
      },
    }, ...prev].slice(0, 4));
  }, [pushNotice]);

  return { collections, membership, notice: notices[0] ?? null, notices, toggle, dismissNotice };
}

export type SavedPlaces = ReturnType<typeof useSavedPlaces>;
