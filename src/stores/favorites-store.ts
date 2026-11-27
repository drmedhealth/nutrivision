import { toast } from "sonner";
import { create } from "zustand";
import { deleteFavorite, getFavorites, putFavorite } from "@/lib/db/records";
import type { Favorite, FoodItem, Meal, MealType } from "@/lib/schemas";
import { toDayKey } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";

interface FavoritesState {
  favorites: Favorite[];
  loaded: boolean;
  load: () => Promise<void>;
  addFromMeal: (meal: Pick<Meal, "name" | "mealType" | "items" | "thumbnail">) => Promise<void>;
  remove: (id: string) => Promise<void>;
  restore: (f: Favorite) => Promise<void>;
  invalidate: () => void;
}

/** Fresh copy of a past meal or favorite, logged at `at` (default now). Pure. */
export function repeatMeal(
  source: { name: string; mealType: MealType; items: FoodItem[]; thumbnail: string | null },
  at: Date = new Date(),
  makeId: () => string = createId,
): Meal {
  return {
    id: makeId(),
    createdAt: at.toISOString(),
    day: toDayKey(at),
    mealType: source.mealType,
    name: source.name,
    items: source.items.map((i) => ({ ...i, id: makeId() })),
    overallConfidence: 1,
    aiSwaps: [],
    notes: "",
    thumbnail: source.thumbnail,
    source: "manual",
  };
}

export const useFavoritesStore = create<FavoritesState>()((set, get) => ({
  favorites: [],
  loaded: false,
  load: async () => {
    try {
      set({ favorites: await getFavorites(), loaded: true });
    } catch {
      set({ loaded: true });
    }
  },
  addFromMeal: async (meal) => {
    const items = meal.items.filter((i) => i.portionG > 0);
    if (!items.length) return;
    const exists = get().favorites.some((f) => f.name.toLowerCase() === meal.name.toLowerCase());
    const fav: Favorite = {
      id: createId(),
      createdAt: new Date().toISOString(),
      name: meal.name.slice(0, 80) || "Favorite meal",
      mealType: meal.mealType,
      items,
      thumbnail: meal.thumbnail,
    };
    try {
      await putFavorite(fav);
      set((s) => ({ favorites: [fav, ...s.favorites] }));
      toast.success(
        exists ? `Saved another “${fav.name}” favorite` : `“${fav.name}” saved to favorites`,
      );
    } catch {
      toast.error("Couldn't save the favorite.");
    }
  },
  remove: async (id) => {
    const fav = get().favorites.find((f) => f.id === id);
    await deleteFavorite(id);
    set((s) => ({ favorites: s.favorites.filter((f) => f.id !== id) }));
    if (fav)
      toast("Favorite removed", {
        action: { label: "Undo", onClick: () => void get().restore(fav) },
      });
  },
  restore: async (fav) => {
    await putFavorite(fav);
    set((s) => ({
      favorites: [fav, ...s.favorites.filter((f) => f.id !== fav.id)].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    }));
  },
  invalidate: () => set({ favorites: [], loaded: false }),
}));
