// Reads and writes the app's shared data in Supabase (see supabase/migrations/0001_init.sql).
// The rows are turned into the same shapes the screens already use (src/data/sample.ts).
import * as Crypto from 'expo-crypto';

import type { Dish, Game, GroupVote, Place, Rating, RatingDetails, Route, User } from '../data/sample';
import type { SurveyAnswers } from '../survey/questions';
import { supabase } from './client';

export type Message = { id: string; from: string; text: string; at: string };
export type PlacePhoto = { id: string; uri: string; by: string; at: string };

export type CloudData = {
  profiles: User[];
  surveys: Record<string, SurveyAnswers>;
  places: Place[];
  ratings: Rating[];
  follows: string[];
  friends: string[];
  friendRequests: string[]; // sent by me, not answered yet
  incomingRequests: string[]; // sent to me, not answered yet
  messages: Record<string, Message[]>;
  games: Game[];
  results: Record<string, Record<string, number>>;
  dishPhotos: Record<string, Record<string, string>>;
  routes: Route[];
  savedRoutes: string[];
  votes: GroupVote[];
  placePhotos: Record<string, PlacePhoto[]>;
};

const sb = () => {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
};

// Throw on any database error, so the store can undo what it showed early.
function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export const newId = () => Crypto.randomUUID();

type ProfileRow = { id: string; name: string; surname: string; handle: string; city: string; bio: string; color: string; survey: SurveyAnswers | null };
type PlaceRow = { id: string; name: string; area: string; cuisine: string; country: string; latitude: number; longitude: number; google_place_id: string | null };
type RatingRow = { id: string; place_id: string; user_id: string; score: number; review: string; details: RatingDetails | null; created_at: string };
type MessageRow = { id: string; sender_id: string; recipient_id: string; text: string; created_at: string };
type FriendRow = { requester_id: string; addressee_id: string; status: 'pending' | 'accepted' };
type GameRow = { id: string; title: string; creator_id: string; dishes: Dish[] };
type RouteRow = { id: string; title: string; creator_id: string; place_ids: string[]; note: string; tips: string[] | null };
type VoteRow = { id: string; title: string; creator_id: string; place_ids: string[]; member_ids: string[]; closed: boolean; created_at: string };
type BallotRow = { vote_id: string; user_id: string; place_id: string };
type PhotoRow = { id: string; place_id: string; user_id: string; url: string; created_at: string };

const toUser = (p: ProfileRow): User => ({
  id: p.id,
  name: [p.name, p.surname].filter(Boolean).join(' ') || p.handle,
  handle: p.handle,
  city: p.city,
  bio: p.bio,
  color: p.color,
});

const toPlace = (p: PlaceRow): Place => ({
  id: p.id,
  name: p.name,
  area: p.area,
  cuisine: p.cuisine,
  country: p.country,
  latitude: p.latitude,
  longitude: p.longitude,
  ...(p.google_place_id ? { googlePlaceId: p.google_place_id } : {}),
});

const toRating = (r: RatingRow): Rating => ({
  id: r.id,
  placeId: r.place_id,
  userId: r.user_id,
  score: r.score,
  review: r.review,
  createdAt: r.created_at.slice(0, 10),
  ...(r.details ? { details: r.details } : {}),
});

export const toMessage = (m: MessageRow): Message => ({ id: m.id, from: m.sender_id, text: m.text, at: m.created_at });

function groupMessages(rows: MessageRow[], me: string) {
  const out: Record<string, Message[]> = {};
  for (const m of rows) {
    const other = m.sender_id === me ? m.recipient_id : m.sender_id;
    (out[other] ??= []).push(toMessage(m));
  }
  return out;
}

function splitFriendships(rows: FriendRow[], me: string) {
  const friends: string[] = [];
  const friendRequests: string[] = [];
  const incomingRequests: string[] = [];
  for (const f of rows) {
    const other = f.requester_id === me ? f.addressee_id : f.requester_id;
    if (f.status === 'accepted') friends.push(other);
    else if (f.requester_id === me) friendRequests.push(other);
    else incomingRequests.push(other);
  }
  return { friends, friendRequests, incomingRequests };
}

function toVotes(rows: VoteRow[], ballots: BallotRow[]): GroupVote[] {
  return rows.map((v) => ({
    id: v.id,
    title: v.title,
    creatorId: v.creator_id,
    placeIds: v.place_ids,
    memberIds: v.member_ids,
    closed: v.closed,
    createdAt: v.created_at.slice(0, 10),
    votes: Object.fromEntries(ballots.filter((b) => b.vote_id === v.id).map((b) => [b.user_id, b.place_id])),
  }));
}

// ------------------------------------------------------------------ reading

export async function loadFriendships(me: string) {
  return splitFriendships(check(await sb().from('friendships').select('requester_id, addressee_id, status')) as FriendRow[], me);
}

export async function loadMessages(me: string) {
  const rows = check(await sb().from('messages').select('id, sender_id, recipient_id, text, created_at').order('created_at').limit(5000));
  return groupMessages(rows as MessageRow[], me);
}

export async function loadVotes() {
  const [votes, ballots] = await Promise.all([
    sb().from('votes').select('id, title, creator_id, place_ids, member_ids, closed, created_at').order('created_at', { ascending: false }),
    sb().from('vote_ballots').select('vote_id, user_id, place_id'),
  ]);
  return toVotes(check(votes) as VoteRow[], check(ballots) as BallotRow[]);
}

// Everything the app shows, in one go. Fine for the first thousands of users;
// later the map and lists should load only what is on screen.
export async function loadAll(me: string): Promise<CloudData> {
  const c = sb();
  const [profiles, places, ratings, follows, friendships, messages, games, results, dishPhotos, routes, saved, votes, photos] = await Promise.all([
    c.from('profiles').select('id, name, surname, handle, city, bio, color, survey'),
    c.from('places').select('id, name, area, cuisine, country, latitude, longitude, google_place_id'),
    c.from('ratings').select('id, place_id, user_id, score, review, details, created_at').order('created_at', { ascending: false }),
    c.from('follows').select('followee_id').eq('follower_id', me),
    loadFriendships(me),
    loadMessages(me),
    c.from('games').select('id, title, creator_id, dishes').order('created_at', { ascending: false }),
    c.from('game_results').select('game_id, dish_name, wins'),
    c.from('dish_photos').select('game_id, dish_name, url'),
    c.from('routes').select('id, title, creator_id, place_ids, note, tips').order('created_at', { ascending: false }),
    c.from('saved_routes').select('route_id'),
    loadVotes(),
    c.from('place_photos').select('id, place_id, user_id, url, created_at').order('created_at', { ascending: false }),
  ]);

  const profileRows = check(profiles) as ProfileRow[];
  const resultMap: CloudData['results'] = {};
  for (const r of check(results) as { game_id: string; dish_name: string; wins: number }[]) {
    (resultMap[r.game_id] ??= {})[r.dish_name] = r.wins;
  }
  const dishMap: CloudData['dishPhotos'] = {};
  for (const d of check(dishPhotos) as { game_id: string; dish_name: string; url: string }[]) {
    (dishMap[d.game_id] ??= {})[d.dish_name] = d.url;
  }
  const photoMap: CloudData['placePhotos'] = {};
  for (const p of check(photos) as PhotoRow[]) {
    (photoMap[p.place_id] ??= []).push({ id: p.id, uri: p.url, by: p.user_id, at: p.created_at });
  }

  return {
    profiles: profileRows.map(toUser),
    surveys: Object.fromEntries(profileRows.map((p) => [p.id, p.survey ?? {}])),
    places: (check(places) as PlaceRow[]).map(toPlace),
    ratings: (check(ratings) as RatingRow[]).map(toRating),
    follows: (check(follows) as { followee_id: string }[]).map((f) => f.followee_id),
    ...friendships,
    messages,
    games: (check(games) as GameRow[]).map((g) => ({ id: g.id, title: g.title, creatorId: g.creator_id, dishes: g.dishes })),
    results: resultMap,
    dishPhotos: dishMap,
    routes: (check(routes) as RouteRow[]).map((r) => ({
      id: r.id,
      title: r.title,
      creatorId: r.creator_id,
      placeIds: r.place_ids,
      note: r.note,
      ...(r.tips ? { tips: r.tips } : {}),
    })),
    savedRoutes: (check(saved) as { route_id: string }[]).map((s) => s.route_id),
    votes,
    placePhotos: photoMap,
  };
}

// ------------------------------------------------------------------ photos

function base64ToBytes(b64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let buf = 0;
  let bits = 0;
  let i = 0;
  for (const ch of clean) {
    buf = (buf << 6) | chars.indexOf(ch);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[i++] = (buf >> bits) & 0xff;
    }
  }
  return out.subarray(0, i);
}

// Puts a picked photo (a data: URI, or a file on the phone) into the "photos" bucket,
// in the person's own folder, and returns its public web address.
// Addresses that are already on the web (http...) are kept as they are.
export async function uploadPhoto(me: string, folder: 'dishes' | 'places', uri: string): Promise<string> {
  if (/^https?:/.test(uri)) return uri;
  let body: Uint8Array | ArrayBuffer;
  let type = 'image/jpeg';
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(uri);
  if (m) {
    type = m[1] || type;
    body = m[2] ? base64ToBytes(m[3]) : new TextEncoder().encode(decodeURIComponent(m[3]));
  } else {
    body = await (await fetch(uri)).arrayBuffer();
  }
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${me}/${folder}/${newId()}.${ext}`;
  check(await sb().storage.from('photos').upload(path, body, { contentType: type, upsert: false }));
  return sb().storage.from('photos').getPublicUrl(path).data.publicUrl;
}

// The bucket path inside a public URL from uploadPhoto, if it is one of ours.
function pathOf(url: string) {
  const i = url.indexOf('/storage/v1/object/public/photos/');
  return i >= 0 ? decodeURIComponent(url.slice(i + '/storage/v1/object/public/photos/'.length)) : null;
}

export async function deletePhotoFile(url: string) {
  const path = pathOf(url);
  if (path) await sb().storage.from('photos').remove([path]);
}

// ------------------------------------------------------------------ writing

// A place must be in the database before anyone rates it, adds photos, or puts it in a route or vote.
export async function ensurePlaces(list: Place[]) {
  if (!list.length) return;
  const rows = list.map((p) => ({
    id: p.id,
    name: p.name,
    area: p.area,
    cuisine: p.cuisine,
    country: p.country,
    latitude: p.latitude,
    longitude: p.longitude,
    google_place_id: p.googlePlaceId ?? null,
  }));
  check(await sb().from('places').upsert(rows, { onConflict: 'id', ignoreDuplicates: true }));
}

export async function saveRating(r: Rating) {
  check(
    await sb()
      .from('ratings')
      .upsert(
        { id: r.id, place_id: r.placeId, user_id: r.userId, score: r.score, review: r.review, details: r.details ?? null, created_at: new Date().toISOString() },
        { onConflict: 'user_id,place_id' },
      ),
  );
}

export async function saveSurvey(me: string, survey: SurveyAnswers) {
  check(await sb().from('profiles').update({ survey }).eq('id', me));
}

export async function setFollow(me: string, userId: string, on: boolean) {
  if (on) check(await sb().from('follows').insert({ follower_id: me, followee_id: userId }));
  else check(await sb().from('follows').delete().eq('follower_id', me).eq('followee_id', userId));
}

export async function requestFriend(me: string, userId: string) {
  check(await sb().from('friendships').insert({ requester_id: me, addressee_id: userId }));
}

export async function acceptFriend(me: string, userId: string) {
  check(await sb().from('friendships').update({ status: 'accepted' }).eq('requester_id', userId).eq('addressee_id', me));
}

// Cancel a request, decline one, or unfriend: the row is gone either way.
export async function removeFriendship(me: string, userId: string) {
  check(
    await sb()
      .from('friendships')
      .delete()
      .or(`and(requester_id.eq.${me},addressee_id.eq.${userId}),and(requester_id.eq.${userId},addressee_id.eq.${me})`),
  );
}

export async function sendMessage(me: string, to: string, msg: Message) {
  check(await sb().from('messages').insert({ id: msg.id, sender_id: me, recipient_id: to, text: msg.text }));
}

export async function saveGame(g: Game) {
  check(await sb().from('games').insert({ id: g.id, title: g.title, creator_id: g.creatorId, dishes: g.dishes }));
}

export async function recordWin(gameId: string, dishName: string) {
  check(await sb().rpc('record_win', { p_game_id: gameId, p_dish_name: dishName }));
}

export async function setDishPhoto(me: string, gameId: string, dishName: string, url: string | undefined) {
  if (url) check(await sb().from('dish_photos').upsert({ user_id: me, game_id: gameId, dish_name: dishName, url }));
  else check(await sb().from('dish_photos').delete().eq('user_id', me).eq('game_id', gameId).eq('dish_name', dishName));
}

export async function addPlacePhotos(me: string, placeId: string, photos: PlacePhoto[]) {
  check(await sb().from('place_photos').insert(photos.map((p) => ({ id: p.id, place_id: placeId, user_id: me, url: p.uri }))));
}

export async function removePlacePhoto(photoId: string) {
  check(await sb().from('place_photos').delete().eq('id', photoId));
}

export async function saveRoute(r: Route) {
  check(
    await sb()
      .from('routes')
      .insert({ id: r.id, title: r.title, creator_id: r.creatorId, place_ids: r.placeIds, note: r.note, tips: r.tips ?? null }),
  );
}

export async function setSavedRoute(me: string, routeId: string, on: boolean) {
  if (on) check(await sb().from('saved_routes').insert({ user_id: me, route_id: routeId }));
  else check(await sb().from('saved_routes').delete().eq('user_id', me).eq('route_id', routeId));
}

export async function saveVote(v: GroupVote) {
  check(
    await sb()
      .from('votes')
      .insert({ id: v.id, title: v.title, creator_id: v.creatorId, place_ids: v.placeIds, member_ids: v.memberIds }),
  );
}

export async function castVote(me: string, voteId: string, placeId: string) {
  check(await sb().from('vote_ballots').upsert({ vote_id: voteId, user_id: me, place_id: placeId }));
}

export async function closeVote(voteId: string) {
  check(await sb().from('votes').update({ closed: true }).eq('id', voteId));
}

// Live updates: new messages, friend requests and vote changes for this person.
export function subscribe(me: string, on: { message: (m: Message, other: string) => void; friends: () => void; votes: () => void }) {
  const channel = sb()
    .channel(`user-${me}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient_id=eq.${me}` }, (p) => {
      const row = p.new as MessageRow;
      on.message(toMessage(row), row.sender_id);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, () => on.friends())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, () => on.votes())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'vote_ballots' }, () => on.votes())
    .subscribe();
  return () => {
    sb().removeChannel(channel);
  };
}
