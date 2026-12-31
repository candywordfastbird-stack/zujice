<template>
  <div class="page-body">
    <div class="page-head">
      <h1 class="page-title">时光册</h1>
      <p class="page-sub" v-if="hero">
        主角已记住 · 已收录 <b>{{ filled }}</b> 个月
      </p>
      <p class="page-sub" v-else>先告诉程序，主角是谁</p>
      <p class="facetest" v-if="faceTestResult">{{ faceTestResult }}</p>
    </div>

    <!-- 还没定主角 -->
    <div v-if="phase === 'idle'" class="setup">
      <div class="setup-badge">1</div>
      <h3>挑几张主角的正面照</h3>
      <p>从相册里选 3 到 5 张这个人的照片，要正脸、清楚，最好跨几年，把不同时期的样子都给它看。</p>
      <van-button type="primary" block round color="#e8833a" @click="pickHero">
        从相册选照片
      </van-button>
      <p class="setup-tip">这几张照片只在手机里算，不会上传</p>
      <input
        ref="heroInput"
        type="file"
        accept="image/*"
        multiple
        hidden
        @change="onHeroFiles"
      />
    </div>

    <!-- 有主角，未扫描 -->
    <div v-else-if="phase === 'ready'" class="setup">
      <div v-if="hero && hero.avatar" class="hero-face">
        <img :src="hero.avatar" alt="主角参考照" />
      </div>
      <h3>主角记住了</h3>
      <p>现在去翻相册，把过去这些年里这个人的照片一个月一个月找出来。</p>
      <van-button type="primary" block round color="#e8833a" @click="startScan">
        开始扫描
      </van-button>
      <p class="setup-tip" v-if="!isNative">浏览器预览版：会弹出选文件，挑几张照片试试</p>
      <p class="setup-tip" v-else>相册里照片多的话，第一次要等几分钟</p>
      <input
        ref="scanInput"
        type="file"
        accept="image/*"
        multiple
        hidden
        @change="onScanFiles"
      />
      <div class="setup-link" @click="resetHero">换一个主角</div>
    </div>

    <!-- 扫描进度 -->
    <div v-else-if="phase === 'scanning'" class="progress-wrap">
      <p class="progress-label">{{ progress.label }}</p>
      <van-progress
        :percentage="percent"
        stroke-width="4"
        color="#e8833a"
        track-color="#f2f3f4"
        :show-pivot="false"
      />
      <p class="progress-num">{{ progress.cur }} / {{ progress.total }}</p>
    </div>

    <!-- 结果 -->
    <template v-else>
      <div class="section" style="padding-top: 14px">
        <div v-for="g in groups" :key="g.year">
          <div class="year-row">
            {{ g.year }}
            <span>{{ g.filled }} / 12 个月</span>
          </div>
          <div class="month-grid">
            <div
              v-for="c in g.cells"
              :key="c.key"
              class="month"
              :class="{ on: !!c.thumb, gap: !c.thumb }"
              @click="onMonth(c)"
            >
              <img v-if="c.thumb" :src="c.thumb" :alt="c.key" />
              <span class="mn">{{ c.m }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="section" style="padding-top: 22px">
        <van-button plain block round color="#e8833a" @click="startScan">
          重新扫描
        </van-button>
        <div class="setup-link" style="margin-top: 14px" @click="resetHero">
          换一个主角
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { showToast } from 'vant'
import {
  analyzeFace,
  averageDescriptor,
  faceDistance,
  qualityScore,
  loadImage,
  loadFaceModels
} from '../services/face.js'
import { isNative, scanNative, scanFiles, getThumbnail } from '../services/photoLibrary.js'

const HERO_KEY = 'zujice.hero'
const BOOK_KEY = 'zujice.book'

// 判定同一个人的人脸距离阈值，越小越严格
const MATCH_THRESHOLD = 0.55
// 每个月最多检查几张候选照片
const PER_MONTH = 8

const phase = ref('idle')
const hero = ref(null)
const book = ref({})
const progress = ref({ cur: 0, total: 0, label: '' })

const heroInput = ref(null)
const scanInput = ref(null)

const filled = computed(() => Object.keys(book.value).length)
const percent = computed(() => {
  const { cur, total } = progress.value
  if (!total) return 0
  return Math.min(100, Math.round((cur / total) * 100))
})

// 从已有记录生成年份分组，从最早那年一直排到今年
const groups = computed(() => {
  const keys = Object.keys(book.value)
  if (!keys.length) return []
  const firstYear = Number(keys.sort()[0].slice(0, 4))
  const thisYear = new Date().getFullYear()
  const out = []

  for (let y = thisYear; y >= firstYear; y--) {
    const cells = []
    for (let m = 1; m <= 12; m++) {
      const key = `${y}-${String(m).padStart(2, '0')}`
      const item = book.value[key]
      cells.push({
        key,
        m: String(m).padStart(2, '0'),
        thumb: item ? item.thumb : ''
      })
    }
    out.push({
      year: y,
      cells,
      filled: cells.filter(c => c.thumb).length
    })
  }
  return out
})

function loadStored() {
  try {
    const h = localStorage.getItem(HERO_KEY)
    if (h) hero.value = JSON.parse(h)
    const b = localStorage.getItem(BOOK_KEY)
    if (b) book.value = JSON.parse(b)
  } catch (e) {
    // 读不出来就当作第一次用
  }
  if (hero.value) {
    phase.value = Object.keys(book.value).length ? 'done' : 'ready'
  }
}

function saveHero() {
  try {
    localStorage.setItem(HERO_KEY, JSON.stringify(hero.value))
  } catch (e) {}
}

function saveBook() {
  try {
    localStorage.setItem(BOOK_KEY, JSON.stringify(book.value))
  } catch (e) {}
}

onMounted(() => {
  loadStored()
  if (import.meta.env.DEV && location.search.includes('facetest')) {
    runFaceTest()
  }
})

function pickHero() {
  heroInput.value && heroInput.value.click()
}

function resetHero() {
  hero.value = null
  book.value = {}
  try {
    localStorage.removeItem(HERO_KEY)
    localStorage.removeItem(BOOK_KEY)
  } catch (e) {}
  phase.value = 'idle'
}

async function onHeroFiles(e) {
  const files = Array.from((e.target && e.target.files) || [])
  if (!files.length) return

  phase.value = 'scanning'
  progress.value = { cur: 0, total: files.length, label: '正在认这张脸' }

  const descs = []
  let avatar = ''

  for (const file of files) {
    try {
      const thumb = await thumbFromFile(file, 320)
      const img = await loadImage(thumb)
      const face = await analyzeFace(img)
      if (face) {
        descs.push(face.descriptor)
        if (!avatar) avatar = thumb
      }
    } catch (err) {
      // 这张读不出来，跳过
    }
    progress.value = { ...progress.value, cur: progress.value.cur + 1 }
    await tick()
  }

  if (!descs.length) {
    phase.value = 'idle'
    showToast('这几张里没找到清楚的人脸，换几张试试')
    if (e.target) e.target.value = ''
    return
  }

  hero.value = {
    desc: averageDescriptor(descs),
    avatar
  }
  saveHero()
  phase.value = 'ready'
  showToast(`用 ${descs.length} 张记住了这个人`)
  if (e.target) e.target.value = ''
}

function startScan() {
  if (!isNative) {
    scanInput.value && scanInput.value.click()
    return
  }
  doNativeScan()
}

async function doNativeScan() {
  phase.value = 'scanning'
  progress.value = { cur: 0, total: 1, label: '正在翻相册' }
  try {
    const photos = await scanNative()
    await processPhotos(photos)
  } catch (err) {
    phase.value = 'ready'
    showToast((err && err.message) || '扫描失败')
  }
}

async function onScanFiles(e) {
  const files = Array.from((e.target && e.target.files) || [])
  if (!files.length) return

  phase.value = 'scanning'
  progress.value = { cur: 0, total: 1, label: '正在读照片' }

  try {
    const photos = await scanFiles(files)
    await processPhotos(photos)
  } catch (err) {
    phase.value = 'ready'
    showToast((err && err.message) || '扫描失败')
  }
  if (e.target) e.target.value = ''
}

/** 把照片按月分组，每月抽几张检查，命中主角的按月留下最好的一张 */
async function processPhotos(photos) {
  const byMonth = new Map()

  for (const p of photos) {
    if (!p.takenAt) continue
    const d = new Date(p.takenAt)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (!byMonth.has(key)) byMonth.set(key, [])
    byMonth.get(key).push(p)
  }

  const tasks = []
  for (const [key, arr] of byMonth.entries()) {
    const picked = sample(arr, PER_MONTH)
    for (const p of picked) tasks.push({ key, photo: p })
  }

  progress.value = { cur: 0, total: tasks.length, label: '正在一张张看' }

  const hits = {}

  for (const task of tasks) {
    try {
      const thumb = await getThumbnail(task.photo, 256)
      if (thumb) {
        const img = await loadImage(thumb)
        const face = await analyzeFace(img)
        if (face) {
          const dist = faceDistance(face.descriptor, hero.value.desc)
          if (dist < MATCH_THRESHOLD) {
            const score = qualityScore(face)
            if (!hits[task.key]) hits[task.key] = []
            hits[task.key].push({ thumb, score, id: task.photo.id })
          }
        }
      }
    } catch (err) {
      // 单张失败不影响整体
    }
    progress.value = { ...progress.value, cur: progress.value.cur + 1 }
    await tick()
  }

  const next = {}
  for (const key of Object.keys(hits)) {
    hits[key].sort((a, b) => b.score - a.score)
    const best = hits[key][0]
    next[key] = {
      id: best.id,
      thumb: best.thumb,
      score: Number(best.score.toFixed(3))
    }
  }

  book.value = next
  saveBook()
  phase.value = 'done'

  if (!Object.keys(next).length) {
    showToast('一张都没认出来，换个主角试试，或者换几张更清楚的照片')
  } else {
    showToast(`扫完 ${photos.length} 张，找到 ${Object.keys(next).length} 个月`)
  }
}

/** 从数组里均匀抽 n 个，避免只检查月初或月末 */
function sample(arr, n) {
  if (arr.length <= n) return arr
  const step = arr.length / n
  const out = []
  for (let i = 0; i < n; i++) out.push(arr[Math.floor(i * step)])
  return out
}

function thumbFromFile(file, size) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, size / Math.max(img.width, img.height))
      const w = Math.max(1, Math.round(img.width * scale))
      const h = Math.max(1, Math.round(img.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d').drawImage(img, 0, 0, w, h)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片读取失败'))
    }
    img.src = url
  })
}

function tick() {
  return new Promise(r => setTimeout(r, 0))
}

const faceTestResult = ref('')

// 开发时用 ?facetest=1 跑一遍示例图，看模型能不能加载、能不能认出脸
async function runFaceTest() {
  faceTestResult.value = '正在加载人脸模型…'
  try {
    await loadFaceModels()
    const lines = []
    for (let i = 1; i <= 6; i++) {
      const img = await loadImage(`/samples/sample${i}.jpg`)
      const t0 = performance.now()
      const face = await analyzeFace(img)
      const ms = Math.round(performance.now() - t0)
      lines.push(face ? `图${i} 有脸 ${face.score.toFixed(2)} ${ms}ms` : `图${i} 没脸 ${ms}ms`)
    }
    faceTestResult.value = lines.join(' · ')
  } catch (e) {
    faceTestResult.value = '出错：' + (e && e.message ? e.message : e)
  }
}

function onMonth(c) {
  if (!c.thumb) {
    showToast(`${c.key} 这个月没找到主角`)
    return
  }
  showToast(`${c.key} · 已收录`)
}
</script>

<style scoped>
.facetest {
  margin: 8px 0 0;
  padding: 6px 8px;
  background: #fff7e6;
  border-radius: 6px;
  font-size: 10px;
  color: #8a5a1e;
  line-height: 1.6;
  word-break: break-all;
}

.setup {
  margin: 18px 18px 0;
  padding: 28px 22px;
  background: var(--zj-card);
  border: 1px solid var(--zj-line);
  border-radius: 16px;
  text-align: center;
}

.setup-badge {
  width: 40px;
  height: 40px;
  margin: 0 auto 14px;
  border-radius: 12px;
  background: var(--zj-brand-soft);
  color: var(--zj-brand-deep);
  font-size: 18px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

.setup h3 {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 600;
}

.setup p {
  margin: 0 0 18px;
  font-size: 13px;
  color: var(--zj-ink2);
  line-height: 1.75;
}

.setup-tip {
  margin: 14px 0 0 !important;
  font-size: 12px !important;
  color: var(--zj-ink3) !important;
}

.setup-link {
  margin-top: 16px;
  font-size: 13px;
  color: var(--zj-ink3);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.hero-face {
  width: 72px;
  height: 72px;
  margin: 0 auto 14px;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid var(--zj-brand-line);
}

.hero-face img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.progress-wrap {
  margin: 28px 24px 0;
  padding: 30px 22px;
  background: var(--zj-card);
  border: 1px solid var(--zj-line);
  border-radius: 16px;
  text-align: center;
}

.progress-label {
  margin: 0 0 18px;
  font-size: 15px;
  font-weight: 600;
}

.progress-num {
  margin: 14px 0 0;
  font-size: 12px;
  color: var(--zj-ink3);
}

.month {
  position: relative;
  overflow: hidden;
}

.month img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.month .mn {
  position: absolute;
  left: 5px;
  bottom: 4px;
  font-size: 10px;
  color: #fff;
  background: rgba(0, 0, 0, 0.32);
  padding: 0 4px;
  border-radius: 3px;
  line-height: 1.5;
}

.month.on {
  border: none;
  background: #eee;
  padding: 0;
}

.month.gap .mn {
  position: static;
  background: transparent;
  color: #c6cacd;
  font-size: 13px;
  padding: 0;
}
</style>
