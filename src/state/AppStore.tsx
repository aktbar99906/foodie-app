import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  Dish,
  Game,
  initialFollows,
  initialGames,
  initialRatings,
  ME,
  Place,
  places as samplePlaces,
  Rating,
  RatingDetails,
  User,
  users as sampleUsers,
} from '../data/sample';

// Everything the user changes is saved on the device for now.
// Phase 2 replaces this with Supabase so data is shared between users.
const STORAGE_KEY = 'foodie-app/state/v1';

type Saved = {
  ratings: Rating[];
  follows: string[];
  games: Game[];
  results: Record<string, Record<string, number>>; // gameId -> dish name -> wins
};

type Store = Saved & {
  me: User;
  users: User[];
  places: Place[];
  ready: boolean;
  rate: (placeId: string, score: number, review: string, details: RatingDetails) => void;
  toggleFollow: (userId: string) => void;
  createGame: (title: string, dishes: Dish[]) => Game;
  recordWin: (gameId: string, dishName: string) => void;
  resetAll: () => void;
};

const defaults: Saved = { ratings: initialRatings, follows: initialFollows, games: initialGames, results: {} };

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved>(defaults);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setState({ ...defaults, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const rate = useCallback((placeId: string, score: number, review: string, details: RatingDetails) => {
    setState((s) => {
      const others = s.ratings.filter((r) => !(r.placeId === placeId && r.userId === ME));
      const rating: Rating = {
        id: `r${Date.now()}`,
        placeId,
        userId: ME,
        score,
        review,
        createdAt: new Date().toISOString().slice(0, 10),
        details,
      };
      return { ...s, ratings: [rating, ...others] };
    });
  }, []);

  const toggleFollow = useCallback((userId: string) => {
    setState((s) => ({
      ...s,
      follows: s.follows.includes(userId) ? s.follows.filter((id) => id !== userId) : [...s.follows, userId],
    }));
  }, []);

  const createGame = useCallback((title: string, dishes: Dish[]) => {
    const game: Game = { id: `g${Date.now()}`, title, creatorId: ME, dishes };
    setState((s) => ({ ...s, games: [game, ...s.games] }));
    return game;
  }, []);

  const recordWin = useCallback((gameId: string, dishName: string) => {
    setState((s) => {
      const forGame = { ...(s.results[gameId] ?? {}) };
      forGame[dishName] = (forGame[dishName] ?? 0) + 1;
      return { ...s, results: { ...s.results, [gameId]: forGame } };
    });
  }, []);

  const resetAll = useCallback(() => setState(defaults), []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      me: sampleUsers.find((u) => u.id === ME)!,
      users: sampleUsers,
      places: samplePlaces,
      ready,
      rate,
      toggleFollow,
      createGame,
      recordWin,
      resetAll,
    }),
    [state, ready, rate, toggleFollow, createGame, recordWin, resetAll],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const store = useContext(Ctx);
  if (!store) throw new Error('useStore must be used inside AppStoreProvider');
  return store;
}

// Average score per place across everyone, for Explore.
export function placeStats(ratings: Rating[]) {
  const map = new Map<string, { total: number; count: number }>();
  for (const r of ratings) {
    const cur = map.get(r.placeId) ?? { total: 0, count: 0 };
    map.set(r.placeId, { total: cur.total + r.score, count: cur.count + 1 });
  }
  return map;
}
