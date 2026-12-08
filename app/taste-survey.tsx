import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, text } from '@/components/ui';
import { priceLabel, PriceLevel } from '@/src/currency';
import { useStore } from '@/src/state/AppStore';
import { isAnswered, progress, QUESTIONS } from '@/src/survey/questions';
import { colors, radius } from '@/src/theme';

// The taste survey, one question per screen. Every answer saves right away, so people can
// stop and continue later from Profile. Picking an option moves on to the next question.
export default function TasteSurveyScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { surveys, answerSurvey, me } = useStore();
  const answers = surveys[me.id] ?? {};
  const firstOpen = QUESTIONS.findIndex((q) => !isAnswered(answers[q.id]));
  const [index, setIndex] = useState(from === 'start' || firstOpen < 0 ? 0 : firstOpen);
  const q = QUESTIONS[index];
  const value = answers[q.id];
  const [draft, setDraft] = useState(typeof value === 'string' && q.type === 'text' ? value : '');
  const p = progress(answers);
  const last = index === QUESTIONS.length - 1;

  const go = (i: number) => {
    if (i >= QUESTIONS.length) return router.back();
    const next = QUESTIONS[Math.max(0, i)];
    const v = answers[next.id];
    setDraft(next.type === 'text' && typeof v === 'string' ? v : '');
    setIndex(Math.max(0, i));
  };

  const pick = (v: string) => {
    answerSurvey(q.id, v);
    setTimeout(() => go(index + 1), 180);
  };

  const saveText = () => {
    answerSurvey(q.id, draft.trim() || undefined);
    go(index + 1);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Taste survey' }} />
      <View style={{ gap: 6 }}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${((index + 1) / QUESTIONS.length) * 100}%` }]} />
        </View>
        <View style={styles.row}>
          <Text style={text.meta}>
            Question {index + 1} of {QUESTIONS.length}
          </Text>
          <Text style={text.meta}>{p.done} answered · saves as you go</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.number}>{index + 1}</Text>
        <Text style={styles.question}>{q.label}</Text>

        {q.type === 'single' && (
          <View style={{ gap: 10 }}>
            {q.options.map((o) => {
              const on = value === o.value;
              const label = q.id === 'budget' ? priceLabel(Number(o.value) as PriceLevel, 'TR') : o.label;
              return (
                <Pressable
                  key={o.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => pick(o.value)}
                  style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && { opacity: 0.8 }]}>
                  <Text style={[styles.optionText, on && { color: '#FFFFFF' }]}>{label}</Text>
                  {on && <Text style={styles.check}>✓</Text>}
                </Pressable>
              );
            })}
          </View>
        )}

        {q.type === 'text' && (
          <View style={{ gap: 10 }}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={q.placeholder}
              placeholderTextColor="#8A7A7E"
              style={styles.input}
              accessibilityLabel={q.label}
              autoFocus
              returnKeyType="next"
              onSubmitEditing={saveText}
            />
            <Button label={last ? 'Finish' : 'Next'} onPress={saveText} disabled={!draft.trim()} />
          </View>
        )}
      </View>

      <View style={styles.row}>
        <Button label="Back" variant="quiet" onPress={() => go(index - 1)} disabled={index === 0} />
        <Button label={last ? 'Finish later' : 'Skip'} variant="quiet" onPress={() => go(index + 1)} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 40, maxWidth: 560, width: '100%', alignSelf: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.accent },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 16,
  },
  number: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.saffron,
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 17,
    textAlign: 'center',
    lineHeight: 40,
    overflow: 'hidden',
  },
  question: { fontSize: 24, fontWeight: '800', color: colors.text, lineHeight: 30 },
  option: {
    minHeight: 54,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.soft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  optionText: { fontSize: 16, fontWeight: '700', color: colors.text, flex: 1 },
  check: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
});
