import * as Haptics from 'expo-haptics';
import React, { useMemo, useRef, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
    interpolate,
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';

import { supabase } from '@/lib/supabase';

const { width, height } = Dimensions.get('window');

const SWIPE_X_THRESHOLD = 120;
const SWIPE_Y_THRESHOLD = 120;
const OFFSCREEN_X = width * 1.2;
const OFFSCREEN_Y = height * 1.2;

// Mock businesses (temporary)
const MOCK_BUSINESSES = [
  { id: '1', name: 'Sunrise Coffee', category: 'Cafe' },
  { id: '2', name: 'Blue Oak BBQ', category: 'Restaurant' },
  { id: '3', name: 'Highland Yoga', category: 'Fitness' },
];

type Direction = 'left' | 'right' | 'up';
type ToastPayload = {
  businessId: string;
  name: string;
  direction: Direction;
};

export default function SwipeScreen() {
  const [index, setIndex] = useState(0);

  // Toast state
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const toastOpacity = useSharedValue(0);
  const toastTranslateY = useSharedValue(18);

  // Timers/refs so we can record placeholders reliably
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeToastRef = useRef<ToastPayload | null>(null);

  // Swipe animation state
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const current = MOCK_BUSINESSES[index];
  const next = MOCK_BUSINESSES[index + 1];

  const reasonsByDirection = useMemo(
    () =>
      ({
        right: ['Great reviews', 'Looks delicious', 'Good vibe', 'Friend recommended'],
        left: ['Not my thing', 'Too expensive', 'Too far', 'Bad reviews'],
        up: ['Try later', 'Looks fun', 'New to me', 'Heard it’s good'],
      }) satisfies Record<Direction, string[]>,
    []
  );

  const questionFor = (direction: Direction) => {
    if (direction === 'right') return 'Why did you like this?';
    if (direction === 'left') return 'Why did you pass?';
    return 'Why “want to try”?';
  };

  const fireHaptic = (direction: Direction) => {
    // Uses expo-haptics impact presets. [1](https://forum.freecodecamp.org/t/expo-cli-is-not-working/374802)
    if (direction === 'right') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (direction === 'left') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
  };

  const hideToast = () => {
    toastOpacity.value = withTiming(0, { duration: 160 });
    toastTranslateY.value = withTiming(18, { duration: 160 });

    // clear payload after fade-out
    setTimeout(() => {
      setToast(null);
      activeToastRef.current = null;
    }, 180);
  };

  // ✅ Supabase insert: called when we have a reason (or placeholder)
  const insertSwipe = async (payload: ToastPayload, reason: string) => {
    try {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr) {
        console.error('auth.getUser error:', authErr);
        return;
      }

      const user = authData?.user;
      if (!user) {
        console.error('No user session found. Cannot insert swipe.');
        return;
      }

      const { error } = await supabase.from('swipes').insert({
        user_id: user.id,
        business_id: payload.businessId,
        swipe_type: payload.direction,
        reason, // If you did NOT add a `reason` column yet, delete this line.
      });

      if (error) {
        console.error('Insert swipe error:', error);
      } else {
        console.log('Inserted swipe:', {
          user_id: user.id,
          business_id: payload.businessId,
          swipe_type: payload.direction,
          reason,
        });
      }
    } catch (e) {
      console.error('Insert swipe exception:', e);
    }
  };

  const recordReason = (reason: string) => {
    const payload = activeToastRef.current;
    if (!payload) return;

    // ✅ Persist to Supabase
    void insertSwipe(payload, reason);

    // Selection haptic when choosing a reason chip. [1](https://forum.freecodecamp.org/t/expo-cli-is-not-working/374802)
    Haptics.selectionAsync();

    if (toastTimer.current) clearTimeout(toastTimer.current);
    hideToast();
  };

  const showToast = (payload: ToastPayload) => {
    // Ensure only one toast timer is active
    if (toastTimer.current) clearTimeout(toastTimer.current);

    activeToastRef.current = payload;
    setToast(payload);

    toastOpacity.value = 0;
    toastTranslateY.value = 18;

    toastOpacity.value = withTiming(1, { duration: 160 });
    toastTranslateY.value = withTiming(0, { duration: 160 });

    // ✅ Placeholder if user doesn’t answer
    toastTimer.current = setTimeout(() => {
      recordReason('No reason selected');
    }, 2500);
  };

  const advanceCard = () => {
    translateX.value = 0;
    translateY.value = 0;
    setIndex((prev) => prev + 1);
  };

  const swipeAway = (direction: Direction) => {
    if (!current) return;

    const payload: ToastPayload = {
      businessId: current.id,
      name: current.name,
      direction,
    };

    // Haptic immediately on commit
    fireHaptic(direction);

    // Animate off-screen, THEN show toast + advance
    if (direction === 'right') {
      translateX.value = withTiming(OFFSCREEN_X, { duration: 180 }, () => {
        runOnJS(showToast)(payload);
        runOnJS(advanceCard)();
      });
      return;
    }

    if (direction === 'left') {
      translateX.value = withTiming(-OFFSCREEN_X, { duration: 180 }, () => {
        runOnJS(showToast)(payload);
        runOnJS(advanceCard)();
      });
      return;
    }

    // up
    translateY.value = withTiming(-OFFSCREEN_Y, { duration: 180 }, () => {
      runOnJS(showToast)(payload);
      runOnJS(advanceCard)();
    });
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
      translateY.value = e.translationY;
    })
    .onEnd(() => {
      if (translateX.value > SWIPE_X_THRESHOLD) {
        runOnJS(swipeAway)('right');
      } else if (translateX.value < -SWIPE_X_THRESHOLD) {
        runOnJS(swipeAway)('left');
      } else if (translateY.value < -SWIPE_Y_THRESHOLD) {
        runOnJS(swipeAway)('up');
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      }
    });

  const topCardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${translateX.value / 20}deg` },
    ],
  }));

  const nextCardStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(Math.abs(translateX.value), [0, SWIPE_X_THRESHOLD], [0.96, 1]),
      },
    ],
    opacity: interpolate(Math.abs(translateX.value), [0, SWIPE_X_THRESHOLD], [0.9, 1]),
  }));

  const toastStyle = useAnimatedStyle(() => ({
    opacity: toastOpacity.value,
    transform: [{ translateY: toastTranslateY.value }],
  }));

  if (!current) {
    return <Text style={styles.done}>You’re all caught up 🎉</Text>;
  }

  return (
    <View style={styles.screen}>
      {/* ✅ Toast overlay */}
      {toast && (
        <Animated.View style={[styles.toast, toastStyle]}>
          <Text style={styles.toastTitle}>{questionFor(toast.direction)}</Text>
          <Text style={styles.toastSubtitle} numberOfLines={1}>
            {toast.name}
          </Text>

          <View style={styles.reasonRow}>
            {reasonsByDirection[toast.direction].map((reason) => (
              <Pressable
                key={reason}
                onPress={() => recordReason(reason)}
                style={styles.reasonChip}
              >
                <Text style={styles.reasonText}>{reason}</Text>
              </Pressable>
            ))}
          </View>

          {/* ✅ Skip records a placeholder too */}
          <Pressable onPress={() => recordReason('Skipped')} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        </Animated.View>
      )}

      {/* Next card (underneath) */}
      {next && (
        <Animated.View style={[styles.card, styles.nextCard, nextCardStyle]}>
          <Text style={styles.name}>{next.name}</Text>
          <Text style={styles.category}>{next.category}</Text>
        </Animated.View>
      )}

      {/* Top swipeable card */}
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.card, styles.topCard, topCardStyle]}>
          <Text style={styles.name}>{current.name}</Text>
          <Text style={styles.category}>{current.category}</Text>
          <Text style={styles.hint}>← Pass   → Like   ↑ Want to try</Text>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  card: {
    position: 'absolute',
    width: width * 0.9,
    height: height * 0.65,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },

  topCard: { zIndex: 2 },
  nextCard: { zIndex: 1, top: 8 },

  name: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
  category: { fontSize: 18, opacity: 0.7 },

  hint: { position: 'absolute', bottom: 24, fontSize: 14, opacity: 0.5 },

  // Toast overlay
  toast: {
    position: 'absolute',
    top: 60,
    width: '92%',
    backgroundColor: 'rgba(0,0,0,0.88)',
    padding: 14,
    borderRadius: 18,
    zIndex: 50,
  },

  toastTitle: { color: 'white', fontSize: 16, fontWeight: '800' },
  toastSubtitle: {
    color: 'rgba(255,255,255,0.75)',
    marginTop: 4,
    marginBottom: 10,
    fontSize: 13,
    fontWeight: '600',
  },

  reasonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  reasonChip: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },

  reasonText: { color: 'white', fontWeight: '700', fontSize: 13 },

  skipBtn: { marginTop: 10, alignSelf: 'flex-end', paddingVertical: 6, paddingHorizontal: 10 },
  skipText: { color: 'rgba(255,255,255,0.75)', fontWeight: '700' },

  done: {
    flex: 1,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 24,
    fontWeight: '700',
  },
});
