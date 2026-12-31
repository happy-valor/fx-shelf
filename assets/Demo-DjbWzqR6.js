var e=`<script setup lang="ts">
import ImageMagnifier from './ImageMagnifier.vue'
<\/script>

<template>
  <div class="demo">
    <ImageMagnifier :zoom="2.5" :lens-size="160" :edge-inset="10" data-fx-target>
      <svg class="map" viewBox="0 0 320 220" role="img" aria-label="地铁线路示意图">
        <g style="stroke: var(--fx-line, #d9dce1)" stroke-width="1" fill="none">
          <path d="M0 40h320M0 110h320M0 180h320" stroke-dasharray="2 6" />
        </g>
        <path d="M18 110H302" style="stroke: var(--fx-accent, #e5482d)" stroke-width="5" fill="none" stroke-linecap="round" />
        <path d="M90 30V190" style="stroke: var(--fx-ink, #16181d)" stroke-width="5" fill="none" stroke-linecap="round" />
        <path d="M150 30 250 190" style="stroke: color-mix(in srgb, var(--fx-ink, #16181d) 45%, transparent)" stroke-width="5" fill="none" stroke-linecap="round" />
        <g style="fill: var(--fx-surface, #fff)">
          <circle cx="18" cy="110" r="4" style="stroke: var(--fx-accent, #e5482d)" stroke-width="2" />
          <circle cx="302" cy="110" r="4" style="stroke: var(--fx-accent, #e5482d)" stroke-width="2" />
          <circle cx="90" cy="30" r="4" style="stroke: var(--fx-ink, #16181d)" stroke-width="2" />
          <circle cx="90" cy="58" r="4" style="stroke: var(--fx-ink, #16181d)" stroke-width="2" />
          <circle cx="90" cy="162" r="4" style="stroke: var(--fx-ink, #16181d)" stroke-width="2" />
          <circle cx="90" cy="190" r="4" style="stroke: var(--fx-ink, #16181d)" stroke-width="2" />
          <circle cx="155" cy="38" r="4" style="stroke: var(--fx-ink, #16181d)" stroke-width="2" />
          <circle cx="178" cy="74" r="4" style="stroke: var(--fx-ink, #16181d)" stroke-width="2" />
          <circle cx="238" cy="172" r="4" style="stroke: var(--fx-ink, #16181d)" stroke-width="2" />
          <circle cx="250" cy="190" r="4" style="stroke: var(--fx-ink, #16181d)" stroke-width="2" />
          <circle cx="90" cy="110" r="6.5" style="stroke: var(--fx-ink, #16181d)" stroke-width="2.5" />
          <circle cx="200" cy="110" r="6.5" style="stroke: var(--fx-ink, #16181d)" stroke-width="2.5" />
        </g>
        <g style="fill: var(--fx-ink, #16181d)" font-size="8.5" font-family="inherit">
          <text x="22" y="98">安铺</text>
          <text x="100" y="27">宣武门</text>
          <text x="100" y="61">丽心</text>
          <text x="100" y="113">崇文</text>
          <text x="100" y="165">望峰</text>
          <text x="100" y="193">南口</text>
          <text x="150" y="24">枫鸣</text>
          <text x="188" y="72">柏杨</text>
          <text x="210" y="106">交港</text>
          <text x="246" y="169">鹤洲</text>
          <text x="262" y="104">云栖</text>
          <text x="262" y="200">里仁</text>
        </g>
      </svg>
    </ImageMagnifier>
    <p class="tip">移动指针查看站点细节</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 10px;
  width: min(320px, 100%);
  max-width: 100%;
}
.map {
  display: block;
  width: 100%;
  height: auto;
}
.tip {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};