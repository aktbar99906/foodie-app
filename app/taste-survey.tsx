import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, text } from '@/components/ui';
import { useStore } from '@/src/state/AppStore';
import { Answer, CUISINE_LEVELS, isAnswered, Option, progress, Question, SECTIONS } from '@/src/survey/questions';
import { colors, radius } from '@/src/theme';

// The taste survey, one section per page. Every answer saves right away, so people can stop
// and continue later from Profile.
export default function TasteSurveyScreen() {
  const { section: startAt } = useLocalSearchParams<{ section?: string }>();
  const { surveys, answerSurvey, me } = useStore();
  const answers = surveys[me.id] ?? {};
  const firstOpen = Math.max(
    0,
    SECTIONS.findIndex((s) => s.questions.some((q) => !isAnswered(answers[q.id]))),
  );
  const [index, setIndex] = useState(startAt ? Math.max(0, SECTIONS.findIndex((s) => s.id === startAt)) : firstOpen);
  const section = SECTIONS[index];
  const p = progress(answers);
  const last = index === SECTIONS.length - 1;
  const set = (q: Question) => (a: Answer | undefined) => answerSurvey(q.id, a);

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Taste survey' }} />
      <View style={{ gap: 6 }}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${p.percent}%` }]} />
        </View>
        <Text style={text.meta}>
          Section {index + 1} of {SECTIONS.length} · {p.percent}% done · saves as you go
        </Text>
      </View>
      <View style={styles.sections}>
        {SECTIONS.map((s, i) => {
          const done = s.questions.every((q) => isAnswered(answers[q.id]));
          return (
            <Pressable
              key={s.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === index }}
              onPress={() => setIndex(i)}
              style={[styles.dot, i === index && styles.dotOn, done && i !== index && styles.dotDone]}>
              <Text style={[styles.dotText, (i === index || done) && { color: '#FFFFFF' }]}>{done ? '✓' : i + 1}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.title}>{section.title}</Text>
      <Text style={text.meta}>{section.intro}</Text>

      {section.questions.map((q) => (
        <QuestionView key={q.id} q={q} value={answers[q.id]} onChange={set(q)} />
      ))}

      <View style={styles.nav}>
        {index > 0 && <Button label="Back" variant="outline" onPress={() => setIndex(index - 1)} style={{ flex: 1 }} />}
        <Button
          label={last ? 'Done' : 'Next'}
          onPress={() => (last ? router.back() : setIndex(index + 1))}
          style={{ flex: 1 }}
        />
      </View>
    </ScrollView>
  );
}

function QuestionView({ q, value, onChange }: { q: Question; value: Answer | undefined; onChange: (a: Answer | undefined) => void }) {
  if (q.type === 'cuisine') {
    return (
      <View style={styles.cuisineRow}>
        <Text style={[text.body, { flex: 1, minWidth: 140 }]}>{q.label}</Text>
        <View style={styles.options}>
          {CUISINE_LEVELS.map((o) => (
            <Pill key={o.value} option={o} on={value === o.value} small onPress={() => onChange(value === o.value ? undefined : o.value)} />
          ))}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.question}>
      <Text style={text.title}>{q.label}</Text>
      {'hint' in q && q.hint && <Text style={text.meta}>{q.hint}</Text>}
      {q.type === 'single' && (
        <View style={styles.options}>
          {q.options.map((o) => (
            <Pill key={o.value} option={o} on={value === o.value} onPress={() => onChange(o.value)} />
          ))}
        </View>
      )}
      {q.type === 'multi' && (
        <View style={styles.options}>
          {q.options.map((o) => {
            const cur = Array.isArray(value) ? value : [];
            const on = cur.includes(o.value);
            const next =
              o.value === 'none' ? (on ? [] : ['none']) : on ? cur.filter((v) => v !== o.value) : [...cur.filter((v) => v !== 'none'), o.value];
            return <Pill key={o.value} option={o} on={on} onPress={() => onChange(next)} />;
          })}
        </View>
      )}
      {q.type === 'pair' && (
        <View style={styles.pair}>
          {[q.a, q.b].map((o) => (
            <Pressable
              key={o.value}
              accessibilityRole="button"
              accessibilityState={{ selected: value === o.value }}
              onPress={() => onChange(o.value)}
              style={[styles.pairCard, value === o.value && styles.pairOn]}>
              <Text style={[styles.pairText, value === o.value && { color: '#FFFFFF' }]}>{o.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {q.type === 'scale' && (
        <View style={{ gap: 6 }}>
          <View style={styles.scale}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={`${n} of 5`}
                accessibilityState={{ selected: value === n }}
                onPress={() => onChange(n)}
                style={[styles.step, typeof value === 'number' && n <= value && styles.stepOn]}>
                <Text style={[styles.stepText, typeof value === 'number' && n <= value && { color: '#FFFFFF' }]}>{n}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.ends}>
            <Text style={text.meta}>{q.low}</Text>
            <Text style={text.meta}>{q.high}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

function Pill({ option, on, onPress, small }: { option: Option; on: boolean; onPress: () => void; small?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[styles.pill, small && styles.pillSmall, on ? styles.pillOn : styles.pillOff]}>
      <Text style={[styles.pillText, small && { fontSize: 12 }, on && { color: '#FFFFFF' }]}>{option.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.accent },
  sections: { flexDirection: 'row', gap: 8 },
  dot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  dotDone: { backgroundColor: colors.friend, borderColor: colors.friend },
  dotText: { fontWeight: '700', color: colors.text },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  question: {
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  cuisineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, justifyContent: 'center' },
  pillSmall: { minHeight: 34, paddingHorizontal: 10 },
  pillOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  pillOff: { backgroundColor: colors.surface, borderColor: colors.inputBorder },
  pillText: { fontSize: 14, fontWeight: '600', color: colors.text },
  pair: { flexDirection: 'row', gap: 10 },
  pairCard: {
    flex: 1,
    minHeight: 64,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  pairOn: { backgroundColor: colors.saffron, borderColor: colors.saffron },
  pairText: { fontSize: 16, fontWeight: '800', color: colors.text, textAlign: 'center' },
  scale: { flexDirection: 'row', gap: 6 },
  step: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepOn: { backgroundColor: colors.accent },
  stepText: { fontWeight: '700', color: colors.text },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
  nav: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
