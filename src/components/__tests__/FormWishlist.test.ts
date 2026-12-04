import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import FormWishlist from '../FormWishlist.vue'
import { Wishlist } from '@/types'

const i18n = createI18n({ legacy: false, messages: {} })

const wishlist: Wishlist = {
  id: 'w-1',
  userId: 'u-1',
  public: false,
  title: 'Vincent',
  slugUrlText: 'vincent',
  description: '',
  imageSrc: '',
  items: [],
}

const mountForm = (props: { wishlist?: Wishlist } = {}) =>
  mount(FormWishlist, {
    global: { plugins: [i18n] },
    props,
  })

describe('FormWishlist', () => {
  it('copies imageFile into imageSrc and omits imageFile from the emitted payload', async () => {
    const wrapper = mountForm({ wishlist })

    wrapper.find<HTMLInputElement>('input[name="title"]').setValue('Vincent')
    wrapper
      .find<HTMLInputElement>('input[name="imageSrc"]')
      .setValue('data:image/jpeg;base64,AAAA')
    wrapper
      .find<HTMLInputElement>('input[name="slugUrlText"]')
      .setValue('vincent')

    await wrapper.find('form').trigger('submit')
    // vee-validate validates asynchronously across timer boundaries
    await new Promise((resolve) => setTimeout(resolve, 100))

    const updates = wrapper.emitted('update')
    expect(updates).toBeTruthy()
    const payload = updates![0][0] as Record<string, unknown>

    expect(payload.imageSrc).toBe('data:image/jpeg;base64,AAAA')
    expect(payload.title).toBe('Vincent')
    expect(payload.slugUrlText).toBe('vincent')
    expect(Object.keys(payload)).not.toContain('imageFile')
  })

  it('does not emit create when neither an image URL nor a file is provided', async () => {
    const wrapper = mountForm()

    wrapper
      .find<HTMLInputElement>('input[name="title"]')
      .setValue('Bildlose Liste')
    wrapper
      .find<HTMLInputElement>('input[name="slugUrlText"]')
      .setValue('bildlos')

    await wrapper.find('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(wrapper.emitted('create')).toBeUndefined()
  })

  it('allows editing a wishlist without touching the image fields', async () => {
    const wrapper = mountForm({ wishlist: { ...wishlist, imageSrc: 'x' } })

    // Only the title changes; imageSrc stays at its seeded value and must
    // not be re-required for an edit.
    wrapper.find<HTMLInputElement>('input[name="title"]').setValue('Neu')

    await wrapper.find('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(wrapper.emitted('update')).toBeTruthy()
  })
})
