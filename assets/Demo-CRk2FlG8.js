var e=`<script setup lang="ts">
import StickyNavShrink from './StickyNavShrink.vue'
<\/script>

<template>
  <!-- 固定高度的滚动容器：吸顶和收窄都在里面发生，链接在导航条内部横向滚动 -->
  <div class="demo" data-fx-target tabindex="0" aria-label="组件库文档页，向下滚动查看导航收窄">
    <StickyNavShrink>
      <template #brand>组件库</template>
      <a href="#doc">文档</a>
      <a href="#demo">示例</a>
      <a href="#changelog">更新</a>
    </StickyNavShrink>
    <p class="demo__tip">向下滚动查看导航收窄</p>
    <div class="demo__body" aria-hidden="true">
      <p class="demo__heading">快速开始</p>
      <p class="demo__line">安装依赖后在页面里引入组件</p>
      <p class="demo__line">按 props 调整尺寸与节奏</p>
      <p class="demo__line">深色主题自动跟随四个颜色变量</p>
      <p class="demo__heading">常用写法</p>
      <p class="demo__line">导航放在能滚动的容器最上面</p>
      <p class="demo__line">链接多的时候在导航里横向滑</p>
      <p class="demo__line">向上滚回顶部会恢复原来的高度</p>
      <p class="demo__heading">更新记录</p>
      <p class="demo__line">收窄时品牌字号跟着变小</p>
      <p class="demo__line">减弱动态时直接切换，不再过渡</p>
      <p class="demo__line">手机上点击区域不小于 44 像素</p>
    </div>
  </div>
</template>

<style scoped>
.demo {
  /* 加宽到舒展态导航全宽能放下，末项不被切 */
  width: min(368px, 100%);
  height: 272px;
  overflow-y: auto;
  overscroll-behavior: contain;
  box-sizing: border-box;
  border-radius: 12px;
  border: 1px solid var(--fx-line, #d9dce1);
  background: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff));
  scrollbar-width: none;
}
.demo::-webkit-scrollbar {
  display: none;
}
.demo__tip {
  margin: 14px 16px 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
.demo__body {
  padding: 16px;
}
.demo__heading {
  margin: 18px 0 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--fx-ink, #16181d);
}
.demo__line {
  margin: 0 0 10px;
  font-size: 12px;
  line-height: 1.6;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};