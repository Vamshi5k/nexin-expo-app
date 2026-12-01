import { Easing, FadeInDown, FadeInUp } from 'react-native-reanimated';

import { motion } from '@/shared/theme';

// Entrance animations shared by screens, so everything rises in with the same timing.
// Reanimated skips them when the system asks for reduced motion.
const EASE_OUT = Easing.out(Easing.cubic);

const delayFor = (step: number) => Math.min(step, motion.maxStaggerSteps) * motion.stagger;

// Fades in while rising a little; `step` staggers items that appear together.
export const riseIn = (step = 0) =>
  FadeInDown.duration(motion.durationSlow).delay(delayFor(step)).easing(EASE_OUT);

// A list row: virtualized lists mount rows while scrolling, and those must not animate.
export const listRiseIn = (index: number) =>
  index < motion.listAnimatedRows ? riseIn(index) : undefined;

// Floating controls at the top of a screen drop in from above.
export const dropIn = (step = 0) =>
  FadeInUp.duration(motion.duration).delay(delayFor(step)).easing(EASE_OUT);
