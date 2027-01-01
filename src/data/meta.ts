import type { Category, Difficulty } from '../types'

export interface CategoryMeta {
  value: Category
  label: string
  short: string
  blurb: string
  panel: string
  dot: string
}

export const categories: CategoryMeta[] = [
  {
    value: 'outdoors',
    label: 'Outdoors',
    short: 'OUT',
    blurb: 'Air, daylight, and somewhere that is not your room.',
    panel: 'bg-moss text-paper',
    dot: 'bg-moss',
  },
  {
    value: 'fitness',
    label: 'Fitness',
    short: 'MOVE',
    blurb: 'Use the body you have been ignoring.',
    panel: 'bg-clay text-paper',
    dot: 'bg-clay',
  },
  {
    value: 'creative',
    label: 'Creative',
    short: 'MAKE',
    blurb: 'Make a small thing with your hands.',
    panel: 'bg-acid text-ink',
    dot: 'bg-acid',
  },
  {
    value: 'social',
    label: 'Social',
    short: 'WITH',
    blurb: 'Talk to a human, in person or on the phone.',
    panel: 'bg-ink text-paper',
    dot: 'bg-ink',
  },
  {
    value: 'exploration',
    label: 'Exploration',
    short: 'GO',
    blurb: 'Somewhere familiar, looked at properly.',
    panel: 'bg-[#E7E2D2] text-ink',
    dot: 'bg-moss',
  },
  {
    value: 'personal',
    label: 'Personal',
    short: 'YOU',
    blurb: 'Small repairs to your own attention span.',
    panel: 'bg-clay/20 text-ink',
    dot: 'bg-clay',
  },
]

export const categoryMeta = Object.fromEntries(
  categories.map((category) => [category.value, category]),
) as Record<Category, CategoryMeta>

export interface DifficultyMeta {
  value: Difficulty
  label: string
  points: number
  blurb: string
}

export const difficulties: DifficultyMeta[] = [
  { value: 'easy', label: 'Easy', points: 10, blurb: 'Little effort, real payoff.' },
  { value: 'medium', label: 'Medium', points: 25, blurb: 'A little planning required.' },
  { value: 'hard', label: 'Hard', points: 50, blurb: 'You will remember doing it.' },
  { value: 'extreme', label: 'Extreme', points: 100, blurb: 'A proper day out of your comfort zone.' },
]

export const difficultyMeta = Object.fromEntries(
  difficulties.map((difficulty) => [difficulty.value, difficulty]),
) as Record<Difficulty, DifficultyMeta>

export function pointsFor(difficulty: Difficulty): number {
  return difficultyMeta[difficulty].points
}

export function categoryLabel(category: Category): string {
  return categoryMeta[category].label
}
