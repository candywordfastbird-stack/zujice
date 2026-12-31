// 用省界数据 + Turf 判断一个经纬度落在哪个省
// 先按包围盒粗筛，再交给 Turf 做精确的多边形判断
import booleanPointInPolygon from '@turf/boolean-point-in-polygon'
import bbox from '@turf/bbox'
import { point } from '@turf/helpers'
import { china } from '@esmjs/geo'

let cache = null

function build() {
  if (cache) return cache
  cache = china.features
    .filter(f => f.properties && f.properties.name)
    .map(f => ({
      name: f.properties.name,
      feature: f,
      box: bbox(f)
    }))
  return cache
}

/**
 * @param {number} lng 经度
 * @param {number} lat 纬度
 * @returns {string|null} 省份全称，例如「广东省」，判断不出来返回 null
 */
export function locateProvince(lng, lat) {
  if (typeof lng !== 'number' || typeof lat !== 'number') return null
  if (lng < 73 || lng > 136 || lat < 3 || lat > 54) return null

  const list = build()
  const pt = point([lng, lat])

  for (const item of list) {
    const [minX, minY, maxX, maxY] = item.box
    if (lng < minX || lng > maxX || lat < minY || lat > maxY) continue
    if (booleanPointInPolygon(pt, item.feature)) return item.name
  }
  return null
}
