<template>
  <div class="page-body">
    <div class="page-head">
      <h1 class="page-title">时光册</h1>
      <p class="page-sub">
        主角 <b>{{ hero }}</b> · 已收录 {{ filled }} 个月
      </p>
    </div>

    <div class="section" style="padding-top: 14px">
      <div v-for="y in years" :key="y.y">
        <div class="year-row">
          {{ y.y }}
          <span>{{ y.label }}</span>
        </div>
        <div class="month-grid">
          <div
            v-for="m in y.months"
            :key="m.m"
            class="month"
            :class="{ on: m.has, gap: !m.has }"
            @click="onMonth(y.y, m)"
          >
            {{ String(m.m).padStart(2, '0') }}
          </div>
        </div>
      </div>
    </div>

    <div class="section" style="padding-top: 22px">
      <van-button plain block round color="#e8833a" @click="onReFace">
        重新认一下脸
      </van-button>
    </div>

    <van-popup v-model:show="sheet" round position="bottom" :style="{ paddingBottom: '20px' }">
      <div class="sheet">
        <p class="sheet-title">{{ picked?.year }} 年 {{ picked?.month }} 月</p>
        <p class="sheet-desc" v-if="picked?.has">
          这个月自动选了一张。点进去可以看到全部命中{{ hero }}的照片，随手换一张。
        </p>
        <p class="sheet-desc" v-else>
          这个月没找到{{ hero }}的照片。可以自己从这月照片里指定一张，或者标成这月确实没有。
        </p>
        <van-button type="primary" block round color="#e8833a">
          {{ picked?.has ? '看看这个月的照片' : '手动指定一张' }}
        </van-button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { showToast } from 'vant'

const hero = ref('妈妈')

// 演示数据，接人脸识别后由扫描结果覆盖
const RULES = {
  2026: { gaps: [], label: '12 个月都齐' },
  2025: { gaps: [3, 7], label: '缺 3 月、7 月' },
  2024: { gaps: [], label: '12 个月都齐' },
  2023: { gaps: [1, 2, 11], label: '缺 3 个月' },
  2022: { gaps: [1, 2, 3, 4], label: '前四个月没有' },
  2021: { gaps: [], label: '12 个月都齐' },
  2020: { gaps: [6, 7, 8], label: '缺 3 个月' },
  2019: { gaps: [], label: '12 个月都齐' },
  2018: { gaps: [1, 2, 3, 4], label: '从 5 月开始' }
}

const years = computed(() =>
  Object.keys(RULES)
    .map(Number)
    .sort((a, b) => b - a)
    .map(y => ({
      y,
      label: RULES[y].label,
      months: Array.from({ length: 12 }, (_, i) => ({
        m: i + 1,
        has: !RULES[y].gaps.includes(i + 1)
      }))
    }))
)

const filled = computed(() =>
  years.value.reduce((sum, y) => sum + y.months.filter(m => m.has).length, 0)
)

const sheet = ref(false)
const picked = ref(null)

function onMonth(year, m) {
  picked.value = { year, month: String(m.m).padStart(2, '0'), has: m.has }
  sheet.value = true
}

function onReFace() {
  showToast('认脸功能下一步接上')
}
</script>

<style scoped>
.sheet {
  padding: 20px 20px 4px;
}

.sheet-title {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 600;
}

.sheet-desc {
  margin: 0 0 18px;
  font-size: 13px;
  color: var(--zj-ink2);
  line-height: 1.75;
}
</style>
