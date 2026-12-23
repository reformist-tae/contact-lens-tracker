import confetti from 'canvas-confetti';

// A small send-off when a fresh pair is opened.
export function triggerCelebration() {
  confetti({
    particleCount: 60,
    spread: 65,
    origin: { y: 0.35 },
    colors: ['#18774e', '#d3e9f0', '#10272f', '#c5d1d6'],
    disableForReducedMotion: true,
  });
}
