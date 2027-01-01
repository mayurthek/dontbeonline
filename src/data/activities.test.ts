import { describe, expect, it } from 'vitest'
import { activities } from './activities'
import { categories, difficultyMeta, pointsFor } from './meta'

describe('activity catalogue', () => {
  it('ships 36 activities with unique slugs and ids', () => {
    expect(activities).toHaveLength(36)
    expect(new Set(activities.map((activity) => activity.slug)).size).toBe(36)
    expect(new Set(activities.map((activity) => activity.id)).size).toBe(36)
  })

  it('has six activities in every category', () => {
    for (const category of categories) {
      const count = activities.filter(
        (activity) => activity.category === category.value,
      ).length
      expect(count, category.label).toBe(6)
    }
  })

  it('awards the correct points for each difficulty', () => {
    for (const activity of activities) {
      expect(activity.points).toBe(pointsFor(activity.difficulty))
      expect(activity.points).toBe(difficultyMeta[activity.difficulty].points)
    }
  })

  it('keeps card copy short and instructions useful', () => {
    for (const activity of activities) {
      expect(activity.shortDescription.length).toBeLessThanOrEqual(140)
      expect(activity.instructions.length).toBeGreaterThanOrEqual(3)
      expect(activity.estimatedMinutes).toBeGreaterThan(0)
    }
  })

  it('features four activities and has a sane difficulty spread', () => {
    expect(activities.filter((activity) => activity.isFeatured)).toHaveLength(4)
    expect(activities.filter((activity) => activity.difficulty === 'extreme').length).toBeGreaterThanOrEqual(3)
  })
})
