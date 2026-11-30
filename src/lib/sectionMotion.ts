import type { Variants } from "motion/react";

export const revealEase = [0.32, 0, 0.24, 1] as const;
export const revealViewport = { once: true, amount: 0.24 } as const;

const entry = {
  left: { mask: "inset(0 86% 0 0)", frameX: -18, frameY: 0, imageX: "-9%", imageY: "0%" },
  right: { mask: "inset(0 0 0 86%)", frameX: 18, frameY: 0, imageX: "9%", imageY: "0%" },
  top: { mask: "inset(0 0 86% 0)", frameX: 0, frameY: -16, imageX: "0%", imageY: "-9%" },
} as const;

export function photoReveal(direction: keyof typeof entry): { frame: Variants; photo: Variants } {
  const start = entry[direction];
  return {
    frame: {
      hidden: { clipPath: start.mask, opacity: 0.55, x: start.frameX, y: start.frameY },
      visible: {
        clipPath: "inset(0 0 0 0)",
        opacity: 1,
        x: 0,
        y: 0,
        transition: { duration: 1.75, ease: revealEase },
      },
    },
    photo: {
      hidden: { x: start.imageX, y: start.imageY, scale: 1.2 },
      visible: {
        x: "0%",
        y: "0%",
        scale: 1,
        transition: { duration: 2.15, ease: revealEase },
      },
    },
  };
}
