<template>
  <div class="relative mb-8">
    <label class="mb-1 block w-full" :for="name"
      >{{ label }}<span v-if="required" class="text-red-500">*</span></label
    >
    <div
      class="flex h-24 w-full flex-row items-center space-x-10 rounded-md border-2 border-solid border-stone-300 bg-transparent px-2 outline-none dark:border-stone-700"
      :class="{
        'border-rose-500': !!errorMessage,
        'border-dotted bg-stone-200/20': showDropzone,
      }"
      @drop.prevent="handleDrop"
      @dragover.prevent="showDropzone = true"
      @dragleave.prevent="showDropzone = false"
    >
      <div class="h-20 w-20">
        <ImagePreview :src="value" class="h-full w-full" />
      </div>
      <div>
        <i18n-t
          keypath="components.file.text-dropzone"
          tag="p"
          for="components.file.text-dropzone-link"
        >
          <button
            class="cursor-pointer text-cyan-600"
            @click.prevent="fileInput.click()"
          >
            {{ t('components.file.text-dropzone-link') }}
          </button>
        </i18n-t>
        <input
          ref="fileInput"
          class="hidden"
          :name="name"
          :id="name"
          type="file"
          @change="handleChange"
        />
      </div>
    </div>
    <p class="absolute mt-2 text-sm text-rose-500" v-show="errorMessage">
      {{ errorMessage }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { useField } from 'vee-validate'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
type FileEventTarget = EventTarget & { files: FileList }
const fileInput = ref()
const showDropzone = ref(false)

const { t } = useI18n()

const props = defineProps({
  accept: {
    type: String,
    default: 'image/*',
  },
  value: {
    type: String,
    default: '',
  },
  name: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
  required: {
    type: Boolean,
    default: false,
  },
})

const { value, errorMessage, setErrors } = useField(props.name, undefined, {})

// Backend cap: wishlist.dto.ts MAX_IMAGE_DATA_URL_LENGTH = 100_000 chars.
// Leave headroom for the other fields inside the 100 KiB JSON body limit.
const MAX_IMAGE_DATA_URL_CHARS = 90_000
const MAX_IMAGE_DIMENSION = 200

// Downscale to the 200x200 thumbnail size and re-encode as JPEG so any
// source image stays inside the inline data-URL budget (high-entropy PNGs
// at 200x200 can hit ~215k chars). White background: JPEG has no alpha.
const reEncodeJpeg = (image: HTMLImageElement): string => {
  const scale = Math.min(
    1,
    MAX_IMAGE_DIMENSION / Math.max(image.width, image.height)
  )
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return ''
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.drawImage(image, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', 0.9)
}

const convertBase64 = (file: File): Promise<string | null> => {
  // Mirror the backend whitelist: SVG is an XSS vector outside <img> and is
  // rejected by the API — fail early with a clear field error instead of a
  // generic "saving failed" toast after the 400.
  if (file.type === 'image/svg+xml') {
    setErrors([t('components.form-wishlist.image-file.error-svg')])
    return Promise.resolve(null)
  }
  return new Promise((resolve, reject) => {
    const fileReader = new FileReader()
    fileReader.readAsDataURL(file)

    const image = new Image()
    fileReader.onload = () => {
      image.src = fileReader.result as string
      image.onload = function () {
        const rawUrl = fileReader.result as string
        // Small already-compliant image: keep the original bytes untouched.
        if (
          image.width <= MAX_IMAGE_DIMENSION &&
          image.height <= MAX_IMAGE_DIMENSION &&
          rawUrl.length <= MAX_IMAGE_DATA_URL_CHARS
        ) {
          return resolve(rawUrl)
        }

        // Otherwise downscale + re-encode; a failed encode surfaces the
        // existing size error instead of a broken value.
        let encoded = ''
        try {
          encoded = reEncodeJpeg(image)
        } catch {
          encoded = ''
        }
        if (!encoded || encoded.length > MAX_IMAGE_DATA_URL_CHARS) {
          setErrors([t('components.form-wishlist.image-file.error-image-size')])
          return resolve('')
        }
        resolve(encoded)
      }
    }

    fileReader.onerror = (error) => {
      reject(error)
    }
  })
}

const handleFile = async (file: File) => {
  const base64String = await convertBase64(file)
  if (base64String) value.value = base64String
}

const handleChange = async (event: Event) => {
  const file = (event.target as FileEventTarget).files[0]
  handleFile(file)
}
const handleDrop = async (event: DragEvent) => {
  showDropzone.value = false
  const droppedFiles = event.dataTransfer?.files
  if (!droppedFiles) return
  handleFile(droppedFiles[0])
}
</script>
