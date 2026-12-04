<template>
  <div class="flex w-full flex-col justify-between space-y-2">
    <form @submit="onSubmit" class="w-full flex-col">
      <InputText
        name="title"
        type="text"
        required
        :value="wishlist?.title"
        :label="t('components.form-wishlist.title.label')"
      />
      <InputToggle
        name="public"
        :value="wishlist?.public"
        :label="t('components.form-wishlist.public.label')"
      />
      <InputTextArea
        name="description"
        type="text"
        :value="wishlist?.description"
        height-class="h-20"
        :label="t('components.form-wishlist.description.label')"
      />
      <InputText
        name="imageSrc"
        type="text"
        :value="wishlist?.imageSrc"
        :label="t('components.form-wishlist.image-src.label')"
      />
      <InputFile
        name="imageFile"
        :label="t('components.form-wishlist.image-file.label')"
      />
      <InputText
        name="slugUrlText"
        type="text"
        required
        :value="wishlist?.slugUrlText"
        :label="t('components.form-wishlist.slug-text.label')"
      />
      <ButtonBase
        class="h-12 w-full"
        mode="primary"
        :disabled="!meta.valid"
        :icon="IconSave"
        >{{ t('components.form-wishlist.submit.text') }}</ButtonBase
      >
    </form>
    <ButtonBase
      v-if="wishlist?.id"
      class="h-12 w-full"
      mode="danger"
      @click.prevent="() => emits('delete')"
      :icon="IconDelete"
      >{{ t('components.form-wishlist.delete-button.text') }}</ButtonBase
    >
  </div>
</template>

<script setup lang="ts">
import { Wishlist } from '@/types'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import IconSave from '@/components/icons/IconSave.vue'
import IconDelete from '@/components/icons/IconDelete.vue'
import { object, string, boolean } from 'yup'

const props = defineProps<{
  wishlist?: Wishlist
}>()

const emits = defineEmits(['create', 'update', 'delete'])

const { t } = useI18n()

const schema = object({
  title: string().required(t('components.form-wishlist.title.error-requried')),
  public: boolean(),
  description: string().max(
    300,
    t('components.form-wishlist.description.error-max')
  ),
  slugUrlText: string()
    .required(t('components.form-wishlist.slug-text.error-requried'))
    .matches(/^[\w-]+$/, t('components.form-wishlist.slug-text.error-regex')),
  imageSrc: string().test(
    'image-source',
    t('components.form-wishlist.image-src.error-missing'),
    function (value) {
      // Creating needs one image source (URL or file). Editing exempts the
      // pair so plain title/slug updates never get stuck on a missing image.
      if (props.wishlist?.id) return true
      return Boolean(value || this.parent.imageFile)
    }
  ),
  imageFile: string(),
})

const { handleSubmit, meta } = useForm({
  validationSchema: schema,
})

const onSubmit = handleSubmit((values) => {
  values.imageSrc = values.imageFile || values.imageSrc
  // imageFile is input-only: never send it to the API (strict Zod schemas
  // reject unrecognized keys). The data URL already lives in imageSrc.
  const { imageFile: _imageFile, ...payload } = values
  if (props.wishlist?.id) {
    emits('update', payload)
  } else {
    emits('create', payload)
  }
})
</script>
