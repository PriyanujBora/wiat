import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View, type TextStyle } from 'react-native';
import { Image } from 'expo-image';
import { router, usePreventRemove } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnalyzingState, ItemSkeleton } from '@/components/review/AnalyzingState';
import { confirmDiscard } from '@/components/review/confirmDiscard';
import { FoodItemCard } from '@/components/review/FoodItemCard';
import { AppText, Button, Disclosure, IconButton, TextField } from '@/components/ui';
import { dayTitle } from '@/lib/dates';
import { success } from '@/lib/haptics';
import { countUnanswered, formatKcal, itemNutrients, sumNutrients } from '@/lib/nutrition';
import { useDraft } from '@/store/draft';
import { useLedger } from '@/store/ledger';
import { hitTarget, radius, space, type } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const PHOTO_HEIGHT = 200;
/** Web only: no browser focus outline on the raw TextInput. */
const NO_OUTLINE: TextStyle = Platform.OS === 'web' ? { outlineWidth: 0, outlineColor: 'transparent' } : {};

/** The meal analysis sheet: photo or words, the foods one by one, then add to the day. */
export default function ReviewScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const draft = useDraft();
  const selectedDate = useLedger((s) => s.selectedDate);

  // A sheet opened with no meal in progress (deep link): go back instead of showing nothing.
  const [openedIdle] = useState(() => useDraft.getState().status === 'idle');
  const [footerHeight, setFooterHeight] = useState(0);
  const [adding, setAdding] = useState(false);
  const [extraText, setExtraText] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // Set once the sheet starts closing with cards on screen: their exit fades are switched off
  // so they don't run while the screen unmounts (a web crash in Reanimated).
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);

  // Runs `leave` on the next tick, after the cards have re-rendered without their exit
  // animation. The ref blocks a second run from a double tap.
  const leaveWithoutCardExit = (leave: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    setTimeout(leave, 0);
  };

  // An analyzed meal is work the user (and a paid request) put in: closing the sheet by
  // Cancel, swipe-down or Android back asks first. Adding it to the day does not.
  const hasMeal = draft.status === 'ready' && draft.items.length > 0;
  const disablePrevention = usePreventRemove(hasMeal && !leaving, ({ repeat }) => {
    confirmDiscard(() => {
      leaveWithoutCardExit(() => {
        setLeaving(true);
        repeat();
      });
    });
  });

  useEffect(() => {
    if (openedIdle) router.back();
  }, [openedIdle]);

  // Swipe-down, Android back or after adding: drop the draft and abort any request in flight.
  useEffect(() => {
    return () => {
      useDraft.getState().clear();
    };
  }, []);

  const shell = { backgroundColor: colors.background };
  if (draft.status === 'idle') {
    return <View style={[styles.screen, shell]} />;
  }

  const input = draft.input;
  const isPhoto = Boolean(input?.imageBase64);
  const items = draft.items;
  const totals = sumNutrients(items.map(itemNutrients));
  const unanswered = countUnanswered(items);
  const dayLabel = dayTitle(selectedDate);

  const addToLedger = () => {
    leaveWithoutCardExit(() => {
      useLedger.getState().addEntry(useDraft.getState().toEntry(selectedDate));
      success();
      setLeaving(true);
      disablePrevention();
      router.back();
    });
  };

  const submitExtra = () => {
    const text = extraText.trim();
    if (!text) return;
    void useDraft.getState().addItemFromText(text);
    setExtraText('');
  };

  // The sheet's way out besides "Add to …": Cancel on iOS (and web), a close ✕ on Android.
  const topBar = (
    <View
      style={[
        styles.topBar,
        { paddingTop: Platform.OS === 'android' ? insets.top + space.xs : space.sm, backgroundColor: colors.background },
      ]}
    >
      {Platform.OS === 'android' ? (
        <IconButton
          icon={{ ios: 'xmark', android: 'close' }}
          accessibilityLabel="Cancel"
          size={hitTarget}
          onPress={() => router.back()}
        />
      ) : (
        <Button variant="plain" size="medium" title="Cancel" onPress={() => router.back()} />
      )}
    </View>
  );

  const header = (
    <View style={styles.header}>
      {input?.imageBase64 ? (
        <Image
          source={{ uri: `data:image/jpeg;base64,${input.imageBase64}` }}
          style={styles.photo}
          contentFit="cover"
          accessibilityLabel="Your meal photo"
        />
      ) : input?.text ? (
        <View style={[styles.bubble, { backgroundColor: colors.raised }]}>
          <AppText variant="callout">{input.text}</AppText>
        </View>
      ) : null}
    </View>
  );

  let body: ReactNode;
  if (draft.status === 'analyzing') {
    body = (
      <>
        <AppText variant="serifTitle2">{isPhoto ? 'Reading your plate…' : 'Working out the macros…'}</AppText>
        <AnalyzingState />
      </>
    );
  } else if (draft.status === 'ready') {
    body = (
      <>
        <View style={styles.titleGroup}>
          <TextInput
            value={draft.title}
            onChangeText={(title) => useDraft.getState().setTitle(title)}
            placeholder="Meal name"
            placeholderTextColor={colors.inkSecondary}
            selectionColor={colors.accent}
            multiline
            scrollEnabled={false}
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            {...(Platform.OS === 'web' ? { numberOfLines: 1 } : null)}
            accessibilityLabel="Meal name"
            style={[type.serifTitle2, styles.titleInput, { color: colors.ink }, NO_OUTLINE]}
          />
          {draft.caveat ? (
            <AppText variant="footnote" tone="secondary">
              {draft.caveat}
            </AppText>
          ) : null}
        </View>

        <View style={styles.items}>
          {items.length > 0 ? (
            <Disclosure
              expanded={showMore}
              onToggle={() => setShowMore((open) => !open)}
              accessibilityHint="Shows carbs, fat, sugar and sodium for every food"
              style={styles.allNutrients}
            />
          ) : null}
          {items.map((item, index) => (
            <FoodItemCard key={item.id} item={item} index={index} showMore={showMore} animateExit={!closing} />
          ))}
          {draft.addingItem ? <ItemSkeleton /> : null}
        </View>

        {items.length === 0 && !draft.addingItem ? (
          <AppText variant="subhead" tone="secondary" style={styles.empty}>
            No foods left. Add one below.
          </AppText>
        ) : null}

        <View style={styles.addArea}>
          {adding ? (
            <TextField
              placeholder="e.g. a glass of milk"
              returnKeyType="done"
              autoFocus
              value={extraText}
              onChangeText={setExtraText}
              onSubmitEditing={submitExtra}
              accessibilityLabel="Food to add"
            />
          ) : (
            <Button
              block
              variant="plain"
              size="medium"
              title="Add an item"
              icon={{ ios: 'plus', android: 'add' }}
              onPress={() => setAdding(true)}
            />
          )}
          {draft.addItemError ? (
            <AppText variant="footnote" tone="danger" style={styles.addError}>
              {draft.addItemError}
            </AppText>
          ) : null}
        </View>
      </>
    );
  } else {
    const error = draft.error;
    const kind = error?.kind ?? 'unknown';
    let action: { title: string; onPress: () => void };
    if (kind === 'daily-limit') {
      action = { title: 'Done', onPress: () => router.back() };
    } else if (kind === 'no-food' && isPhoto) {
      action = { title: 'Try another photo', onPress: () => router.back() };
    } else {
      action = { title: 'Try again', onPress: () => void useDraft.getState().retry() };
    }
    body = (
      <View style={styles.errorBlock}>
        <AppText variant="serifTitle2" style={styles.errorText}>
          {error?.message ?? 'Something went wrong. Try again.'}
        </AppText>
        <Button variant="secondary" block title={action.title} onPress={action.onPress} />
      </View>
    );
  }

  return (
    <>
      {topBar}
      <ScrollView
        style={[styles.screen, shell]}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: draft.status === 'error' ? space.xl : footerHeight + space.xl },
        ]}
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
      >
        {header}
        <View style={styles.body}>{body}</View>
      </ScrollView>

      {draft.status !== 'error' ? (
        <View
          onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
          style={[
            styles.footer,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.separator,
              paddingBottom: insets.bottom + space.md,
            },
          ]}
        >
          {draft.status === 'ready' ? (
            <>
              {unanswered > 0 ? (
                <AppText variant="footnote" tone="secondary" style={styles.questionNote}>
                  {unanswered === 1
                    ? '1 question left for a closer estimate'
                    : `${unanswered} questions left for a closer estimate`}
                </AppText>
              ) : null}
              <View style={styles.totalRow}>
                <AppText variant="subhead" tone="secondary">
                  Total
                </AppText>
                <AppText variant="subhead" numeric>
                  {`${formatKcal(totals.calories)} kcal · ${Math.round(totals.protein)} g protein · ${Math.round(totals.fiber)} g fiber`}
                </AppText>
              </View>
            </>
          ) : null}
          <Button
            block
            title={`Add to ${dayLabel}`}
            disabled={draft.status !== 'ready' || items.length === 0}
            onPress={addToLedger}
          />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.sm,
  },
  content: {
    paddingTop: space.sm,
    paddingHorizontal: space.xl,
  },
  allNutrients: {
    marginTop: -space.sm,
    marginBottom: -space.xs,
  },
  header: {
    marginBottom: space.lg,
  },
  photo: {
    width: '100%',
    height: PHOTO_HEIGHT,
    borderRadius: radius.card,
    borderCurve: 'continuous',
  },
  bubble: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    borderRadius: radius.card,
    borderCurve: 'continuous',
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  body: {
    gap: space.lg,
  },
  titleGroup: {
    gap: space.xs,
  },
  titleInput: {
    padding: 0,
  },
  items: {
    gap: space.md,
  },
  empty: {
    textAlign: 'center',
  },
  addArea: {
    gap: space.sm,
  },
  addError: {
    paddingHorizontal: space.xs,
  },
  errorBlock: {
    marginTop: space.huge,
    alignItems: 'center',
    gap: space.lg,
  },
  errorText: {
    textAlign: 'center',
    maxWidth: 300,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  questionNote: {
    marginBottom: space.sm,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    marginBottom: space.md,
  },
});
