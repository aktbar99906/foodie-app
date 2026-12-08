import { guidePlaces, guideRoutes } from '@/src/data/guideRoutes';
import type { Answer, SurveyAnswers } from '@/src/survey/questions';
import { sampleSurveys } from '@/src/survey/samples';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  Dish,
  Game,
  GroupVote,
  initialFollows,
  initialGames,
  initialRatings,
  initialRoutes,
  initialVotes,
  ME,
  Place,
  places as samplePlaces,
  Rating,
  RatingDetails,
  Route,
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
  routes: Route[];
  savedRoutes: string[]; // route ids I saved
  votes: GroupVote[];
  extraPlaces?: Place[]; // real places from Google that I rated or opened
  survey?: SurveyAnswers; // my taste survey, filled in from Profile
};

type Store = Saved & {
  me: User;
  users: User[];
  places: Place[];
  ready: boolean;
  addPlace: (place: Place) => void;
  surveys: Record<string, SurveyAnswers>; // everyone's answers, mine included
  answerSurvey: (questionId: string, answer: Answer | undefined) => void;
  rate: (placeId: string, score: number, review: string, details: RatingDetails) => void;
  toggleFollow: (userId: string) => void;
  createGame: (title: string, dishes: Dish[]) => Game;
  recordWin: (gameId: string, dishName: string) => void;
  createRoute: (title: string, placeIds: string[], note: string) => Route;
  toggleSaveRoute: (routeId: string) => void;
  createVote: (title: string, placeIds: string[], friendIds: string[]) => GroupVote;
  castVote: (voteId: string, placeId: string) => void;
  closeVote: (voteId: string) => void;
  resetAll: () => void;
};

const defaults: Saved = {
  ratings: initialRatings,
  follows: initialFollows,
  games: initialGames,
  results: {},
  routes: initialRoutes,
  savedRoutes: ['rt1'],
  votes: initialVotes,
};

// Data saved by version 1.3 or older has no routes yet: keep the user's own ratings
// and add the newer sample ratings (more places, vegan and gluten-free answers).
function migrate(saved: Partial<Saved>): Saved {
  if (saved.routes) return { ...defaults, ...saved };
  const old = saved.ratings ?? [];
  const mineByPlace = new Set(old.filter((r) => r.userId === ME).map((r) => r.placeId));
  const ids = new Set(old.map((r) => r.id));
  const added = initialRatings.filter((r) => !ids.has(r.id) && !(r.userId === ME && mineByPlace.has(r.placeId)));
  return { ...defaults, ...saved, ratings: [...old, ...added] };
}

// Pick the winner: most votes; a tie goes to the option listed first.
export function voteWinner(v: GroupVote): string | undefined {
  const counts = voteCounts(v);
  let best: string | undefined;
  for (const id of v.placeIds) if ((counts[id] ?? 0) > 0 && (!best || counts[id] > counts[best])) best = id;
  return best;
}

export function voteCounts(v: GroupVote): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const placeId of Object.values(v.votes)) counts[placeId] = (counts[placeId] ?? 0) + 1;
  return counts;
}

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved>(defaults);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setState(migrate(JSON.parse(raw)));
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

  const addPlace = useCallback((place: Place) => {
    setState((s) => {
      const extra = s.extraPlaces ?? [];
      if (extra.some((p) => p.id === place.id)) return s;
      return { ...s, extraPlaces: [...extra, place] };
    });
  }, []);

  const answerSurvey = useCallback((questionId: string, answer: Answer | undefined) => {
    setState((s) => {
      const survey = { ...(s.survey ?? {}) };
      if (answer === undefined) delete survey[questionId];
      else survey[questionId] = answer;
      return { ...s, survey };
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

  const createRoute = useCallback((title: string, placeIds: string[], note: string) => {
    const route: Route = { id: `rt${Date.now()}`, title, creatorId: ME, placeIds, note };
    setState((s) => ({ ...s, routes: [route, ...s.routes] }));
    return route;
  }, []);

  const toggleSaveRoute = useCallback((routeId: string) => {
    setState((s) => ({
      ...s,
      savedRoutes: s.savedRoutes.includes(routeId) ? s.savedRoutes.filter((id) => id !== routeId) : [...s.savedRoutes, routeId],
    }));
  }, []);

  const createVote = useCallback((title: string, placeIds: string[], friendIds: string[]) => {
    const vote: GroupVote = {
      id: `v${Date.now()}`,
      title,
      creatorId: ME,
      placeIds,
      memberIds: [ME, ...friendIds],
      votes: {},
      closed: false,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((s) => {
      // Sample data only: friends who rated one of the options vote for their favourite at once.
      // Phase 2: friends get a link and vote from their own phones in real time (Supabase).
      for (const id of friendIds) {
        const theirs = s.ratings.filter((r) => r.userId === id && placeIds.includes(r.placeId)).sort((a, b) => b.score - a.score);
        if (theirs[0]) vote.votes[id] = theirs[0].placeId;
      }
      return { ...s, votes: [vote, ...s.votes] };
    });
    return vote;
  }, []);

  const castVote = useCallback((voteId: string, placeId: string) => {
    setState((s) => ({
      ...s,
      votes: s.votes.map((v) => (v.id === voteId && !v.closed ? { ...v, votes: { ...v.votes, [ME]: placeId } } : v)),
    }));
  }, []);

  const closeVote = useCallback((voteId: string) => {
    setState((s) => ({ ...s, votes: s.votes.map((v) => (v.id === voteId ? { ...v, closed: true } : v)) }));
  }, []);

  const resetAll = useCallback(() => setState(defaults), []);

  const allPlaces = useMemo(() => [...samplePlaces, ...guidePlaces, ...(state.extraPlaces ?? [])], [state.extraPlaces]);
  const allRoutes = useMemo(() => [...state.routes, ...guideRoutes], [state.routes]);

  const surveys = useMemo(() => ({ ...sampleSurveys, [ME]: state.survey ?? {} }), [state.survey]);

  const value = useMemo<Store>(
    () => ({
      ...state,
      me: sampleUsers.find((u) => u.id === ME)!,
      users: sampleUsers,
      places: allPlaces,
      routes: allRoutes,
      ready,
      addPlace,
      surveys,
      answerSurvey,
      rate,
      toggleFollow,
      createGame,
      recordWin,
      createRoute,
      toggleSaveRoute,
      createVote,
      castVote,
      closeVote,
      resetAll,
    }),
    [state, allPlaces, allRoutes, ready, addPlace, surveys, answerSurvey, rate, toggleFollow, createGame, recordWin, createRoute, toggleSaveRoute, createVote, castVote, closeVote, resetAll],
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
