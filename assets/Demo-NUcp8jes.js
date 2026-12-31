var e=`<script setup lang="ts">
import { ref } from 'vue'
import RadioSlideCard from './RadioSlideCard.vue'

const options = [
  { value: 'standard', label: '标准配送', note: '免费' },
  { value: 'next', label: '次日达', note: '¥12' },
  { value: 'scheduled', label: '定时达', note: '¥20' },
]
const picked = ref('standard')
<\/script>

<template>
  <RadioSlideCard
    data-fx-target
    :options="options"
    v-model="picked"
    :slide-duration="420"
    :gap-stretch="1.24"
    :settle-scale="1.04"
  />
</template>
`;export{e as default};