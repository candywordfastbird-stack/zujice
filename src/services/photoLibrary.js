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
      lng
    })
  }

  return out
}
