var e=`<script setup lang="ts">
import { ref } from 'vue'
import CascadeSelect from './CascadeSelect.vue'

const regions = [
  {
    label: '广东省',
    value: 'gd',
    children: [
      {
        label: '深圳市',
        value: 'sz',
        children: [
          { label: '南山区', value: 'nsq' },
          { label: '福田区', value: 'ftq' },
        ],
      },
      {
        label: '广州市',
        value: 'gz',
        children: [
          { label: '天河区', value: 'thq' },
          { label: '越秀区', value: 'yxq' },
        ],
      },
    ],
  },
  {
    label: '浙江省',
    value: 'zj',
    children: [
      {
        label: '杭州市',
        value: 'hz',
        children: [
          { label: '西湖区', value: 'xhq' },
          { label: '拱墅区', value: 'gsq' },
        ],
      },
      {
        label: '宁波市',
        value: 'nb',
        children: [
          { label: '海曙区', value: 'hsq' },
          { label: '江北区', value: 'jbq' },
        ],
      },
    ],
  },
]

const area = ref('')
<\/script>

<template>
  <div class="demo">
    <span class="demo__label">收货地区</span>
    <CascadeSelect
      v-model="area"
      data-fx-target
      class="demo__field"
      :options="regions"
      placeholder="请选择省 / 市 / 区"
    />
  </div>
</template>

<style scoped>
.demo {
  width: min(320px, 100%);
  display: grid;
  justify-items: start;
  gap: 8px;
}
.demo__label {
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
}
/* 面板向右溢出的部分由外层卡片裁掉，列本身已按可用宽度压缩 */
.demo__field {
  width: 100%;
}
</style>
`;export{e as default};