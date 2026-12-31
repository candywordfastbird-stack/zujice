<template>
  <div class="map-box">
    <VChart class="map-canvas" :option="option" autoresize @click="onClick" />
    <p class="map-legend">
      <span class="sw on"></span>已点亮
      <span class="sw off"></span>未点亮
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use, registerMap } from 'echarts/core'
import { MapChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { china } from '@esmjs/geo'

use([MapChart, TooltipComponent, CanvasRenderer])
registerMap('china', china)

const props = defineProps({
  provinces: { type: Array, required: true }
})
const emit = defineEmits(['pick'])

const option = computed(() => ({
  tooltip: { show: false },
  series: [
    {
      type: 'map',
      map: 'china',
      roam: false,
      zoom: 1.28,
      layoutCenter: ['50%', '50%'],
      layoutSize: '104%',
      selectedMode: false,
      label: { show: false },
      itemStyle: {
        areaColor: '#eef0f2',
        borderColor: '#ffffff',
        borderWidth: 0.9
      },
      emphasis: {
        label: { show: false },
        itemStyle: { areaColor: '#f5d3b2' }
      },
      data: props.provinces.map(p => ({
        name: p.full,
        value: p.lit ? 1 : 0,
        itemStyle: p.lit ? { areaColor: '#e8833a' } : undefined
      }))
    }
  ]
}))

function onClick(params) {
  const hit = props.provinces.find(p => p.full === params.name)
  if (hit) emit('pick', hit)
}
</script>

<style scoped>
.map-box {
  margin: 14px 14px 0;
  border-radius: 16px;
  background: var(--zj-card);
  border: 1px solid var(--zj-line);
  padding: 8px 6px 14px;
}

.map-canvas {
  width: 100%;
  height: 340px;
}

.map-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 0;
  font-size: 12px;
  color: var(--zj-ink3);
}

.sw {
  width: 9px;
  height: 9px;
  border-radius: 3px;
  display: inline-block;
  margin-left: 10px;
}

.sw.on {
  background: var(--zj-brand);
}

.sw.off {
  background: #eef0f2;
  border: 1px solid #dfe2e5;
}
</style>
