var e=`<script setup lang="ts">
import SharedElementCard from './SharedElementCard.vue'

const articles = [
  {
    title: '冬储白菜的存放笔记',
    summary: '阳台温度低而不冻结的角落',
    body: '挑外叶完好的棵，根部朝下码在纸箱里，箱子离墙十厘米通风。夜里低于零下五度就盖一层旧棉被，白天掀开透气；翻查时只动上层，压坏的叶子当天吃掉。',
  },
  {
    title: '旧毛衣改猫窝',
    summary: '袖筒塞棉花就是现成的筒',
    body: '袖口缝合防跑棉，领口留作入口，垫一块裁下来的下摆当底。袖筒剪短到四十厘米，猫翻身刚好伸开；改完抖净碎棉再给猫用，线头全部藏进缝里。',
  },
  {
    title: '社区食堂周三菜单',
    summary: '本周新增小份饭可选',
    body: '周三中午供应红烧狮子头、清炒时蔬和紫菜蛋花汤，主食可点一两小份或二两大份。刷卡六折，六十五岁以上再减两元；开饭前十点半起可电话预留。',
  },
]
<\/script>

<template>
  <div class="demo">
    <SharedElementCard :items="articles" data-fx-target />
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  place-items: center;
  width: 100%;
}
.demo :deep(.fx-se) {
  width: min(280px, 100%);
}
</style>
`;export{e as default};