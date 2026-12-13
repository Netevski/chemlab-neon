import { describe, expect, it } from 'vitest'
import { createInitialState, SAVE_VERSION } from '../src/game/logic'
import { exportSave, importSave, parseSaveJson } from '../src/game/storage'

describe('сейвы: экспорт/импорт и миграция', () => {
  it('round-trip сохраняет деньги, инвентарь и версию', () => {
    const state = { ...createInitialState(1_000), money: 1234, inventory: { C: 7, methane: 2 } }
    const imported = importSave(exportSave(state))
    expect(imported?.money).toBe(1234)
    expect(imported?.inventory).toEqual({ C: 7, methane: 2 })
    expect(imported?.version).toBe(SAVE_VERSION)
  })

  it('невалидный JSON и неподдерживаемая версия дают null', () => {
    expect(importSave('{oops')).toBeNull()
    expect(parseSaveJson(JSON.stringify({ version: 999, money: 10 }))).toBeNull()
    expect(parseSaveJson(JSON.stringify({ version: 0, money: 10 }))).toBeNull()
    expect(parseSaveJson('[]')).toBeNull()
    expect(parseSaveJson('"just a string"')).toBeNull()
  })

  it('сейв старой версии мигрирует и сохраняет прогресс, а не сбрасывает игру', () => {
    const imported = importSave(JSON.stringify({ version: 1, money: 777, inventory: { C: 3 } }))
    expect(imported?.money).toBe(777)
    expect(imported?.inventory.C).toBe(3)
    expect(imported?.equipment.gasGenerator).toBe(true)
    expect(imported?.orders).toHaveLength(3)
  })

  it('битые значения санитизируются вместо падения или NaN', () => {
    const imported = importSave(
      JSON.stringify({
        version: SAVE_VERSION,
        money: -50,
        crafted: 'x',
        orders: [
          { id: 'bad', itemId: 'nonexistent', qty: 1, reward: 10 },
          { broken: true },
        ],
        reactions: {
          0: { recipeId: 'nonexistent', startedAt: 0, endsAt: 10 },
          1: { recipeId: 'methane', startedAt: 10, endsAt: 5 },
        },
      }),
    )
    expect(imported?.money).toBe(0)
    expect(imported?.crafted).toBe(0)
    expect(imported?.reactions).toEqual({})
    expect(imported?.orders).toHaveLength(3)
  })

  it('активная реакция из валидного сейва сохраняется как есть', () => {
    const state = createInitialState(1_000)
    state.reactions = {
      0: { recipeId: 'methane', startedAt: 1000, endsAt: 16000, qty: 2, totalQty: 5 },
    }
    const imported = importSave(exportSave(state))
    expect(imported?.reactions[0]?.recipeId).toBe('methane')
    expect(imported?.reactions[0]?.qty).toBe(2)
    expect(imported?.reactions[0]?.totalQty).toBe(5)
  })
})
