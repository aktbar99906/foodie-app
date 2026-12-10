import { builtInDishPhoto } from '@/src/data/dishPhotos';
import { GUIDE, guidePlaces, guideRoutes } from '@/src/data/guideRoutes';
import type { Answer, SurveyAnswers } from '@/src/survey/questions';
import { sampleSurveys } from '@/src/survey/samples';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import * as cloud from '../backend/cloud';
import { cloudEnabled } from '../backend/client';
import { useAuth } from './AuthStore';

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

// Two modes (see src/backend/client.ts):
// - Supabase: data is shared between everyone. Changes show at once, are saved to the server
//   in the background, and the screen reloads from the server if a save fails.
// - Local demo: sample users and data, everything saved only on this device.
const STORAGE_KEY = 'foodie-app/state/v1';
// Supabase mode keeps only "which messages have I seen" on the device.
const READ_KEY = (uid: string) => `foodie-app/read/${uid}`;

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

export type Message = cloud.Message;
export type PlacePhoto = cloud.PlacePhoto;

type Store = Saved & {
  me: User;
  users: User[];
  places: Place[];
  ready: boolean;
  cloud: boolean; // true when data is shared through Supabase
  syncError: string; // last failed save, shown as a small banner; empty when all is well
  reload: () => void;
  addPlace: (place: Place) => void;
  setDishPhoto: (gameId: string, dishName: string, photo: string | undefined) => void;
  placePhotos: Record<string, PlacePhoto[]>;
  addPlacePhotos: (placeId: string, uris: string[]) => void;
  removePlacePhoto: (placeId: string, photoId: string) => void;
  friends: string[];
  friendRequests: string[];
  incomingRequests: string[]; // people who asked to be my friend (Supabase mode)
  acceptFriendRequest: (userId: string) => void;
  declineFriendRequest: (userId: string) => void;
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

// Built-in content that every account sees in Supabase mode, next to what users made.
const builtInGames: Game[] = initialGames.filter((g) => g.creatorId === ME).map((g) => ({ ...g, creatorId: GUIDE }));

const placesById = (list: Place[], ids: string[]) => list.filter((p) => ids.includes(p.id));

// Runs a server save in the background. If it fails, says so and shows the server's truth again.
function backgroundSaver(uid: string | null, fail: (message: string) => void) {
  return (save: (me: string) => Promise<unknown>) => {
    if (uid) save(uid).catch((e: Error) => fail(`Could not save: ${e.message}`));
  };
}

const emptyCloud: Saved = { ratings: [], follows: [], games: [], results: {}, routes: [], savedRoutes: [], votes: [] };

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  // A new store for each signed-in Supabase user, so nothing of the last account stays on screen.
  const uid = cloudEnabled ? (user?.id ?? null) : null;
  return (
    <StoreForUser key={uid ?? 'none'} uid={uid}>
      {children}
    </StoreForUser>
  );
}

function StoreForUser({ uid, children }: { uid: string | null; children: ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<Saved>(cloudEnabled ? emptyCloud : defaults);
  const [ready, setReady] = useState(false);
  const [profiles, setProfiles] = useState<User[]>([]);
  const [otherSurveys, setOtherSurveys] = useState<Record<string, SurveyAnswers>>({});
  const [incomingRequests, setIncomingRequests] = useState<string[]>([]);
  const [syncError, setSyncError] = useState('');
  const placesRef = useRef<Place[]>([]);
  // The latest state, for actions that must know it right away (a setState updater runs later).
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // ---------------------------------------------------------------- loading
  // Asking for a reload bumps this number; the effect below then loads everything again.
  const [loadTick, setLoadTick] = useState(0);
  const reload = useCallback(() => setLoadTick((t) => t + 1), []);
  const fail = useCallback((message: string) => {
    setSyncError(message);
    setLoadTick((t) => t + 1);
  }, []);

  // Local demo: load what this device saved.
  useEffect(() => {
    if (cloudEnabled) return;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setState(migrate(JSON.parse(raw)));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!cloudEnabled && ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  // Supabase: load after sign-in, and again whenever reload() is called.
  useEffect(() => {
    if (!cloudEnabled || !uid) return;
    let live = true;
    Promise.all([cloud.loadAll(uid), AsyncStorage.getItem(READ_KEY(uid)).catch(() => null)])
      .then(([d, read]) => {
        if (!live) return;
        setProfiles(d.profiles);
        setOtherSurveys(d.surveys);
        setIncomingRequests(d.incomingRequests);
        setState((s) => ({
          ratings: d.ratings,
          follows: d.follows,
          games: [...d.games, ...builtInGames],
          results: d.results,
          routes: d.routes,
          savedRoutes: d.savedRoutes,
          votes: d.votes,
          extraPlaces: d.places,
          survey: d.surveys[uid] ?? {},
          dishPhotos: d.dishPhotos,
          placePhotos: d.placePhotos,
          friends: d.friends,
          friendRequests: d.friendRequests,
          messages: d.messages,
          readUpTo: s.readUpTo ?? (read ? JSON.parse(read) : {}),
        }));
        setSyncError('');
      })
      .catch((e: Error) => live && setSyncError(`Could not load from the server: ${e.message}`))
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [uid, loadTick]);

  // Supabase: live changes, and a fresh load when the app comes back to the front.
  useEffect(() => {
    if (!cloudEnabled || !uid) return;
    const stop = cloud.subscribe(uid, {
      message: (m, other) =>
        setState((s) => {
          const convo = s.messages?.[other] ?? [];
          if (convo.some((x) => x.id === m.id)) return s;
          return { ...s, messages: { ...(s.messages ?? {}), [other]: [...convo, m] } };
        }),
      friends: () =>
        cloud
          .loadFriendships(uid)
          .then((f) => {
            setIncomingRequests(f.incomingRequests);
            setState((s) => ({ ...s, friends: f.friends, friendRequests: f.friendRequests }));
          })
          .catch(() => {}),
      votes: () =>
        cloud
          .loadVotes()
          .then((votes) => setState((s) => ({ ...s, votes })))
          .catch(() => {}),
    });
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') reload();
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [uid, reload]);

  useEffect(() => {
    if (uid && state.readUpTo) AsyncStorage.setItem(READ_KEY(uid), JSON.stringify(state.readUpTo)).catch(() => {});
  }, [uid, state.readUpTo]);

  // Run a server save in the background. If it fails, say so and show the server's truth again.
  const sync = useMemo(() => backgroundSaver(uid, fail), [uid, fail]);

  const me = uid ?? ME;

  // ---------------------------------------------------------------- actions
  const rate = useCallback(
    (placeId: string, score: number, review: string, details: RatingDetails) => {
      const rating: Rating = {
        id: cloudEnabled ? cloud.newId() : `r${Date.now()}`,
        placeId,
        userId: me,
        score,
        review,
        createdAt: new Date().toISOString().slice(0, 10),
        details,
      };
      setState((s) => ({ ...s, ratings: [rating, ...s.ratings.filter((r) => !(r.placeId === placeId && r.userId === me))] }));
      sync(async () => {
        await cloud.ensurePlaces(placesById(placesRef.current, [placeId]));
        await cloud.saveRating(rating);
      });
    },
    [me, sync],
  );

  const addPlace = useCallback((place: Place) => {
    setState((s) => {
      const extra = s.extraPlaces ?? [];
      if (extra.some((p) => p.id === place.id)) return s;
      return { ...s, extraPlaces: [...extra, place] };
    });
  }, []);

  const setDishPhoto = useCallback(
    (gameId: string, dishName: string, photo: string | undefined) => {
      const put = (url: string | undefined) =>
        setState((s) => {
          const forGame = { ...(s.dishPhotos?.[gameId] ?? {}) };
          if (url) forGame[dishName] = url;
          else delete forGame[dishName];
          return { ...s, dishPhotos: { ...(s.dishPhotos ?? {}), [gameId]: forGame } };
        });
      put(photo);
      sync(async (uid) => {
        const url = photo ? await cloud.uploadPhoto(uid, 'dishes', photo) : undefined;
        await cloud.setDishPhoto(uid, gameId, dishName, url);
        if (url) put(url);
      });
    },
    [sync],
  );

  const addPlacePhotos = useCallback(
    (placeId: string, uris: string[]) => {
      const now = Date.now();
      const added: PlacePhoto[] = uris
        .map((uri, i) => ({ id: cloudEnabled ? cloud.newId() : `ph${now}-${i}`, uri, by: me, at: new Date(now + i).toISOString() }))
        .reverse();
      setState((s) => ({
        ...s,
        placePhotos: { ...(s.placePhotos ?? {}), [placeId]: [...added, ...(s.placePhotos?.[placeId] ?? [])] },
      }));
      sync(async (uid) => {
        await cloud.ensurePlaces(placesById(placesRef.current, [placeId]));
        const uploaded = await Promise.all(added.map(async (p) => ({ ...p, uri: await cloud.uploadPhoto(uid, 'places', p.uri) })));
        await cloud.addPlacePhotos(uid, placeId, uploaded);
        const byId = new Map(uploaded.map((p) => [p.id, p.uri]));
        setState((s) => ({
          ...s,
          placePhotos: { ...(s.placePhotos ?? {}), [placeId]: (s.placePhotos?.[placeId] ?? []).map((p) => ({ ...p, uri: byId.get(p.id) ?? p.uri })) },
        }));
      });
    },
    [me, sync],
  );

  const removePlacePhoto = useCallback(
    (placeId: string, photoId: string) => {
      const removed = stateRef.current.placePhotos?.[placeId]?.find((p) => p.id === photoId);
      setState((s) => ({
        ...s,
        placePhotos: { ...(s.placePhotos ?? {}), [placeId]: (s.placePhotos?.[placeId] ?? []).filter((p) => p.id !== photoId) },
      }));
      sync(async () => {
        await cloud.removePlacePhoto(photoId);
        if (removed) await cloud.deletePhotoFile(removed.uri).catch(() => {});
      });
    },
    [sync],
  );

  const answerSurvey = useCallback(
    (questionId: string, answer: Answer | undefined) => {
      const { [questionId]: _old, ...rest } = stateRef.current.survey ?? {};
      const next: SurveyAnswers = answer === undefined ? rest : { ...rest, [questionId]: answer };
      stateRef.current = { ...stateRef.current, survey: next }; // quick answers in a row build on each other
      setState((s) => ({ ...s, survey: next }));
      sync((uid) => cloud.saveSurvey(uid, next));
    },
    [sync],
  );

  // Local demo: the sample users accept a request and answer a message after a short delay,
  // so the flow can be tried. Supabase: real people answer from their own phones.
  const sendFriendRequest = useCallback(
    (userId: string) => {
      setState((s) => ({ ...s, friendRequests: [...new Set([...(s.friendRequests ?? []), userId])] }));
      if (cloudEnabled) {
        sync((uid) => cloud.requestFriend(uid, userId));
        return;
      }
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
    },
    [sync],
  );

  const acceptFriendRequest = useCallback(
    (userId: string) => {
      setIncomingRequests((l) => l.filter((id) => id !== userId));
      setState((s) => ({ ...s, friends: [...new Set([...(s.friends ?? []), userId])] }));
      sync((uid) => cloud.acceptFriend(uid, userId));
    },
    [sync],
  );

  const declineFriendRequest = useCallback(
    (userId: string) => {
      setIncomingRequests((l) => l.filter((id) => id !== userId));
      sync((uid) => cloud.removeFriendship(uid, userId));
    },
    [sync],
  );

  const cancelFriendRequest = useCallback(
    (userId: string) => {
      setState((s) => ({ ...s, friendRequests: (s.friendRequests ?? []).filter((id) => id !== userId) }));
      sync((uid) => cloud.removeFriendship(uid, userId));
    },
    [sync],
  );

  const removeFriend = useCallback(
    (userId: string) => {
      setState((s) => ({ ...s, friends: (s.friends ?? initialFriends).filter((id) => id !== userId) }));
      sync((uid) => cloud.removeFriendship(uid, userId));
    },
    [sync],
  );

  const sendMessage = useCallback(
    (userId: string, text: string) => {
      const msg: Message = { id: cloudEnabled ? cloud.newId() : `m${Date.now()}`, from: me, text, at: new Date().toISOString() };
      setState((s) => {
        const convo = s.messages?.[userId] ?? [];
        return { ...s, messages: { ...(s.messages ?? {}), [userId]: [...convo, msg] }, readUpTo: { ...(s.readUpTo ?? {}), [userId]: msg.id } };
      });
      if (cloudEnabled) {
        sync((uid) => cloud.sendMessage(uid, userId, msg));
        return;
      }
      setTimeout(() => {
        setState((s) => {
          const convo = s.messages?.[userId] ?? [];
          const replies = sampleReplies[userId] ?? ['Sounds great!'];
          const mineSoFar = convo.filter((m) => m.from === ME).length;
          const reply: Message = { id: `m${Date.now()}`, from: userId, text: replies[(mineSoFar - 1) % replies.length], at: new Date().toISOString() };
          return { ...s, messages: { ...(s.messages ?? {}), [userId]: [...convo, reply] } };
        });
      }, 1800);
    },
    [me, sync],
  );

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
      return convo.slice(i + 1).filter((m) => m.from !== me).length;
    },
    [state.messages, state.readUpTo, me],
  );

  const toggleFollow = useCallback(
    (userId: string) => {
      const on = !stateRef.current.follows.includes(userId);
      setState((s) => ({ ...s, follows: on ? [...new Set([...s.follows, userId])] : s.follows.filter((id) => id !== userId) }));
      sync((uid) => cloud.setFollow(uid, userId, on));
    },
    [sync],
  );

  const createGame = useCallback(
    (title: string, dishes: Dish[]) => {
      const game: Game = { id: cloudEnabled ? cloud.newId() : `g${Date.now()}`, title, creatorId: me, dishes };
      setState((s) => ({ ...s, games: [game, ...s.games] }));
      sync(async (uid) => {
        const uploaded = await Promise.all(
          dishes.map(async (d) => (d.photo ? { ...d, photo: await cloud.uploadPhoto(uid, 'dishes', d.photo) } : d)),
        );
        await cloud.saveGame({ ...game, dishes: uploaded });
        setState((s) => ({ ...s, games: s.games.map((g) => (g.id === game.id ? { ...g, dishes: uploaded } : g)) }));
      });
      return game;
    },
    [me, sync],
  );

  const recordWin = useCallback(
    (gameId: string, dishName: string) => {
      setState((s) => {
        const forGame = { ...(s.results[gameId] ?? {}) };
        forGame[dishName] = (forGame[dishName] ?? 0) + 1;
        return { ...s, results: { ...s.results, [gameId]: forGame } };
      });
      sync(() => cloud.recordWin(gameId, dishName));
    },
    [sync],
  );

  const createRoute = useCallback(
    (title: string, placeIds: string[], note: string) => {
      const route: Route = { id: cloudEnabled ? cloud.newId() : `rt${Date.now()}`, title, creatorId: me, placeIds, note };
      setState((s) => ({ ...s, routes: [route, ...s.routes] }));
      sync(async () => {
        await cloud.ensurePlaces(placesById(placesRef.current, placeIds));
        await cloud.saveRoute(route);
      });
      return route;
    },
    [me, sync],
  );

  const toggleSaveRoute = useCallback(
    (routeId: string) => {
      const on = !stateRef.current.savedRoutes.includes(routeId);
      setState((s) => ({
        ...s,
        savedRoutes: on ? [...new Set([...s.savedRoutes, routeId])] : s.savedRoutes.filter((id) => id !== routeId),
      }));
      sync((uid) => cloud.setSavedRoute(uid, routeId, on));
    },
    [sync],
  );

  const createVote = useCallback(
    (title: string, placeIds: string[], friendIds: string[]) => {
      // Local demo only: friends who rated one of the options vote for their favourite at once.
      const demoVotes: Record<string, string> = {};
      if (!cloudEnabled) {
        for (const id of friendIds) {
          const theirs = stateRef.current.ratings
            .filter((r) => r.userId === id && placeIds.includes(r.placeId))
            .sort((a, b) => b.score - a.score);
          if (theirs[0]) demoVotes[id] = theirs[0].placeId;
        }
      }
      const vote: GroupVote = {
        id: cloudEnabled ? cloud.newId() : `v${Date.now()}`,
        title,
        creatorId: me,
        placeIds,
        memberIds: [me, ...friendIds],
        votes: demoVotes,
        closed: false,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((s) => ({ ...s, votes: [vote, ...s.votes] }));
      sync(async () => {
        await cloud.ensurePlaces(placesById(placesRef.current, placeIds));
        await cloud.saveVote(vote);
      });
      return vote;
    },
    [me, sync],
  );

  const castVote = useCallback(
    (voteId: string, placeId: string) => {
      setState((s) => ({
        ...s,
        votes: s.votes.map((v) => (v.id === voteId && !v.closed ? { ...v, votes: { ...v.votes, [me]: placeId } } : v)),
      }));
      sync((uid) => cloud.castVote(uid, voteId, placeId));
    },
    [me, sync],
  );

  const closeVote = useCallback(
    (voteId: string) => {
      setState((s) => ({ ...s, votes: s.votes.map((v) => (v.id === voteId ? { ...v, closed: true } : v)) }));
      sync(() => cloud.closeVote(voteId));
    },
    [sync],
  );

  // Local demo only (the button is hidden in Supabase mode).
  const resetAll = useCallback(() => {
    if (!cloudEnabled) setState(defaults);
  }, []);

  // ---------------------------------------------------------------- what the screens see
  // Supabase mode: guide places plus every place someone rated (the made-up sample places are left out).
  const allPlaces = useMemo(() => {
    const base = cloudEnabled ? guidePlaces : [...samplePlaces, ...guidePlaces];
    const ids = new Set(base.map((p) => p.id));
    return [...base, ...(state.extraPlaces ?? []).filter((p) => !ids.has(p.id))];
  }, [state.extraPlaces]);
  useEffect(() => {
    placesRef.current = allPlaces;
  }, [allPlaces]);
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
  const surveys = useMemo(
    () => (cloudEnabled ? { ...otherSurveys, [me]: state.survey ?? {} } : { ...sampleSurveys, [ME]: state.survey ?? {} }),
    [otherSurveys, state.survey, me],
  );
  const users = cloudEnabled ? profiles : sampleUsers;
  const meUser = useMemo<User>(() => {
    if (!cloudEnabled) return sampleUsers.find((u) => u.id === ME)!;
    const mine = profiles.find((u) => u.id === me);
    const name = [user?.name, user?.surname].filter(Boolean).join(' ');
    return mine ?? { id: me, name: name || 'Me', handle: '', city: '', bio: '', color: '#D2402B' };
  }, [profiles, me, user]);

  const value = useMemo<Store>(
    () => ({
      ...state,
      me: meUser,
      users,
      places: allPlaces,
      routes: allRoutes,
      games: allGames,
      cloud: cloudEnabled,
      syncError,
      reload,
      setDishPhoto,
      placePhotos: state.placePhotos ?? {},
      addPlacePhotos,
      removePlacePhoto,
      ready,
      addPlace,
      friends: state.friends ?? (cloudEnabled ? [] : initialFriends),
      friendRequests: state.friendRequests ?? [],
      incomingRequests,
      acceptFriendRequest,
      declineFriendRequest,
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
    [state, meUser, users, allPlaces, allRoutes, allGames, syncError, reload, setDishPhoto, addPlacePhotos, removePlacePhoto, ready, addPlace, incomingRequests, acceptFriendRequest, declineFriendRequest, sendFriendRequest, cancelFriendRequest, removeFriend, sendMessage, markRead, unreadFrom, surveys, answerSurvey, rate, toggleFollow, createGame, recordWin, createRoute, toggleSaveRoute, createVote, castVote, closeVote, resetAll],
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

// The signed-in person's user id (the sample user "u0" in the local demo).
export const useMyId = () => useStore().me.id;
