import { describe, it, expect, vi } from 'vitest'
import { useWishlistStore } from '../useWishlistStore'

const { putPayloads } = vi.hoisted(() => ({ putPayloads: [] as unknown[] }))

vi.mock('../useFetch', () => ({
  useFetch: () => ({
    put: (payload: unknown) => {
      putPayloads.push(payload)
      return {
        json: () =>
          Promise.resolve({ data: { value: {} }, error: { value: null } }),
      }
    },
    post: () => ({
      json: () =>
        Promise.resolve({ data: { value: {} }, error: { value: null } }),
    }),
  }),
}))

describe('composable: useWishlistStore', () => {
  it('provides state as undefined by default', () => {
    const { state } = useWishlistStore()
    expect(state.value).toBeUndefined()
  })

  it('provides isFinished as false by default', () => {
    const { isFinished } = useWishlistStore()
    expect(isFinished.value).toBe(false)
  })

  it('provides error as null by default', () => {
    const { error } = useWishlistStore()
    expect(error.value).toBeNull()
  })

  it('provides fetch function', () => {
    const { fetch } = useWishlistStore()
    expect(typeof fetch).toBe('function')
  })

  it('provides createWishlist function', () => {
    const { createWishlist } = useWishlistStore()
    expect(typeof createWishlist).toBe('function')
  })

  it('provides updateWishlist function', () => {
    const { updateWishlist } = useWishlistStore()
    expect(typeof updateWishlist).toBe('function')
  })

  it('provides deleteWishlist function', () => {
    const { deleteWishlist } = useWishlistStore()
    expect(typeof deleteWishlist).toBe('function')
  })

  it('provides createItem function', () => {
    const { createItem } = useWishlistStore()
    expect(typeof createItem).toBe('function')
  })

  it('provides updateItem function', () => {
    const { updateItem } = useWishlistStore()
    expect(typeof updateItem).toBe('function')
  })

  it('provides itemBought function', () => {
    const { itemBought } = useWishlistStore()
    expect(typeof itemBought).toBe('function')
  })

  it('provides itemDelete function', () => {
    const { itemDelete } = useWishlistStore()
    expect(typeof itemDelete).toBe('function')
  })

  it('provides filteredItems as computed', () => {
    const { filteredItems } = useWishlistStore()
    expect(Array.isArray(filteredItems.value)).toBe(true)
  })

  it('sends only updatable fields in the PUT payload (no id, items, imageFile)', async () => {
    const { state, updateWishlist } = useWishlistStore()
    state.value = {
      id: 'w-1',
      userId: 'u-1',
      public: false,
      title: 'Vincent',
      slugUrlText: 'vincent',
      description: '',
      imageSrc: '',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      items: [],
    }

    await updateWishlist({
      ...state.value,
      title: 'Vincent neu',
      imageSrc: 'data:image/jpeg;base64,AAAA',
    })

    expect(putPayloads).toHaveLength(1)
    const payload = putPayloads[0] as Record<string, unknown>
    expect(Object.keys(payload).sort()).toEqual([
      'description',
      'imageSrc',
      'public',
      'slugUrlText',
      'title',
    ])
    expect(payload.title).toBe('Vincent neu')
    expect(payload.imageSrc).toBe('data:image/jpeg;base64,AAAA')
    expect(payload.public).toBe(false)
  })
})
