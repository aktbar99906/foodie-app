import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { PlaceCover } from '@/components/brand';
import { Button, Icon, text } from '@/components/ui';
import { PRICE_LEVELS, priceLabel, PriceLevel } from '@/src/currency';
import { ME } from '@/src/data/sample';
import { googleEnabled, GooglePlace, searchRestaurants, toAppPlace } from '@/src/places/google';
import { useStore } from '@/src/state/AppStore';
import { colors, radius, scoreTier, shadow } from '@/src/theme';

// The questionnaire, one question group per step.
const STEPS = ['Overall rating', 'Location', 'Value for money', 'Details'] as const;

export default function RateScreen() {
  const { places, ratings, rate, addPlace } = useStore();
  // ?place=g:... opens the form on a place picked on the map.
  const { place: startPlace } = useLocalSearchParams<{ place?: string }>();
  const [step, setStep] = useState(0);
  const [query, setQuery] = useState('');
  const [placeId, setPlaceId] = useState<string | null>(startPlace ?? null);
  const [score, setScore] = useState(8);
  const [location, setLocation] = useState(8);
  const [value, setValue] = useState(8);
  const [playground, setPlayground] = useState<boolean | null>(null);
  const [parking, setParking] = useState<boolean | null>(null);
  const [priceLevel, setPriceLevel] = useState<PriceLevel | null>(null);
  const [vegan, setVegan] = useState<boolean | null>(null);
  const [glutenFree, setGlutenFree] = useState<boolean | null>(null);
  const [review, setReview] = useState('');

  // With a Google key, the search finds any restaurant on Google Maps; otherwise the sample places.
  const [found, setFound] = useState<{ q: string; list: GooglePlace[]; error?: string }>({ q: '', list: [] });
  const q = query.trim();
  useEffect(() => {
    if (!googleEnabled || q.length < 3) return;
    let live = true;
    const t = setTimeout(() => {
      searchRestaurants(q, { latitude: 41.015, longitude: 28.999 })
        .then((list) => live && setFound({ q, list }))
        .catch((e: unknown) => {
          console.warn(e);
          if (live) setFound({ q, list: [], error: e instanceof Error ? e.message : String(e) });
        });
    }, 400);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);
  const searching = googleEnabled && q.length >= 3 && found.q !== q;
  const googleResults = found.q === q ? found.list : [];
  const matches = googleEnabled
    ? googleResults.map(toAppPlace)
    : places.filter((p) => `${p.name} ${p.area} ${p.cuisine}`.toLowerCase().includes(query.toLowerCase()));
  const chosen = places.find((p) => p.id === placeId) ?? matches.find((p) => p.id === placeId);

  // Picking a place I already rated fills in my earlier answers, so I can update them.
  const choose = (id: string) => {
    setPlaceId(id);
    const old = ratings.find((r) => r.placeId === id && r.userId === ME);
    if (!old) return;
    setScore(old.score);
    setReview(old.review);
    if (old.details) {
      setLocation(old.details.location);
      setValue(old.details.value);
      setPlayground(old.details.playground);
      setParking(old.details.parking);
      setPriceLevel(old.details.priceLevel);
      setVegan(old.details.vegan ?? null);
      setGlutenFree(old.details.glutenFree ?? null);
    }
  };

  // Opened from a place card ("Rate again"): start from my earlier answers, once.
  const [prefilled, setPrefilled] = useState(false);
  if (startPlace && !prefilled) {
    setPrefilled(true);
    choose(startPlace);
  }

  const detailsDone = playground !== null && parking !== null && priceLevel !== null && vegan !== null && glutenFree !== null;
  const last = step === STEPS.length - 1;

  const save = () => {
    if (!placeId || playground === null || parking === null || priceLevel === null || vegan === null || glutenFree === null) return;
    if (chosen?.googlePlaceId) addPlace(chosen);
    rate(placeId, score, review.trim(), { location, value, playground, parking, priceLevel, vegan, glutenFree });
    router.back();
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.progress}>
        {STEPS.map((s, i) => (
          <View key={s} style={[styles.bar, i <= step && { backgroundColor: colors.accent }]} />
        ))}
      </View>
      <Text style={text.meta}>
        Step {step + 1} of {STEPS.length} · {STEPS[step]}
      </Text>

      {chosen && step > 0 && (
        <Text style={text.title}>
          {chosen.name} <Text style={text.meta}>· {chosen.area}</Text>
        </Text>
      )}

      {step === 0 && (
        <>
          <Text style={styles.label}>Restaurant</Text>
          {chosen ? (
            <View style={styles.chosen}>
              <PlaceCover cuisine={chosen.cuisine} height={48} compact style={{ width: 48, borderRadius: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={text.title}>{chosen.name}</Text>
                <Text style={text.meta}>
                  {chosen.area} · {chosen.cuisine}
                </Text>
              </View>
              <Button label="Change" variant="quiet" onPress={() => setPlaceId(null)} />
            </View>
          ) : (
            <>
              <View style={styles.searchBox}>
                <Icon ios="magnifyingglass" android="search" size={20} color={colors.muted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search restaurants"
                  placeholderTextColor="#78716C"
                  style={styles.searchInput}
                  accessibilityLabel="Search restaurants"
                />
              </View>
              {searching && <Text style={text.meta}>Searching Google Maps…</Text>}
              {!searching && found.q === q && found.error && (
                <Text style={[text.meta, { color: colors.accent }]}>Google search failed: {found.error}</Text>
              )}
              {!searching && found.q === q && !found.error && q.length >= 3 && found.list.length === 0 && (
                <Text style={text.meta}>No restaurants found on Google Maps for “{q}”.</Text>
              )}
              {matches.slice(0, query ? 20 : 6).map((p) => {
                const old = ratings.find((r) => r.placeId === p.id && r.userId === ME);
                return (
                  <Pressable key={p.id} accessibilityRole="button" onPress={() => choose(p.id)} style={styles.result}>
                    <PlaceCover cuisine={p.cuisine} height={44} compact style={{ width: 44, borderRadius: 12 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={text.title}>{p.name}</Text>
                      <Text style={[text.meta, { marginTop: 1 }]}>
                        {p.area} · {p.cuisine}
                      </Text>
                    </View>
                    {old && <Text style={styles.rated}>You gave {old.score}</Text>}
                  </Pressable>
                );
              })}
              {!query && matches.length > 6 && <Text style={text.meta}>Type to find more places.</Text>}
            </>
          )}
          <ScorePicker label="How would you rate it overall?" value={score} onChange={setScore} />
        </>
      )}

      {step === 1 && (
        <ScorePicker label="How good is the location?" hint="Easy to reach, nice area, view." value={location} onChange={setLocation} />
      )}

      {step === 2 && (
        <ScorePicker
          label="Is it worth the money?"
          hint="Cost and performance: what you get for what you pay."
          value={value}
          onChange={setValue}
        />
      )}

      {step === 3 && chosen && (
        <>
          <Choice
            label="Price level"
            options={PRICE_LEVELS.map((l) => ({ label: priceLabel(l, chosen.country), value: l }))}
            value={priceLevel}
            onChange={setPriceLevel}
          />
          <Choice label="Children's playground" options={YES_NO} value={playground} onChange={setPlayground} />
          <Choice label="Parking available" options={YES_NO} value={parking} onChange={setParking} />
          <Choice label="Vegan options" options={YES_NO} value={vegan} onChange={setVegan} />
          <Choice label="Gluten-free options" options={YES_NO} value={glutenFree} onChange={setGlutenFree} />

          <Text style={styles.label}>Short review</Text>
          <TextInput
            value={review}
            onChangeText={setReview}
            placeholder="What should people order?"
            placeholderTextColor="#78716C"
            style={[styles.input, { height: 90, paddingTop: 10, textAlignVertical: 'top' }]}
            multiline
            accessibilityLabel="Short review"
          />
        </>
      )}

      <View style={styles.nav}>
        {step > 0 && <Button label="Back" variant="outline" onPress={() => setStep(step - 1)} style={{ flex: 1 }} />}
        {last ? (
          <Button label="Save rating" onPress={save} disabled={!detailsDone} style={{ flex: 1 }} />
        ) : (
          <Button label="Next" onPress={() => setStep(step + 1)} disabled={!placeId} style={{ flex: 1 }} />
        )}
      </View>
      {last && !detailsDone && <Text style={[text.meta, { textAlign: 'center' }]}>Answer every question above to save.</Text>}
    </ScrollView>
  );
}

const YES_NO = [
  { label: 'Yes', value: true },
  { label: 'No', value: false },
];

function ScorePicker({ label, hint, value, onChange }: { label: string; hint?: string; value: number; onChange: (n: number) => void }) {
  return (
    <>
      <View style={styles.scoreHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{label}</Text>
          {hint && <Text style={text.meta}>{hint}</Text>}
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text style={[styles.big, { color: scoreTier(value).color }]}>{value}</Text>
          <Text style={[styles.bigTier, { color: scoreTier(value).color }]}>{scoreTier(value).label}</Text>
        </View>
      </View>
      <View style={styles.scores}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${n} out of 10`}
            accessibilityState={{ selected: value === n }}
            onPress={() => onChange(n)}
            style={[styles.score, value === n && { backgroundColor: scoreTier(n).color, borderColor: scoreTier(n).color }]}>
            <Text style={{ fontWeight: '700', color: value === n ? '#FFFFFF' : colors.text }}>{n}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

function Choice<T>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { label: string; value: T }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.scores}>
        {options.map((o) => (
          <Pressable
            key={o.label}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${o.label}`}
            accessibilityState={{ selected: value === o.value }}
            onPress={() => onChange(o.value)}
            style={[styles.option, value === o.value && styles.on]}>
            <Text style={{ fontWeight: '700', fontSize: 16, color: value === o.value ? '#FFFFFF' : colors.text }}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
  progress: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.border },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 6 },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.text,
  },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  rated: { fontSize: 12, fontWeight: '800', color: colors.accent },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    ...shadow.card,
  },
  searchInput: { flex: 1, height: '100%', fontSize: 15, color: colors.text, outlineWidth: 0 } as object,
  scoreHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  big: { fontSize: 38, fontWeight: '900', lineHeight: 42 },
  bigTier: { fontSize: 12, fontWeight: '800' },
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  scores: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  score: {
    width: 48,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  option: {
    minWidth: 72,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: colors.accent, borderColor: colors.accent },
  nav: { flexDirection: 'row', gap: 10, marginTop: 12 },
});
