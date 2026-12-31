// 人脸相关：加载模型、检测人脸、提取特征、比对
// 用的是 @vladmandic/face-api，face-api.js 的维护分支，模型离线放在 public/models
import * as faceapi from '@vladmandic/face-api'

const MODEL_BASE = (import.meta.env.BASE_URL || '/') + 'models'

let loading = null

export function loadFaceModels() {
  if (loading) return loading
  loading = (async () => {
    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_BASE)
    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_BASE)
    await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_BASE)
    return true
  })()
  return loading
}

function detectorOptions() {
  return new faceapi.TinyFaceDetectorOptions({
    inputSize: 224,
    scoreThreshold: 0.45
  })
}

/**
 * 对一张图片做人脸检测 + 关键点 + 128 维特征
 * @param {HTMLImageElement|HTMLCanvasElement} image
 * @returns {Promise<{descriptor:number[], score:number, box:object, landmarks:object}|null>}
 */
export async function analyzeFace(image) {
  await loadFaceModels()

  const res = await faceapi
    .detectSingleFace(image, detectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor()

  if (!res) return null

  return {
    descriptor: Array.from(res.descriptor),
    score: res.detection.score,
    box: res.detection.box,
    landmarks: res.landmarks
  }
}

/**
 * 只要人脸位置和关键点，不提取特征（扫库存时先筛有没有脸）
 */
export async function detectFace(image) {
  await loadFaceModels()

  const res = await faceapi
    .detectSingleFace(image, detectorOptions())
    .withFaceLandmarks()

  if (!res) return null

  return {
    score: res.detection.score,
    box: res.detection.box,
    landmarks: res.landmarks
  }
}

/** 两张脸的欧氏距离，越小越像。一般小于 0.6 算同一个人 */
export function faceDistance(a, b) {
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i]
    sum += d * d
  }
  return Math.sqrt(sum)
}

/** 多张参考照的向量取平均，得到这个人的档案 */
export function averageDescriptor(list) {
  const n = list.length
  const out = new Array(list[0].length).fill(0)
  for (const d of list) {
    for (let i = 0; i < out.length; i++) out[i] += d[i]
  }
  for (let i = 0; i < out.length; i++) out[i] /= n
  return out
}

/** 把 dataURL 或图片地址加载成 HTMLImageElement */
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = src
  })
}

/**
 * 照片质量打分：脸占比大、正脸、清楚的得分高
 * 返回 0 到 1 左右的值，用来在同一月多张命中里挑代表
 */
export function qualityScore(face) {
  const { box, landmarks } = face
  if (!box || !landmarks) return 0

  // 脸占画面比例（假设输入图经过统一缩放，用 box 大小近似）
  const area = box.width * box.height
  const sizeScore = Math.min(1, area / (120 * 120))

  // 正脸度：左右眼睛和鼻子是否左右对称
  const leftEye = landmarks.getLeftEye()
  const rightEye = landmarks.getRightEye()
  const nose = landmarks.getNose()

  const eyeMid = {
    x: (leftEye[0].x + rightEye[0].x) / 2,
    y: (leftEye[0].y + rightEye[0].y) / 2
  }
  const noseTip = nose[6] || nose[nose.length - 1]
  const boxCenterX = box.x + box.width / 2
  const noseOffset = Math.abs(noseTip.x - boxCenterX) / (box.width / 2)

  const eyeDx = Math.abs(rightEye[0].x - leftEye[0].x)
  const eyeDy = Math.abs(rightEye[0].y - leftEye[0].y)
  const tilt = eyeDx > 0 ? eyeDy / eyeDx : 1

  const frontal = Math.max(0, 1 - noseOffset) * Math.max(0, 1 - Math.min(1, tilt * 2))

  // 检测置信度
  const conf = Math.min(1, face.score || 0)

  return sizeScore * 0.45 + frontal * 0.35 + conf * 0.2
}
