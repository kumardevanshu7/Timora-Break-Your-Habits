import React from 'react';
import type { CharacterGender } from './evolution';
import type { HabitIconId } from '../types';

export type LoadOutBodyTemplateId =
  | 'classic'
  | 'athletic'
  | 'rounded'
  | 'chibi'
  | 'zen'
  | 'hero';

export interface LoadOutBodyTemplateMeta {
  id: LoadOutBodyTemplateId;
  label: string;
  tagline: string;
}

export const LOAD_OUT_BODY_TEMPLATES: LoadOutBodyTemplateMeta[] = [
  { id: 'classic', label: 'Classic', tagline: 'Clean everyday outline' },
  { id: 'athletic', label: 'Athletic', tagline: 'Strong sculpted build' },
  { id: 'rounded', label: 'Soft', tagline: 'Minimal modern curve' },
  { id: 'chibi', label: 'Chibi', tagline: 'Cute compact anime' },
  { id: 'zen', label: 'Zen', tagline: 'Seated lotus calm' },
  { id: 'hero', label: 'Hero', tagline: 'Wide power stance' },
];

export interface BodyGeometry {
  bodyPath: string;
  hairPath: string;
  topY: number;
  bottomY: number;
  shadowRx: number;
  shadowCy: number;
  /** Icon slots distributed cleanly inside this silhouette's contour */
  iconSlots: Array<{ x: number; y: number; s: number; rot: number; delayMs: number }>;
  /** Water micro-bubble coordinates inside silhouette */
  bubbles: Array<{ cx: number; cy: number; r: number; delay: string }>;
}

const STANDING_ICON_SLOTS: BodyGeometry['iconSlots'] = [
  { x: 45, y: 190, s: 12, rot: 14, delayMs: 45 },
  { x: 75, y: 190, s: 12, rot: -16, delayMs: 80 },
  { x: 47, y: 170, s: 12, rot: -8, delayMs: 120 },
  { x: 73, y: 170, s: 12, rot: 12, delayMs: 155 },
  { x: 49, y: 150, s: 12, rot: 15, delayMs: 195 },
  { x: 71, y: 150, s: 12, rot: -12, delayMs: 230 },
  { x: 52, y: 130, s: 13, rot: -14, delayMs: 265 },
  { x: 69, y: 130, s: 13, rot: 10, delayMs: 300 },
  { x: 48, y: 110, s: 13, rot: 8, delayMs: 340 },
  { x: 60, y: 104, s: 14, rot: -11, delayMs: 375 },
  { x: 73, y: 110, s: 13, rot: 18, delayMs: 405 },
  { x: 45, y: 88, s: 13, rot: -15, delayMs: 440 },
  { x: 60, y: 83, s: 14, rot: 12, delayMs: 470 },
  { x: 75, y: 88, s: 13, rot: -9, delayMs: 505 },
  { x: 47, y: 66, s: 13, rot: 16, delayMs: 535 },
  { x: 60, y: 63, s: 14, rot: -12, delayMs: 570 },
  { x: 73, y: 66, s: 13, rot: 9, delayMs: 600 },
  { x: 60, y: 46, s: 12, rot: -6, delayMs: 635 },
  { x: 54, y: 31, s: 11, rot: 14, delayMs: 670 },
  { x: 66, y: 31, s: 11, rot: -15, delayMs: 705 },
];

const HERO_ICON_SLOTS: BodyGeometry['iconSlots'] = STANDING_ICON_SLOTS.map((slot, idx) => {
  if (idx === 0) return { ...slot, x: 36 };
  if (idx === 1) return { ...slot, x: 84 };
  if (idx === 2) return { ...slot, x: 40 };
  if (idx === 3) return { ...slot, x: 80 };
  if (idx === 4) return { ...slot, x: 44 };
  if (idx === 5) return { ...slot, x: 76 };
  if (idx === 6) return { ...slot, x: 48 };
  if (idx === 7) return { ...slot, x: 72 };
  return slot;
});

const ATHLETIC_GIRL_ICON_SLOTS: BodyGeometry['iconSlots'] = STANDING_ICON_SLOTS.map((slot) => {
  if (slot.x === 45 && slot.y === 88) return { ...slot, x: 52, y: 92 };
  if (slot.x === 75 && slot.y === 88) return { ...slot, x: 68, y: 92 };
  return slot;
});

const CHIBI_ICON_SLOTS: BodyGeometry['iconSlots'] = [
  { x: 48, y: 188, s: 12, rot: -10, delayMs: 0 },
  { x: 72, y: 188, s: 12, rot: 12, delayMs: 50 },
  { x: 50, y: 168, s: 13, rot: 10, delayMs: 100 },
  { x: 70, y: 168, s: 13, rot: -14, delayMs: 150 },
  { x: 48, y: 145, s: 14, rot: -8, delayMs: 200 },
  { x: 60, y: 142, s: 14, rot: 12, delayMs: 250 },
  { x: 73, y: 145, s: 14, rot: -15, delayMs: 300 },
  { x: 48, y: 120, s: 14, rot: 14, delayMs: 350 },
  { x: 60, y: 118, s: 15, rot: -10, delayMs: 400 },
  { x: 72, y: 120, s: 14, rot: 8, delayMs: 450 },
  { x: 48, y: 106, s: 15, rot: -12, delayMs: 500 },
  { x: 60, y: 90, s: 15, rot: 10, delayMs: 540 },
  { x: 72, y: 106, s: 15, rot: -8, delayMs: 580 },
  { x: 43, y: 68, s: 16, rot: 14, delayMs: 620 },
  { x: 60, y: 66, s: 16, rot: -12, delayMs: 650 },
  { x: 77, y: 68, s: 16, rot: 9, delayMs: 680 },
  { x: 51, y: 46, s: 14, rot: -9, delayMs: 700 },
  { x: 69, y: 46, s: 14, rot: 12, delayMs: 720 },
];

const ZEN_ICON_SLOTS: BodyGeometry['iconSlots'] = [
  { x: 34, y: 178, s: 13, rot: -12, delayMs: 0 },
  { x: 50, y: 178, s: 14, rot: 8, delayMs: 50 },
  { x: 70, y: 178, s: 14, rot: -10, delayMs: 100 },
  { x: 86, y: 178, s: 13, rot: 14, delayMs: 150 },
  { x: 40, y: 160, s: 14, rot: 10, delayMs: 200 },
  { x: 60, y: 160, s: 15, rot: -14, delayMs: 250 },
  { x: 80, y: 160, s: 14, rot: 12, delayMs: 300 },
  { x: 46, y: 140, s: 14, rot: -8, delayMs: 350 },
  { x: 60, y: 138, s: 15, rot: 10, delayMs: 400 },
  { x: 74, y: 140, s: 14, rot: -12, delayMs: 450 },
  { x: 32, y: 118, s: 14, rot: 14, delayMs: 500 },
  { x: 60, y: 116, s: 15, rot: -10, delayMs: 540 },
  { x: 88, y: 118, s: 14, rot: 8, delayMs: 580 },
  { x: 46, y: 98, s: 13, rot: -14, delayMs: 620 },
  { x: 60, y: 96, s: 14, rot: 12, delayMs: 650 },
  { x: 74, y: 98, s: 13, rot: -9, delayMs: 680 },
  { x: 60, y: 66, s: 13, rot: 8, delayMs: 700 },
  { x: 54, y: 50, s: 12, rot: -12, delayMs: 720 },
  { x: 66, y: 50, s: 12, rot: 14, delayMs: 740 },
];

const STANDING_BUBBLES: BodyGeometry['bubbles'] = [
  { cx: 47, cy: 176, r: 2.3, delay: '0s' },
  { cx: 73, cy: 162, r: 2.0, delay: '0.8s' },
  { cx: 56, cy: 132, r: 2.6, delay: '1.4s' },
  { cx: 68, cy: 112, r: 1.9, delay: '2.1s' },
  { cx: 50, cy: 96, r: 2.2, delay: '0.5s' },
  { cx: 62, cy: 76, r: 2.0, delay: '1.7s' },
];

const HERO_BUBBLES: BodyGeometry['bubbles'] = STANDING_BUBBLES.map((b) => {
  if (b.cx === 47 && b.cy === 176) return { ...b, cx: 39 };
  if (b.cx === 56 && b.cy === 132) return { ...b, cx: 48 };
  return b;
});

const CHIBI_BUBBLES: BodyGeometry['bubbles'] = STANDING_BUBBLES.map((b) => {
  if (b.cx === 50 && b.cy === 96) return { ...b, cx: 57 };
  return b;
});

const ZEN_BUBBLES: BodyGeometry['bubbles'] = [
  { cx: 38, cy: 176, r: 2.2, delay: '0s' },
  { cx: 82, cy: 172, r: 2.0, delay: '0.7s' },
  { cx: 56, cy: 148, r: 2.6, delay: '1.2s' },
  { cx: 68, cy: 128, r: 2.1, delay: '1.9s' },
  { cx: 49, cy: 108, r: 2.2, delay: '0.4s' },
  { cx: 62, cy: 84, r: 1.9, delay: '1.5s' },
];

const GEOMETRIES: Record<LoadOutBodyTemplateId, Record<CharacterGender, BodyGeometry>> = {
  // 1. Classic — faithful to user's original hand sketch
  classic: {
    boy: {
      bodyPath: 'M 60 12 C 69 12 75 19 75 28 C 75 36 70 42 65 44 L 65 50 C 74 51 86 55 89 62 C 93 74 96 95 97 110 C 97.5 117 95 123 90.5 123.5 C 86.5 124 85 118 84 111 C 83 98 81 84 79 75 L 78 75 L 77 114 C 79 135 80 162 82 189 L 84 198 C 85.5 202 89 205 86 207.5 C 82.5 209.5 73 209 70.5 207 C 68.5 205 69.5 200 69 194 C 67 170 65 144 62.5 124 C 61.8 121 58.2 121 57.5 124 C 55 144 53 170 51 194 C 50.5 200 51.5 205 49.5 207 C 47 209 37.5 209.5 34 207.5 C 31 205 34.5 202 36 198 L 38 189 C 40 162 41 135 43 114 L 42 75 L 41 75 C 39 84 37 98 36 111 C 35 118 33.5 124 29.5 123.5 C 25 123 22.5 117 23 110 C 24 95 27 74 31 62 C 34 55 46 51 55 50 L 55 44 C 50 42 45 36 45 28 C 45 19 51 12 60 12 Z',
      hairPath: 'M 44.8 26.2 C 44 15.8 51.2 9.8 60.5 10.2 C 70 10.6 76.2 16.8 75.2 26.6 C 72.5 21.8 67.8 18.6 62 18.2 C 56 17.8 48.8 21 44.8 26.2 Z',
      topY: 12,
      bottomY: 208,
      shadowRx: 28,
      shadowCy: 211,
      iconSlots: STANDING_ICON_SLOTS,
      bubbles: STANDING_BUBBLES,
    },
    girl: {
      bodyPath: 'M 60 12 C 68 12 73.5 18.5 73.5 27.5 C 73.5 35.5 69.2 42 64.5 43.8 L 64.5 50.5 C 72.5 51.8 82.5 55.2 85.8 61.5 C 89.8 71.5 92.2 92 93.2 108 C 93.8 115.5 91.2 121.5 87.2 121.5 C 83.8 121.5 82.5 116 81.8 109 C 80.5 95 79.2 82 77.2 74 L 76.2 74 C 75 84 74.5 93 75.5 101 C 77.5 109 80 118 79.2 130 C 78.2 146 77.5 167 79.5 190 L 81.5 198.5 C 83 202.5 86 205.5 83.2 207.8 C 80 209.6 71.5 209 69.5 206.8 C 67.8 204.8 69 199.5 68.5 193.5 C 66.8 172 64.8 145 62.2 127 C 61.5 123.5 58.5 123.5 57.8 127 C 55.2 145 53.2 172 51.5 193.5 C 51 199.5 52.2 204.8 50.5 206.8 C 48.5 209 40 209.6 36.8 207.8 C 34 205.5 37 202.5 38.5 198.5 L 40.5 190 C 42.5 167 41.8 146 40.8 130 C 40 118 42.5 109 44.5 101 C 45.5 93 45 84 43.8 74 L 42.8 74 C 40.8 82 39.5 95 38.2 109 C 37.5 116 36.2 121.5 32.8 121.5 C 28.8 121.5 26.2 115.5 26.8 108 C 27.8 92 30.2 71.5 34.2 61.5 C 37.5 55.2 47.5 51.8 55.5 50.5 L 55.5 43.8 C 50.8 42 46.5 35.5 46.5 27.5 C 46.5 18.5 52 12 60 12 Z',
      hairPath: 'M 60 9.5 C 71.2 9.5 79.4 17.5 79 31 C 78.6 40.5 76.4 47.2 71.5 50.2 C 72.5 42.5 73.2 34.5 72.8 27 C 72.4 20.5 68.5 16.8 63.2 16.2 C 57.5 15.6 50.5 21.5 47.4 30.2 C 47.2 37.2 47.6 43.2 48.5 49.5 C 43.4 46.8 41 39.2 40.8 30 C 40.6 17.2 48.8 9.5 60 9.5 Z',
      topY: 12,
      bottomY: 208,
      shadowRx: 26,
      shadowCy: 211,
      iconSlots: STANDING_ICON_SLOTS,
      bubbles: STANDING_BUBBLES,
    },
  },

  // 2. Athletic — strong V-taper shoulders & confident stance
  athletic: {
    boy: {
      bodyPath: 'M 60 10 C 68.5 10 74.5 16.5 74.5 25.5 C 74.5 33.5 70 39.5 66 42 L 66 48 C 77 49 91 52 96 60 C 102 72 103 94 102 111 C 101.5 119 98 124 93 123.5 C 88.5 123 87 116 86.5 108 C 86 96 84 82 81.5 72 L 80 72 C 78.5 85 75.5 100 76 113 C 78.5 133 82 160 85 189 L 87 198 C 88.5 202.5 92 206 88 208.5 C 84 210 73.5 209.5 71 207 C 69 204.5 70.5 198 69.5 191 C 67.5 166 65.5 142 62.5 122 C 61.8 119 58.2 119 57.5 122 C 54.5 142 52.5 166 50.5 191 C 49.5 198 51 204.5 49 207 C 46.5 209.5 36 210 32 208.5 C 28 206 31.5 202.5 33 198 L 35 189 C 38 160 41.5 133 44 113 C 44.5 100 41.5 85 40 72 L 38.5 72 C 36 82 34 96 33.5 108 C 33 116 31.5 123 27 123.5 C 22 124 18.5 119 18 111 C 17 94 18 72 24 60 C 29 52 43 49 54 48 L 54 42 C 50 39.5 45.5 33.5 45.5 25.5 C 45.5 16.5 51.5 10 60 10 Z',
      hairPath: 'M 45 24 C 44.2 13 51.5 7.5 60 7.5 C 69.5 7.5 76 13.5 75 24 C 73 19 69.5 16 63.5 15 C 58 14 52 16.5 45 24 Z',
      topY: 10,
      bottomY: 209,
      shadowRx: 32,
      shadowCy: 212,
      iconSlots: STANDING_ICON_SLOTS,
      bubbles: STANDING_BUBBLES,
    },
    girl: {
      bodyPath: 'M 60 10 C 67.5 10 73 16.5 73 25.5 C 73 33.5 69 39.5 65 42 L 65 49 C 74 50 85 53 89 60 C 94 70 96 92 96 109 C 96 116.5 93 122 88.5 122 C 84.5 122 83 115 82.5 108 C 81.5 94 80 80 78 72 L 76.5 72 C 74 83 71.5 92 73 101 C 76 110 82 120 81 134 C 79.5 150 79.5 170 82.5 190 L 84.5 198.5 C 86 202.5 89 206 85.5 208.5 C 82 210 72 209.5 69.8 207 C 68 204.5 69 198.5 68.5 192 C 66.8 168 65 144 62.5 124 C 61.8 120.5 58.2 120.5 57.5 124 C 55 144 53.2 168 51.5 192 C 51 198.5 52 204.5 50.2 207 C 48 209.5 38 210 34.5 208.5 C 31 206 34 202.5 35.5 198.5 L 37.5 190 C 40.5 170 40.5 150 39 134 C 38 120 44 110 47 101 C 48.5 92 46 83 43.5 72 L 42 72 C 40 80 38.5 94 37.5 108 C 37 115 35.5 122 31.5 122 C 27 122 24 116.5 24 109 C 24 92 26 70 31 60 C 35 53 46 50 55 49 L 55 42 C 51 39.5 47 33.5 47 25.5 C 47 16.5 52.5 10 60 10 Z',
      hairPath: 'M 60 8 C 70 8 78 13.5 79 25 C 84 22 86 28 84 36 C 82 42 78 44 76 41 C 74 34 73 25 71 20 C 67 14 53 14 49 20 C 47 25 46 34 45 40 C 42 35 41 26 41 21 C 42 13 50 8 60 8 Z',
      topY: 10,
      bottomY: 209,
      shadowRx: 29,
      shadowCy: 212,
      iconSlots: ATHLETIC_GIRL_ICON_SLOTS,
      bubbles: STANDING_BUBBLES,
    },
  },

  // 3. Soft / Rounded — minimal modern friendly mannequin (Notion/Apple vibe)
  rounded: {
    boy: {
      bodyPath: 'M 60 14 C 71 14 78 21.5 78 32 C 78 41 72 47 67 49 C 79 51 87 58 88 70 L 89 109 C 89 116 83 121 77.5 119 C 77 132 77 170 77 195 C 77 203 71 207 66 207 C 61 207 60 202 60 194 L 60 132 C 60 130 60 130 60 132 L 60 194 C 60 202 59 207 54 207 C 49 207 43 203 43 195 C 43 170 43 132 42.5 119 C 37 121 31 116 31 109 L 32 70 C 33 58 41 51 53 49 C 48 47 42 41 42 32 C 42 21.5 49 14 60 14 Z',
      hairPath: 'M 42.5 28 C 43 17 51 11.5 60 11.5 C 69 11.5 77 17 77.5 28 C 72 22 66 20 60 20 C 54 20 48 22 42.5 28 Z',
      topY: 14,
      bottomY: 207,
      shadowRx: 25,
      shadowCy: 210,
      iconSlots: STANDING_ICON_SLOTS,
      bubbles: STANDING_BUBBLES,
    },
    girl: {
      bodyPath: 'M 60 14 C 70 14 76.5 21 76.5 31 C 76.5 39.5 71 46 66 48.5 C 75.5 51 82.5 58 84 69 L 86 107 C 86.5 114 81.5 119 76.5 117.5 C 77.5 129 84 148 83 162 C 82 170 77 171 75 171 L 74.5 196 C 74.5 203 69.5 207 65 207 C 61 207 60 202 60 195 L 60 171 L 60 195 C 60 202 59 207 55 207 C 50.5 207 45.5 203 45.5 196 L 45 171 C 43 171 38 170 37 162 C 36 148 42.5 129 43.5 117.5 C 38.5 119 33.5 114 34 107 L 36 69 C 37.5 58 44.5 51 54 48.5 C 49 46 43.5 39.5 43.5 31 C 43.5 21 50 14 60 14 Z',
      hairPath: 'M 60 11.5 C 73 11.5 81 20 80 35 C 79.5 42 76.5 46 73 48 C 74 37 73 25 68 20 C 64 16 56 16 52 20 C 47 25 46 37 47 48 C 43.5 46 40.5 42 40 35 C 39 20 47 11.5 60 11.5 Z',
      topY: 14,
      bottomY: 207,
      shadowRx: 25,
      shadowCy: 210,
      iconSlots: STANDING_ICON_SLOTS,
      bubbles: STANDING_BUBBLES,
    },
  },

  // 4. Chibi — cute anime compact big-head character fitting Timora mascot vibe
  chibi: {
    boy: {
      bodyPath: 'M 60 18 C 82 18 93 34 93 56 C 93 77 81 91 66 93 L 66 100 C 78 103 87 112 89 125 L 90 142 C 90 149 85 153 80 152 C 78 151 77 148 76 144 L 77 166 L 78 188 C 78 197 73 204 66 204 C 60 204 59 197 59 190 L 59 164 L 61 164 L 61 190 C 61 197 60 204 54 204 C 47 204 42 197 42 188 L 43 166 L 44 144 C 43 148 42 151 40 152 C 35 153 30 149 30 142 L 31 125 C 33 112 42 103 54 100 L 54 93 C 39 91 27 77 27 56 C 27 34 38 18 60 18 Z',
      hairPath: 'M 26 52 C 25 28 40 14 60 14 C 80 14 95 28 94 52 C 88 38 80 34 73 40 C 68 31 58 29 50 38 C 42 32 34 37 26 52 Z',
      topY: 18,
      bottomY: 204,
      shadowRx: 28,
      shadowCy: 207,
      iconSlots: CHIBI_ICON_SLOTS,
      bubbles: CHIBI_BUBBLES,
    },
    girl: {
      bodyPath: 'M 60 18 C 81 18 92 34 92 56 C 92 77 80 91 65 93 L 65 100 C 76 103 84 112 86 125 L 88 141 C 88 147 83.5 151 79 150 L 78 147 C 81 157 86 168 85 178 C 83 181 79 182 76 182 L 75.5 192 C 75.5 199 71 204 65.5 204 C 60.5 204 59.5 198 59.5 191 L 59.5 182 L 60.5 182 L 60.5 191 C 60.5 198 59.5 204 54.5 204 C 49 204 44.5 199 44.5 192 L 44 182 C 41 182 37 181 35 178 C 34 168 39 157 42 147 L 41 150 C 36.5 151 32 147 32 141 L 34 125 C 36 112 44 103 55 100 L 55 93 C 40 91 28 77 28 56 C 28 34 39 18 60 18 Z',
      hairPath: 'M 60 13 C 83 13 98 29 97 58 C 96 74 91 84 84 89 C 86 73 87 54 83 41 C 77 30 67 28 60 33 C 53 28 43 30 37 41 C 33 54 34 73 36 89 C 29 84 24 74 23 58 C 22 29 37 13 60 13 Z',
      topY: 18,
      bottomY: 204,
      shadowRx: 28,
      shadowCy: 207,
      iconSlots: CHIBI_ICON_SLOTS,
      bubbles: CHIBI_BUBBLES,
    },
  },

  // 5. Zen — seated lotus meditation silhouette (distinct elbows, shoulders & crossed legs!)
  zen: {
    boy: {
      bodyPath: 'M 60 26 C 70 26 77 34 77 44 C 77 53 71 60 65 63 L 65 71 C 79 73 91 81 94 96 C 96 108 98 122 101 131 C 102 136 98 140 93 139 L 83 137 C 81 124 80 112 78 102 L 76 102 L 75 138 C 89 143 103 153 105 168 C 107 181 96 191 82 192 L 38 192 C 24 191 13 181 15 168 C 17 153 31 143 45 138 L 44 102 L 42 102 C 40 112 39 124 37 137 L 27 139 C 22 140 18 136 19 131 C 22 122 24 108 26 96 C 29 81 41 73 55 71 L 55 63 C 49 60 43 53 43 44 C 43 34 50 26 60 26 Z',
      hairPath: 'M 43 41 C 42.5 29 50 22.5 60 22.5 C 70 22.5 77.5 29 77 41 C 73 35 67 32 60 32 C 53 32 47 35 43 41 Z',
      topY: 26,
      bottomY: 192,
      shadowRx: 46,
      shadowCy: 196,
      iconSlots: ZEN_ICON_SLOTS,
      bubbles: ZEN_BUBBLES,
    },
    girl: {
      bodyPath: 'M 60 26 C 69 26 75.5 33.5 75.5 43 C 75.5 52 70 59 64.5 62 L 64.5 70 C 76 72 87 80 90 95 C 92.5 107 95 121 98 130 C 99 135 95.5 139 91 138 L 81 136 C 79.5 124 78.5 112 76.5 102 L 74.5 102 L 74 138 C 87 143 102 153 104 168 C 106 181 95 191 81 192 L 39 192 C 25 191 14 181 16 168 C 18 153 33 143 46 138 L 45.5 102 L 43.5 102 C 41.5 112 40.5 124 39 136 L 29 138 C 24.5 139 21 135 22 130 C 25 121 27.5 107 30 95 C 33 80 44 72 55.5 70 L 55.5 62 C 50 59 44.5 52 44.5 43 C 44.5 33.5 51 26 60 26 Z',
      hairPath: 'M 60 25 C 65 25 68 21 68 18 C 68 14 64 12 60 12 C 56 12 52 14 52 18 C 52 21 55 25 60 25 Z M 60 22 C 72 22 80 31 79 47 C 78.5 55 75 61 70 64 C 72 55 73 44 71 37 C 68 30 52 30 49 37 C 47 44 48 55 50 64 C 45 61 41.5 55 41 47 C 40 31 48 22 60 22 Z',
      topY: 26,
      bottomY: 192,
      shadowRx: 46,
      shadowCy: 196,
      iconSlots: ZEN_ICON_SLOTS,
      bubbles: ZEN_BUBBLES,
    },
  },

  // 6. Hero — dynamic wide power stance
  hero: {
    boy: {
      bodyPath: 'M 60 12 C 68.5 12 74.5 18.5 74.5 27 C 74.5 35 70 40.5 65.5 43 L 65.5 49 C 77 50 90 54 96 63 L 106 101 C 108 108 105 114 100 114.5 C 95.5 115 93 109 91.5 102 L 83 75 L 80 75 L 78 114 C 82 135 88 164 93 191 L 96 199 C 98 203.5 100 206.5 95 208.5 C 90 210 81 209.5 79 206.5 C 77 203.5 78 197 76 190 C 71 165 66 141 62 122 C 61 119 59 119 58 122 C 54 141 49 165 44 190 C 42 197 43 203.5 41 206.5 C 39 209.5 30 210 25 208.5 C 20 206.5 22 203.5 24 199 L 27 191 C 32 164 38 135 42 114 L 40 75 L 37 75 L 28.5 102 C 27 109 24.5 115 20 114.5 C 15 114 12 108 14 101 L 24 63 C 30 54 43 50 54.5 49 L 54.5 43 C 50 40.5 45.5 35 45.5 27 C 45.5 18.5 51.5 12 60 12 Z',
      hairPath: 'M 44.5 25 C 44 14 51 8 60 8 C 69 8 76 14 75.5 25 C 73 19 67 16 61 17 C 55 18 49 20 44.5 25 Z',
      topY: 12,
      bottomY: 209,
      shadowRx: 38,
      shadowCy: 212,
      iconSlots: HERO_ICON_SLOTS,
      bubbles: HERO_BUBBLES,
    },
    girl: {
      bodyPath: 'M 60 12 C 68 12 73.5 18.5 73.5 27 C 73.5 35 69 40.5 64.5 43 L 64.5 50 C 74 51.5 85 55.5 91 64 L 102 100 C 104 107 101 113 96.5 113.5 C 92 114 89.5 108 88 101 L 79.5 75 L 77 75 C 74.5 85 73 94 74 103 C 77 112 83 122 83 136 C 85 154 88 173 92 192 L 94.5 199.5 C 96.5 203.5 98 206.5 93.5 208.5 C 89 210 80 209.5 78 206.5 C 76 203.5 77 197 75 190 C 70 166 65.5 142 62 123 C 61 119.5 59 119.5 58 123 C 54.5 142 50 166 45 190 C 43 197 44 203.5 42 206.5 C 40 209.5 31 210 26.5 208.5 C 22 206.5 23.5 203.5 25.5 199.5 L 28 192 C 32 173 35 154 37 136 C 37 122 43 112 46 103 C 47 94 45.5 85 43 75 L 40.5 75 L 32 101 C 30.5 108 28 114 23.5 113.5 C 19 113 16 107 18 100 L 29 64 C 35 55.5 46 51.5 55.5 50 L 55.5 43 C 51 40.5 46.5 35 46.5 27 C 46.5 18.5 52 12 60 12 Z',
      hairPath: 'M 60 9 C 72 9 80 18 81 33 C 81.5 42 84 48 80 54 C 77 48 75 39 73 29 C 71 20 65 16 60 16 C 55 16 49 20 47 29 C 45 39 43 48 40 54 C 36 48 38.5 42 39 33 C 40 18 48 9 60 9 Z',
      topY: 12,
      bottomY: 209,
      shadowRx: 37,
      shadowCy: 212,
      iconSlots: HERO_ICON_SLOTS,
      bubbles: HERO_BUBBLES,
    },
  },
};

export function getBodyGeometry(
  templateId: LoadOutBodyTemplateId,
  gender: CharacterGender
): BodyGeometry {
  const group = GEOMETRIES[templateId] ?? GEOMETRIES.classic;
  return group[gender] ?? group.boy;
}

/**
 * Clean, UN-SLASHED 24×24 SVG icon overrides for rendering inside Load Out bodies.
 * Picker tiles keep their original Tabler icons (with slash where appropriate),
 * while the liquid body shows clean complete objects with ZERO diagonal slashes.
 */
const CLEAN_BODY_NODES: Partial<Record<HabitIconId, Array<[string, Record<string, string>]>>> = {
  // Sugar -> wrapped candy (no slash)
  'candy-off': [
    ['path', { d: 'M7.5 11.5l5 -5a3.5 3.5 0 0 1 5 5l-5 5a3.5 3.5 0 0 1 -5 -5z' }],
    ['path', { d: 'M15 6l3 -2l1 4l3 1l-2 3' }],
    ['path', { d: 'M9 18l-3 2l-1 -4l-3 -1l2 -3' }],
  ],
  // Coffee -> steaming coffee mug (no slash)
  coffee: [
    ['path', { d: 'M4 10h11v4a5 5 0 0 1 -5 5h-1a5 5 0 0 1 -5 -5v-4z' }],
    ['path', { d: 'M15 11h2.5a2.5 2.5 0 0 1 0 5h-2.5' }],
    ['path', { d: 'M7 4c0 1.2 1 1.6 1 2.8' }],
    ['path', { d: 'M11 4c0 1.2 1 1.6 1 2.8' }],
  ],
  // Energy Drink -> sleek bottle/can (no slash)
  'bottle-off': [
    ['path', { d: 'M10 3h4v3l2 3v10a2 2 0 0 1 -2 2h-4a2 2 0 0 1 -2 -2v-10l2 -3v-3z' }],
    ['path', { d: 'M8 13h8' }],
  ],
  // Doomscroll -> clean eye (no slash)
  'eye-off': [
    ['path', { d: 'M3 12c2.2 -4 5.4 -6 9 -6s6.8 2 9 6c-2.2 4 -5.4 6 -9 6s-6.8 -2 -9 -6z' }],
    ['circle', { cx: '12', cy: '12', r: '2.5' }],
  ],
  // Smoking -> cigarette with gentle smoke curl (no slash)
  'cigarette-off': [
    ['rect', { x: '3', y: '13', width: '15', height: '4', rx: '1' }],
    ['line', { x1: '7', y1: '13', x2: '7', y2: '17' }],
    ['path', { d: 'M19 10c0 -2 -1.5 -2.5 -1.5 -4.5' }],
    ['path', { d: 'M21.5 10c0 -1.5 -1 -2 -1 -3.5' }],
  ],
  // Alcohol -> clean wine glass (no slash)
  'wine-off': [
    ['path', { d: 'M8 21h8' }],
    ['path', { d: 'M12 15v6' }],
    ['path', { d: 'M7 4h10l-1 6a4 4 0 0 1 -8 0l-1 -6z' }],
    ['path', { d: 'M7.6 9h8.8' }],
  ],
  // Phone -> clean smartphone (no slash)
  'smartphone-off': [
    ['rect', { x: '6', y: '3', width: '12', height: '18', rx: '2.5' }],
    ['line', { x1: '10', y1: '6', x2: '14', y2: '6' }],
    ['circle', { cx: '12', cy: '17.5', r: '0.8', fill: 'currentColor' }],
  ],
  // Procrastination -> clean alarm clock (no slash)
  'alarm-clock': [
    ['circle', { cx: '12', cy: '13', r: '7' }],
    ['path', { d: 'M12 10v3l2 2' }],
    ['path', { d: 'M5 5l2.5 -2' }],
    ['path', { d: 'M19 5l-2.5 -2' }],
  ],
  // Retention (clean minimal biological/vitality cell droplet — zero explicit NSFW graphics)
  droplets: [
    ['circle', { cx: '8.5', cy: '8.5', r: '3.6', fill: 'currentColor', fillOpacity: '0.25' }],
    ['path', { d: 'M11.3 11.3c2.4 1.2 2 4.1 4.2 5.2c1.6 0.8 2.8 2.1 3.7 3.8' }],
  ],
};

export function hasCleanBodyGlyph(id: HabitIconId): boolean {
  return Boolean(CLEAN_BODY_NODES[id]);
}

export const CleanBodyGlyphNodes: React.FC<{ id: HabitIconId }> = ({ id }) => {
  const nodes = CLEAN_BODY_NODES[id];
  if (!nodes) return null;
  return React.createElement(
    React.Fragment,
    null,
    nodes.map(([tag, attrs], idx) => React.createElement(tag, { key: idx, ...attrs }))
  );
};
