<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { loadDemo } from '../registry'

const props = defineProps<{ slug: string }>()
const loader = loadDemo(props.slug)
const Demo = loader ? defineAsyncComponent(loader) : null
</script>

<template>
  <div class="bare" data-stage>
    <component :is="Demo" v-if="Demo" />
  </div>
</template>

<style scoped>
.bare {
  display: grid;
  place-items: center;
  min-height: 100vh;
  padding: 24px;
}
</style>
