import { useEffect, useRef, useState } from "react";

type SavedPlace = { id: string; favorite: boolean };

const storageKey = "wakaday.savedPlaces.v1";

function readSavedPlaces(): SavedPlace[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (Array.isArray(value)) return value.filter((item): item is SavedPlace =>
      typeof item?.id === "string" && item.id.length > 0 && typeof item.favorite === "boolean"
    );
  } catch {
    // Guests can still use their wishlist for this visit.
  }
  return [];
}

export function useSavedPlaces() {
  const [entries, setEntries] = useState(readSavedPlaces);
  const currentEntries = useRef(entries);
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  const pendingNotice = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
    } catch {
      // Keep the current list in memory if storage is unavailable.
    }
  }, [entries]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => () => window.clearTimeout(pendingNotice.current), []);

  function announce(text: string) {
    window.clearTimeout(pendingNotice.current);
    setNotice(null);
    pendingNotice.current = window.setTimeout(() => setNotice({ text }), 320);
  }

  function updateEntries(next: SavedPlace[]) {
    currentEntries.current = next;
    setEntries(next);
  }

  function toggleSaved(id: string) {
    const current = currentEntries.current;
    const exists = current.some((item) => item.id === id);
    updateEntries(exists ? current.filter((item) => item.id !== id) : [...current, { id, favorite: false }]);
    announce(exists ? "Removed from wishlist" : "Added to wishlist");
  }

  function toggleFavorite(id: string) {
    const current = currentEntries.current;
    const entry = current.find((item) => item.id === id);
    updateEntries(entry
      ? current.map((item) => item.id === id ? { ...item, favorite: !item.favorite } : item)
      : [...current, { id, favorite: true }]);
    announce(entry?.favorite ? "Removed from favorites" : entry ? "Added to favorites" : "Added to favorites and wishlist");
  }

  return { entries, notice, toggleSaved, toggleFavorite };
}

export type SavedPlaces = ReturnType<typeof useSavedPlaces>;
