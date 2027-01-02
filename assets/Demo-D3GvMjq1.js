var e=`<script setup lang="ts">
import RadialShatter from './RadialShatter.vue'
<\/script>

<template>
  <!-- 滚动类：data-fx-target 放在能滚的容器上。商品卡静止时正好在容器中线（±10% 带内），往下滚一节触发炸开 -->
  <div class="demo" data-fx-target>
    <div class="demo__lead"></div>
    <RadialShatter :radius="64" class="demo__shatter">
      <div class="demo__card">
        <!-- CSS/SVG 产品图：充电盒用文字色调深浅描边，强调色只点电量灯 -->
        <svg viewBox="0 0 200 150" width="200" height="150" role="img" aria-label="无线耳机充电盒">
          <ellipse class="shadow" cx="100" cy="133" rx="58" ry="8" />
          <defs>
            <linearGradient id="fx-rs-case" x1="0" y1="0" x2="0" y2="1">
              <stop class="g0" offset="0" />
              <stop class="g1" offset="1" />
            </linearGradient>
          </defs>
          <rect class="body" x="43" y="38" width="114" height="84" rx="26" fill="url(#fx-rs-case)" />
          <path class="seam" d="M46 62 H154" />
          <path class="hinge" d="M92 56 H108" />
          <rect class="bud" x="63" y="46" width="26" height="8" rx="4" />
          <rect class="bud" x="111" y="46" width="26" height="8" rx="4" />
          <circle class="led" cx="100" cy="100" r="3.5" />
        </svg>
        <p class="demo__name">降噪耳机</p>
      </div>
    </RadialShatter>
    <div class="demo__tail"></div>
  </div>
</template>

<style scoped>
.demo {
  width: min(420px, 100%);
  height: 280px;
  box-sizing: border-box;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  border: 1px solid var(--fx-line, #d9dce1);
  border-radius: 14px;
  background: color-mix(in srgb, var(--fx-ink, #16181d) 4%, var(--fx-surface, #fff));
  color: var(--fx-ink, #16181d);
}
.demo::-webkit-scrollbar { display: none; }
/* 上下留白把商品卡顶到容器中线；尾高只留一小截，滚到底碎片也不会被裁 */
.demo__lead { height: 52px; }
.demo__tail { height: 70px; }
.demo__shatter {
  display: block;
  width: 240px;
  max-width: calc(100% - 32px);
  margin: 0 auto;
}
.demo__card { text-align: center; }
.demo__card svg {
  display: block;
  width: 200px;
  height: auto;
  max-width: 100%;
  margin: 0 auto;
}
.shadow { fill: rgb(0 0 0 / 0.08); }
.g0 { stop-color: color-mix(in srgb, var(--fx-ink, #16181d) 5%, var(--fx-surface, #fff)); }
.g1 { stop-color: color-mix(in srgb, var(--fx-ink, #16181d) 15%, var(--fx-surface, #fff)); }
.body { stroke: color-mix(in srgb, var(--fx-ink, #16181d) 55%, transparent); stroke-width: 2; }
.seam { stroke: color-mix(in srgb, var(--fx-ink, #16181d) 35%, transparent); stroke-width: 2; }
.hinge { stroke: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent); stroke-width: 3; stroke-linecap: round; }
.bud { fill: color-mix(in srgb, var(--fx-ink, #16181d) 22%, transparent); }
.led { fill: var(--fx-accent, #e5482d); }
.demo__name {
  margin: 8px 0 0;
  font-size: 13px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
}
</style>
`;export{e as default};