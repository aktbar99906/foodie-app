import { builtInDishPhoto } from '@/src/data/dishPhotos';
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
  dishPhotos?: Record<string, Record<string, string>>; // game id -> dish name -> photo
  placePhotos?: Record<string, PlacePhoto[]>; // place id -> album, newest first
  friends?: string[]; // user ids
  friendRequests?: string[]; // requests I sent that are not answered yet
  messages?: Record<string, Message[]>; // user id -> our conversation, oldest first
  readUpTo?: Record<string, string>; // user id -> id of the last message I have seen
};

export type Message = { id: string; from: string; text: string; at: string };
export type PlacePhoto = { id: string; uri: string; by: string; at: string };

type Store = Saved & {
  me: User;
  users: User[];
  places: Place[];
  ready: boolean;
  addPlace: (place: Place) => void;
  setDishPhoto: (gameId: string, dishName: string, photo: string | undefined) => void;
  placePhotos: Record<string, PlacePhoto[]>;
  addPlacePhotos: (placeId: string, uris: string[]) => void;
  removePlacePhoto: (placeId: string, photoId: string) => void;
  friends: string[];
  friendRequests: string[];
  sendFriendRequest: (userId: string) => void;
  cancelFriendRequest: (userId: string) => void;
  removeFriend: (userId: string) => void;
  messages: Record<string, Message[]>;
  sendMessage: (userId: string, text: string) => void;
  markRead: (userId: string) => void;
  unreadFrom: (userId: string) => number;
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

// Demo answers from the sample users, until messages go through the backend.
// Sample friends until real friend lists come from the backend.
const initialFriends = ['u1', 'u2'];

const sampleReplies: Record<string, string[]> = {
  u1: ['Hi! Have you tried the künefe in Moda yet?', 'Let’s do a meze night this week.', 'Sending you my dessert list!'],
  u2: ['Selam! If you like kebab, I know a spot in Fatih.', 'Saturday lunch? I’m in.', 'Bring an appetite.'],
  u3: ['Hey! The fish market in Kadıköy is great this season.', 'Üsküdar for dinner?', 'I’ll save us a table.'],
  u4: ['Hi! Breakfast in Karaköy on Sunday?', 'Simit first, then coffee.', 'See you there!'],
};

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

  const setDishPhoto = useCallback((gameId: string, dishName: string, photo: string | undefined) => {
    setState((s) => {
      const forGame = { ...(s.dishPhotos?.[gameId] ?? {}) };
      if (photo) forGame[dishName] = photo;
      else delete forGame[dishName];
      return { ...s, dishPhotos: { ...(s.dishPhotos ?? {}), [gameId]: forGame } };
    });
  }, []);

  const addPlacePhotos = useCallback((placeId: string, uris: string[]) => {
    const now = Date.now();
    const added: PlacePhoto[] = uris.map((uri, i) => ({ id: `ph${now}-${i}`, uri, by: ME, at: new Date().toISOString() }));
    setState((s) => ({
      ...s,
      placePhotos: { ...(s.placePhotos ?? {}), [placeId]: [...added.reverse(), ...(s.placePhotos?.[placeId] ?? [])] },
    }));
  }, []);

  const removePlacePhoto = useCallback((placeId: string, photoId: string) => {
    setState((s) => ({
      ...s,
      placePhotos: { ...(s.placePhotos ?? {}), [placeId]: (s.placePhotos?.[placeId] ?? []).filter((p) => p.id !== photoId) },
    }));
  }, []);

  const answerSurvey = useCallback((questionId: string, answer: Answer | undefined) => {
    setState((s) => {
      const survey = { ...(s.survey ?? {}) };
      if (answer === undefined) delete survey[questionId];
      else survey[questionId] = answer;
      return { ...s, survey };
    });
  }, []);

  // Phase 2: requests and messages go through the backend. Until then the sample users
  // accept a request and answer a message after a short delay, so the flow can be tried.
  const sendFriendRequest = useCallback((userId: string) => {
    setState((s) => ({ ...s, friendRequests: [...new Set([...(s.friendRequests ?? []), userId])] }));
    setTimeout(() => {
      setState((s) =>
        (s.friendRequests ?? []).includes(userId)
          ? {
              ...s,
              friendRequests: (s.friendRequests ?? []).filter((id) => id !== userId),
              friends: [...new Set([...(s.friends ?? initialFriends), userId])],
            }
          : s,
      );
    }, 2500);
  }, []);

  const cancelFriendRequest = useCallback((userId: string) => {
    setState((s) => ({ ...s, friendRequests: (s.friendRequests ?? []).filter((id) => id !== userId) }));
  }, []);

  const removeFriend = useCallback((userId: string) => {
    setState((s) => ({ ...s, friends: (s.friends ?? initialFriends).filter((id) => id !== userId) }));
  }, []);

  const sendMessage = useCallback((userId: string, text: string) => {
    const msg: Message = { id: `m${Date.now()}`, from: ME, text, at: new Date().toISOString() };
    setState((s) => {
      const convo = s.messages?.[userId] ?? [];
      return { ...s, messages: { ...(s.messages ?? {}), [userId]: [...convo, msg] }, readUpTo: { ...(s.readUpTo ?? {}), [userId]: msg.id } };
    });
    setTimeout(() => {
      setState((s) => {
        const convo = s.messages?.[userId] ?? [];
        const replies = sampleReplies[userId] ?? ['Sounds great!'];
        const mineSoFar = convo.filter((m) => m.from === ME).length;
        const reply: Message = { id: `m${Date.now()}`, from: userId, text: replies[(mineSoFar - 1) % replies.length], at: new Date().toISOString() };
        return { ...s, messages: { ...(s.messages ?? {}), [userId]: [...convo, reply] } };
      });
    }, 1800);
  }, []);

  const markRead = useCallback((userId: string) => {
    setState((s) => {
      const last = s.messages?.[userId]?.at(-1)?.id;
      if (!last || s.readUpTo?.[userId] === last) return s;
      return { ...s, readUpTo: { ...(s.readUpTo ?? {}), [userId]: last } };
    });
  }, []);

  const unreadFrom = useCallback(
    (userId: string) => {
      const convo = state.messages?.[userId] ?? [];
      const seen = state.readUpTo?.[userId];
      const i = seen ? convo.findIndex((m) => m.id === seen) : -1;
      return convo.slice(i + 1).filter((m) => m.from !== ME).length;
    },
    [state.messages, state.readUpTo],
  );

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

  const allGames = useMemo(
    () =>
      state.games.map((g) => {
        // The user's own photo wins, then the game's, then the bundled photo of that dish.
        const photos = state.dishPhotos?.[g.id];
        return { ...g, dishes: g.dishes.map((d) => ({ ...d, photo: photos?.[d.name] ?? d.photo ?? builtInDishPhoto(d.name) })) };
      }),
    [state.games, state.dishPhotos],
  );
  const surveys = useMemo(() => ({ ...sampleSurveys, [ME]: state.survey ?? {} }), [state.survey]);

  const value = useMemo<Store>(
    () => ({
      ...state,
      me: sampleUsers.find((u) => u.id === ME)!,
      users: sampleUsers,
      places: allPlaces,
      routes: allRoutes,
      games: allGames,
      setDishPhoto,
      placePhotos: state.placePhotos ?? {},
      addPlacePhotos,
      removePlacePhoto,
      ready,
      addPlace,
      friends: state.friends ?? initialFriends,
      friendRequests: state.friendRequests ?? [],
      sendFriendRequest,
      cancelFriendRequest,
      removeFriend,
      messages: state.messages ?? {},
      sendMessage,
      markRead,
      unreadFrom,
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
    [state, allPlaces, allRoutes, allGames, setDishPhoto, addPlacePhotos, removePlacePhoto, ready, addPlace, sendFriendRequest, cancelFriendRequest, removeFriend, sendMessage, markRead, unreadFrom, surveys, answerSurvey, rate, toggleFollow, createGame, recordWin, createRoute, toggleSaveRoute, createVote, castVote, closeVote, resetAll],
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
