// 读手机相册的统一入口
// 安卓上用自己写的原生插件；浏览器里用文件选择 + exifr 读 EXIF
import { Capacitor, registerPlugin } from '@capacitor/core'
import exifr from 'exifr'

const PhotoLibrary = registerPlugin('PhotoLibrary')

export const isNative = Capacitor.isNativePlatform()

/** 原生：调 PhotoLibrary 插件扫全库 */
export async function scanNative() {
  const res = await PhotoLibrary.scan()
  return res.photos || []
}

/** 浏览器：用户选中的文件里读经纬度和拍摄时间 */
export async function scanFiles(files) {
  const out = []

  for (const file of files) {
    let lat = null
    let lng = null
    let takenAt = file.lastModified || Date.now()

    try {
      const gps = await exifr.gps(file)
      if (gps && typeof gps.latitude === 'number') {
        lat = gps.latitude
        lng = gps.longitude
      }
      const meta = await exifr.parse(file, ['DateTimeOriginal'])
      if (meta && meta.DateTimeOriginal) {
        takenAt = meta.DateTimeOriginal.getTime()
      }
    } catch (e) {
      // 这张读不出来就跳过坐标，不影响别的照片
    }

    out.push({
      id: file.name,
      name: file.name,
      takenAt,
      lat,
      lng,
      file
    })
  }

  return out
}

/** 取一张照片的缩略图（dataURL）。原生走插件，浏览器用 canvas 缩放 */
export async function getThumbnail(photo, size = 256) {
  if (isNative && photo && typeof photo.id === 'number') {
    const res = await PhotoLibrary.thumbnail({ id: photo.id, size })
    return res.dataUrl
  }
  if (photo && photo.file) {
    return fileToThumb(photo.file, size)
  }
  return null
}

function fileToThumb(file, size) {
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
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('读取图片失败'))
    }
    img.src = url
  })
}
