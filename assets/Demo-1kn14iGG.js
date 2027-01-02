var e=`<script setup lang="ts">
import ImageRevealWipe from './ImageRevealWipe.vue'
<\/script>

<template>
  <div class="demo">
    <ImageRevealWipe data-fx-target class="thumb">
      <template #top>
        <svg viewBox="0 0 320 200" aria-hidden="true">
          <rect x="0" y="0" width="320" height="150" style="fill: color-mix(in srgb, var(--fx-ink, #16181d) 9%, var(--fx-surface, #fff))" />
          <rect x="0" y="150" width="320" height="50" style="fill: color-mix(in srgb, var(--fx-ink, #16181d) 24%, var(--fx-surface, #fff))" />
          <rect x="0" y="146" width="320" height="4" style="fill: var(--fx-line, #d9dce1)" />
          <!-- 空墙上的窗光，让第一张不至于全白 -->
          <polygon points="18,146 96,146 132,36 54,36" style="fill: color-mix(in srgb, var(--fx-ink, #16181d) 9%, transparent)" />
        </svg>
      </template>
      <template #bottom>
        <svg viewBox="0 0 320 200" aria-hidden="true">
          <rect x="0" y="0" width="320" height="150" style="fill: color-mix(in srgb, var(--fx-ink, #16181d) 9%, var(--fx-surface, #fff))" />
          <rect x="0" y="150" width="320" height="50" style="fill: color-mix(in srgb, var(--fx-ink, #16181d) 24%, var(--fx-surface, #fff))" />
          <rect x="0" y="146" width="320" height="4" style="fill: var(--fx-line, #d9dce1)" />
          <polygon points="18,146 96,146 132,36 54,36" style="fill: color-mix(in srgb, var(--fx-ink, #16181d) 9%, transparent)" />
          <!-- 挂画：框用线条色，画面用文字色调深浅 -->
          <rect x="170" y="34" width="86" height="64" rx="2" style="fill: var(--fx-surface, #fff); stroke: var(--fx-ink, #16181d); stroke-width: 4" />
          <path d="M176 92 L204 60 L220 78 L236 52 L250 92 Z" style="fill: color-mix(in srgb, var(--fx-ink, #16181d) 45%, var(--fx-surface, #fff))" />
          <circle cx="240" cy="52" r="7" style="fill: color-mix(in srgb, var(--fx-ink, #16181d) 25%, var(--fx-surface, #fff))" />
          <!-- 植物：盆是线条色，叶用文字色调深浅 -->
          <g style="fill: none; stroke: color-mix(in srgb, var(--fx-ink, #16181d) 55%, var(--fx-surface, #fff)); stroke-width: 4; stroke-linecap: round">
            <path d="M86 128 C 70 106 72 88 82 74" />
            <path d="M86 128 C 88 100 100 88 112 80" />
            <path d="M86 128 C 78 112 64 106 52 102" />
          </g>
          <path d="M66 128 L106 128 L100 156 L72 156 Z" style="fill: var(--fx-accent, #e5482d)" />
          <ellipse cx="86" cy="156" rx="16" ry="4" style="fill: rgb(0 0 0 / 0.10)" />
        </svg>
      </template>
    </ImageRevealWipe>
    <p class="hint">悬停查看布置</p>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  justify-items: center;
  gap: 10px;
  width: min(320px, 100%);
}
.thumb {
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
}
.hint {
  margin: 0;
  font-size: 12px;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, var(--fx-surface, #fff));
}
</style>
`;export{e as default};