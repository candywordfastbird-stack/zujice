<template>
  <div class="page-body">
    <div class="page-head">
      <h1 class="page-title">省份收集册</h1>
      <p class="page-sub">
        已点亮 <b>{{ lit }}</b> / {{ total }} 个省级行政区
      </p>
      <van-progress
        :percentage="ratio"
        stroke-width="3"
        color="#e8833a"
        track-color="#f2f3f4"
        :show-pivot="false"
        style="margin-top: 12px"
      />
    </div>

    <div class="seg">
      <button :class="{ on: view === 'grid' }" @click="view = 'grid'">收集册</button>
      <button :class="{ on: view === 'map' }" @click="view = 'map'">地图</button>
    </div>

    <template v-if="view === 'grid'">
      <div class="section">
        <div class="prov-grid">
          <div
            v-for="p in provinces"
            :key="p.code"
            class="prov"
            :class="{ on: p.lit }"
            @click="onPick(p)"
          >
            <span>{{ p.name }}</span>
            <span v-if="p.lit" class="mark"></span>
          </div>
        </div>
      </div>

      <div class="section" style="padding-top: 22px">
        <van-button
          type="primary"
          block
          round
          color="#e8833a"
          :loading="scanning"
          loading-text="正在看照片…"
          @click="onScan"
        >
          扫描相册，自动点亮
        </van-button>
        <p class="scan-note">{{ scanHint }}</p>
      </div>
    </template>

    <template v-else>
      <ChinaMap :provinces="provinces" @pick="onPick" />
      <p class="map-hint">点亮的省份是暖橙色，点一下看这个省的照片</p>
    </template>

    <van-popup v-model:show="sheet" round position="bottom" :style="{ paddingBottom: '20px' }">
      <div class="sheet">
        <p class="sheet-title">用照片点亮 {{ current?.name }}</p>
        <p class="sheet-desc">
          选一张在{{ current?.name }}拍的照片，它会成为这个省的封面。照片只在手机上读取，不会上传。
        </p>
        <van-button type="primary" block round color="#e8833a">从相册选一张</van-button>
        <van-button plain block round style="margin-top: 10px" color="#e8833a">
          照片没位置信息，手动确认
        </van-button>
      </div>
    </van-popup>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      multiple
      hidden
      @change="onFiles"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { showToast } from 'vant'
import ChinaMap from '../components/ChinaMap.vue'
import { PROVINCES, TOTAL } from '../data/provinces.js'
import { isNative, scanNative, scanFiles } from '../services/photoLibrary.js'
import { locateProvince } from '../services/geo.js'

const STORAGE_KEY = 'zujice.lit'

function loadProvinces() {
  const base = PROVINCES.map(p => ({ ...p }))
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const codes = JSON.parse(raw)
      base.forEach(p => {
        p.lit = codes.includes(p.code)
      })
    }
  } catch (e) {
    // 读不出来就用默认的演示状态
  }
  return base
}

function save() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(provinces.value.filter(p => p.lit).map(p => p.code))
    )
  } catch (e) {
    // 存不进去也不影响这次使用
  }
}

const provinces = ref(loadProvinces())
const view = ref('grid')
const sheet = ref(false)
const current = ref(null)
const scanning = ref(false)
const fileInput = ref(null)

const total = TOTAL
const lit = computed(() => provinces.value.filter(p => p.lit).length)
const ratio = computed(() => Math.round((lit.value / total) * 100))
const scanHint = computed(() =>
  isNative
    ? '扫一遍手机里的照片，按拍摄位置点亮省份'
    : '浏览器预览版，选几张带位置的照片先试试'
)

function onPick(p) {
  current.value = p
  sheet.value = true
}

async function onScan() {
  if (!isNative) {
    fileInput.value && fileInput.value.click()
    return
  }

  scanning.value = true
  try {
    const photos = await scanNative()
    applyPhotos(photos)
  } catch (e) {
    showToast(e && e.message ? e.message : '扫描失败')
  } finally {
    scanning.value = false
  }
}

async function onFiles(e) {
  const files = Array.from((e.target && e.target.files) || [])
  if (!files.length) return

  scanning.value = true
  try {
    const photos = await scanFiles(files)
    applyPhotos(photos)
  } finally {
    scanning.value = false
    if (e.target) e.target.value = ''
  }
}

function applyPhotos(photos) {
  const hit = new Set()
  let located = 0

  for (const ph of photos) {
    if (typeof ph.lat !== 'number' || typeof ph.lng !== 'number') continue
    const full = locateProvince(ph.lng, ph.lat)
    if (!full) continue
    located++
    hit.add(full)
  }

  let newly = 0
  provinces.value.forEach(p => {
    if (hit.has(p.full) && !p.lit) {
      p.lit = true
      newly++
    }
  })

  save()
  showToast(`看了 ${photos.length} 张，${located} 张有位置，点亮 ${newly} 个省`)
}

// 开发时用 ?testscan=1 直接喂三张坐标，省得手动选图（构建后不生效）
onMounted(() => {
  if (import.meta.env.DEV && location.search.includes('testscan')) {
    applyPhotos([
      { lat: 39.9042, lng: 116.4074 },
      { lat: 26.8721, lng: 100.233 },
      { lat: 39.4704, lng: 75.9898 }
    ])
  }
})
</script>

<style scoped>
.seg {
  display: flex;
  gap: 6px;
  padding: 12px 18px 0;
}

.seg button {
  flex: 1;
  padding: 9px 0;
  border: none;
  border-radius: 9px;
  background: #f2f3f4;
  color: var(--zj-ink2);
  font-size: 13.5px;
  font-family: inherit;
  transition: all 0.15s;
}

.seg button.on {
  background: var(--zj-brand-soft);
  color: var(--zj-brand-deep);
  font-weight: 500;
}

.map-hint {
  margin: 12px 20px 0;
  text-align: center;
  font-size: 12px;
  color: var(--zj-ink3);
}

.scan-note {
  margin: 10px 0 0;
  text-align: center;
  font-size: 12px;
  color: var(--zj-ink3);
}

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
