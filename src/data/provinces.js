// 三十四个省级行政区，按行政区划代码排序
// name 简称用于界面展示，full 全称用于和地图数据里的省名对齐
// lit 为演示用的初始点亮状态，接相册后由扫描结果覆盖
export const PROVINCES = [
  { code: '110000', name: '北京', full: '北京市', region: '华北', lit: true },
  { code: '120000', name: '天津', full: '天津市', region: '华北' },
  { code: '130000', name: '河北', full: '河北省', region: '华北' },
  { code: '140000', name: '山西', full: '山西省', region: '华北' },
  { code: '150000', name: '内蒙古', full: '内蒙古自治区', region: '华北' },

  { code: '210000', name: '辽宁', full: '辽宁省', region: '东北' },
  { code: '220000', name: '吉林', full: '吉林省', region: '东北' },
  { code: '230000', name: '黑龙江', full: '黑龙江省', region: '东北' },

  { code: '310000', name: '上海', full: '上海市', region: '华东', lit: true },
  { code: '320000', name: '江苏', full: '江苏省', region: '华东', lit: true },
  { code: '330000', name: '浙江', full: '浙江省', region: '华东', lit: true },
  { code: '340000', name: '安徽', full: '安徽省', region: '华东', lit: true },
  { code: '350000', name: '福建', full: '福建省', region: '华东', lit: true },
  { code: '360000', name: '江西', full: '江西省', region: '华东', lit: true },
  { code: '370000', name: '山东', full: '山东省', region: '华东' },

  { code: '410000', name: '河南', full: '河南省', region: '华中' },
  { code: '420000', name: '湖北', full: '湖北省', region: '华中', lit: true },
  { code: '430000', name: '湖南', full: '湖南省', region: '华中', lit: true },

  { code: '440000', name: '广东', full: '广东省', region: '华南', lit: true },
  { code: '450000', name: '广西', full: '广西壮族自治区', region: '华南' },
  { code: '460000', name: '海南', full: '海南省', region: '华南' },

  { code: '500000', name: '重庆', full: '重庆市', region: '西南' },
  { code: '510000', name: '四川', full: '四川省', region: '西南' },
  { code: '520000', name: '贵州', full: '贵州省', region: '西南' },
  { code: '530000', name: '云南', full: '云南省', region: '西南' },
  { code: '540000', name: '西藏', full: '西藏自治区', region: '西南' },

  { code: '610000', name: '陕西', full: '陕西省', region: '西北' },
  { code: '620000', name: '甘肃', full: '甘肃省', region: '西北' },
  { code: '630000', name: '青海', full: '青海省', region: '西北' },
  { code: '640000', name: '宁夏', full: '宁夏回族自治区', region: '西北' },
  { code: '650000', name: '新疆', full: '新疆维吾尔自治区', region: '西北' },

  { code: '710000', name: '台湾', full: '台湾省', region: '港澳台' },
  { code: '810000', name: '香港', full: '香港特别行政区', region: '港澳台' },
  { code: '820000', name: '澳门', full: '澳门特别行政区', region: '港澳台' }
]

export const TOTAL = PROVINCES.length
