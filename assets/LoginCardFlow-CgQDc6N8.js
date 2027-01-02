var e=`<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

// 透传的 data-fx-target 落在登录按钮上，不落在整张卡的空白处
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** 登录按钮进度线从左到右的时长，单位毫秒 */
    submitDuration?: number
    /** 成功对勾和完成态停留时长，单位毫秒 */
    successHold?: number
    /** 失败回退和卡片恢复时长，单位毫秒 */
    errorRecover?: number
    /** 位移、缩放、退开幅度倍率，0 表示只切换状态 */
    motionScale?: number
  }>(),
  { submitDuration: 900, successHold: 1200, errorRecover: 600, motionScale: 1 },
)

type Phase = 'idle' | 'submit' | 'error' | 'success'
const phase = ref<Phase>('idle')
const email = ref('')
const password = ref('')
const showPw = ref(false)
const remember = ref(false)
const bouncing = ref(false)
const wipeKey = ref(0)

// 短划线按真实长度生成，锁定后不会被当成占位符
const dashes = computed(() => '— '.repeat(password.value.length).trim())

let timers: ReturnType<typeof setTimeout>[] = []
const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms))

function onSubmit() {
  if (phase.value !== 'idle') return
  phase.value = 'submit'
  // 没填邮箱或密码必定失败：真实产品里这一步换成服务端返回结果
  const ok = !!email.value && !!password.value
  later(Math.max(props.submitDuration, 0), () => {
    if (ok) {
      phase.value = 'success'
      later(Math.max(props.successHold, 0), () => (phase.value = 'idle'))
    } else {
      phase.value = 'error'
      later(Math.max(props.errorRecover, 320), () => (phase.value = 'idle'))
    }
  })
}

function togglePw() {
  if (phase.value !== 'idle') return
  showPw.value = !showPw.value
  if (showPw.value) wipeKey.value++ // 只在擦成明文时建遮罩，换 key 让连点也能重新擦
}

function toggleRemember() {
  if (phase.value !== 'idle') return
  remember.value = !remember.value
  bouncing.value = true
}

onBeforeUnmount(() => timers.forEach(clearTimeout))
<\/script>

<template>
  <form class="fx-lcf" :class="\`fx-lcf--\${phase}\`" :style="{ '--sub': \`\${submitDuration}ms\`, '--rec': \`\${errorRecover}ms\`, '--ms': motionScale }" @submit.prevent="onSubmit">
    <label class="fx-lcf__field" :class="{ 'is-filled': !!email }">
      <span class="fx-lcf__label">邮箱</span>
      <input type="email" v-model="email" autocomplete="email" />
    </label>
    <label class="fx-lcf__field" :class="{ 'is-filled': !!password }">
      <span class="fx-lcf__label">密码</span>
      <input :type="showPw ? 'text' : 'password'" v-model="password" autocomplete="current-password" />
      <span class="fx-lcf__dashes" aria-hidden="true">{{ dashes }}</span>
      <span v-if="wipeKey" :key="wipeKey" class="fx-lcf__veil" aria-hidden="true"></span>
      <button type="button" class="fx-lcf__eye" :class="{ 'is-on': showPw }" :disabled="phase !== 'idle'" :aria-label="showPw ? '隐藏密码' : '显示密码'" @click="togglePw">
        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
          <path d="M2 10c2.6-4 5.3-6 8-6s5.4 2 8 6c-2.6 4-5.3 6-8 6s-5.4-2-8-6Z" fill="none" stroke="currentColor" stroke-width="1.6" />
          <circle cx="10" cy="10" r="2.4" fill="none" stroke="currentColor" stroke-width="1.6" />
        </svg>
      </button>
    </label>
    <div class="fx-lcf__remember">
      <button type="button" class="fx-lcf__check" :class="{ 'is-on': remember }" role="checkbox" :aria-checked="remember" :disabled="phase !== 'idle'" @click="toggleRemember">
        <span class="fx-lcf__box" :class="{ 'is-bounce': bouncing }" @animationend="bouncing = false">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" pathLength="1" /></svg>
        </span>
      </button>
      <span class="fx-lcf__remember-label">记住我</span>
    </div>
    <button v-bind="$attrs" type="submit" class="fx-lcf__submit" :disabled="phase !== 'idle'">
      <span class="fx-lcf__text">登录</span>
      <span class="fx-lcf__bar" aria-hidden="true"></span>
      <svg class="fx-lcf__tick" viewBox="0 0 44 44" aria-hidden="true"><path d="M12 27 19 34 33 14" pathLength="1" /></svg>
      <span v-if="phase === 'error'" class="fx-lcf__fail">登录失败</span>
    </button>
    <span class="fx-lcf__divider" aria-hidden="true"></span>
    <div class="fx-lcf__social">
      <button type="button" class="fx-lcf__social-btn" style="--side:-1" :disabled="phase !== 'idle'" aria-label="圆形快捷登录"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /></svg></button>
      <button type="button" class="fx-lcf__social-btn" style="--side:0" :disabled="phase !== 'idle'" aria-label="方形快捷登录"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="3.5" y="3.5" width="13" height="13" /></svg></button>
      <button type="button" class="fx-lcf__social-btn" style="--side:1" :disabled="phase !== 'idle'" aria-label="三角快捷登录"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 3.5 16.5 15.5 3.5 15.5Z" /></svg></button>
    </div>
  </form>
</template>

<style scoped>
.fx-lcf, .fx-lcf * { box-sizing: border-box; }
.fx-lcf {
  position: relative; display: flex; flex-direction: column;
  width: min(280px, 100%); height: 280px; padding: 14px 18px;
  border: 1px solid var(--fx-line, #d9dce1); border-radius: 14px;
  background: var(--fx-surface, #fff); color: var(--fx-ink, #16181d);
  font-size: 13px; box-shadow: 0 12px 28px rgb(0 0 0 / 0.08);
  transition: height 320ms ease;
}
.fx-lcf--success { height: 274px; animation: fx-lcf-sink 480ms ease; }
.fx-lcf--error { animation: fx-lcf-shake 320ms cubic-bezier(0.36, 0.07, 0.19, 0.97); }
.fx-lcf__field {
  position: relative; display: block; height: 36px; margin-bottom: 12px;
  border: 1px solid var(--fx-line, #d9dce1); border-radius: 8px;
  transition: border-color 240ms ease;
}
.fx-lcf__field input {
  width: 100%; height: 100%; padding: 0 28px 0 10px;
  border: 0; background: none; font: inherit; color: inherit;
}
.fx-lcf__label {
  position: absolute; left: 7px; top: 8px; padding: 0 3px; pointer-events: none;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 60%, transparent);
  z-index: 1; line-height: 18px; transform-origin: left center;
  transform: translateY(0); transition: transform 220ms ease, color 220ms ease;
}
.fx-lcf__field.is-filled .fx-lcf__label,
.fx-lcf__field:focus-within .fx-lcf__label,
.fx-lcf--submit .fx-lcf__label,
.fx-lcf--success .fx-lcf__label { transform: translateY(-18px) scale(0.85); background: var(--fx-surface, #fff); }
.fx-lcf--submit .fx-lcf__label { transform: translate(2px, -18px) scale(0.85); color: var(--fx-accent, #e5482d); }
.fx-lcf--success .fx-lcf__label { color: var(--fx-accent, #e5482d); }
.fx-lcf--submit .fx-lcf__field, .fx-lcf--success .fx-lcf__field { border-color: var(--fx-accent, #e5482d); }
.fx-lcf__dashes {
  position: absolute; inset: 0; display: flex; align-items: center;
  padding-left: 10px; letter-spacing: 2px; background: var(--fx-surface, #fff);
  transform: scaleX(0); transform-origin: left; pointer-events: none;
  transition: transform 260ms ease;
}
.fx-lcf--submit .fx-lcf__dashes, .fx-lcf--success .fx-lcf__dashes { transform: scaleX(1); }
.fx-lcf__veil {
  position: absolute; inset: 0; background: var(--fx-surface, #fff);
  transform-origin: left; animation: fx-lcf-wipe 300ms ease forwards; pointer-events: none;
}
.fx-lcf__eye {
  position: absolute; right: 4px; top: 50%; display: grid; place-items: center;
  width: 26px; height: 26px; padding: 0; border: 0; border-radius: 6px; background: none;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  cursor: pointer; transform: translateY(-50%);
}
.fx-lcf__eye svg { transition: transform 260ms ease; }
.fx-lcf__eye.is-on svg { transform: rotateY(180deg); }
.fx-lcf__remember { display: flex; align-items: center; gap: 8px; height: 22px; margin-bottom: 8px; }
.fx-lcf__check { display: flex; align-items: center; padding: 2px; border: 0; background: none; cursor: pointer; }
.fx-lcf__remember-label { color: color-mix(in srgb, var(--fx-ink, #16181d) 70%, transparent); }
.fx-lcf__box {
  display: block; width: 16px; height: 16px;
  border: 1.5px solid color-mix(in srgb, var(--fx-ink, #16181d) 45%, var(--fx-surface, #fff)); border-radius: 4px;
  transition: border-color 200ms ease, transform 200ms ease;
}
.fx-lcf__check.is-on .fx-lcf__box { border-color: var(--fx-accent, #e5482d); }
.fx-lcf__box svg path {
  fill: none; stroke: var(--fx-accent, #e5482d); stroke-width: 2; stroke-linecap: round;
  stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset 240ms ease;
}
.fx-lcf__check.is-on .fx-lcf__box svg path { stroke-dashoffset: 0; }
.fx-lcf__box.is-bounce { animation: fx-lcf-pop 260ms ease; }
.fx-lcf--submit .fx-lcf__check:not(.is-on) .fx-lcf__box { transform: scale(0.88); }
.fx-lcf__submit {
  position: relative; flex: 1; min-height: 0; border: 0; border-radius: 10px;
  background: var(--fx-accent, #e5482d); color: var(--fx-ink, #16181d);
  font: inherit; font-weight: 700; font-size: 15px; cursor: pointer;
}
.fx-lcf__text { display: inline-block; transition: transform 260ms ease, opacity 260ms ease; }
.fx-lcf--submit .fx-lcf__text, .fx-lcf--error .fx-lcf__text, .fx-lcf--success .fx-lcf__text { transform: translateY(8px); opacity: 0; }
.fx-lcf__bar {
  position: absolute; left: 12px; right: 12px; bottom: 10px; height: 2px;
  background: color-mix(in srgb, var(--fx-accent, #e5482d) 40%, var(--fx-surface, #fff));
  transform: scaleX(0); transform-origin: left;
  transition: transform var(--sub, 900ms) cubic-bezier(0.35, 0, 0.25, 1);
}
.fx-lcf--submit .fx-lcf__bar { transform: scaleX(1); }
.fx-lcf--error .fx-lcf__bar { transform: scaleX(0); transition-duration: var(--rec, 600ms); transition-timing-function: ease-in; }
.fx-lcf--success .fx-lcf__bar { transform: scaleX(0); transform-origin: center; transition-duration: 240ms; }
.fx-lcf__tick { position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; transform: translate(-50%, -50%); }
.fx-lcf__tick path {
  fill: none; stroke: var(--fx-ink, #16181d); stroke-width: 3; stroke-linecap: round;
  stroke-dasharray: 1; stroke-dashoffset: 1;
  transition: stroke-dashoffset 360ms cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-lcf--success .fx-lcf__tick path { stroke-dashoffset: 0; }
.fx-lcf__fail {
  position: absolute; right: 12px; bottom: 6px; font-size: 11.5px; font-weight: 600;
  color: color-mix(in srgb, var(--fx-ink, #16181d) 75%, transparent);
  animation: fx-lcf-fade 240ms ease both;
}
.fx-lcf__divider {
  display: block; height: 1px; margin: 12px 0; background: var(--fx-line, #d9dce1);
  transform: scaleX(1); transition: transform 300ms ease;
}
.fx-lcf--submit .fx-lcf__divider, .fx-lcf--success .fx-lcf__divider { transform: scaleX(0); }
.fx-lcf__social { display: flex; justify-content: center; gap: 16px; }
.fx-lcf__social-btn {
  --push: 0px;
  display: grid; place-items: center; width: 36px; height: 36px;
  border: 1px solid var(--fx-line, #d9dce1); border-radius: 50%;
  background: var(--fx-surface, #fff);
  color: color-mix(in srgb, var(--fx-ink, #16181d) 65%, transparent);
  cursor: pointer; transform: translateX(calc(var(--side, 0) * var(--push) * var(--ms, 1)));
  transition: transform 320ms ease, opacity 320ms ease;
}
.fx-lcf__social-btn svg { fill: none; stroke: currentColor; stroke-width: 1.8; }
.fx-lcf--submit .fx-lcf__social-btn { --push: 6px; opacity: 0.35; }
.fx-lcf--success .fx-lcf__social-btn { --push: 12px; opacity: 0; }
.fx-lcf__submit:disabled, .fx-lcf__eye:disabled, .fx-lcf__check:disabled, .fx-lcf__social-btn:disabled { cursor: default; }
.fx-lcf__submit:focus-visible, .fx-lcf__eye:focus-visible, .fx-lcf__check:focus-visible, .fx-lcf__social-btn:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: 2px; }
.fx-lcf__field input:focus-visible { outline: 2px solid var(--fx-accent, #e5482d); outline-offset: -2px; border-radius: 7px; }
@keyframes fx-lcf-shake {
  20% { transform: translateX(calc(-10px * var(--ms, 1))); }
  45% { transform: translateX(calc(8px * var(--ms, 1))); }
  70% { transform: translateX(calc(-4px * var(--ms, 1))); }
}
@keyframes fx-lcf-sink { 40% { transform: translateY(calc(2px * var(--ms, 1))); } }
@keyframes fx-lcf-pop { 45% { transform: scale(calc(1 - 0.08 * var(--ms, 1))); } }
@keyframes fx-lcf-wipe { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@keyframes fx-lcf-fade { from { opacity: 0; transform: translateX(8px); } }
@media (prefers-reduced-motion: reduce) {
  .fx-lcf, .fx-lcf * { transition: none !important; animation: none !important; }
}
</style>
`;export{e as default};