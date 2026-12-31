<template>
  <div class="app-shell">
    <Footprint v-if="tab === 'footprint'" />
    <Timebook v-else-if="tab === 'time'" />
    <Mine v-else />

    <van-tabbar
      v-model="tab"
      active-color="#e8833a"
      inactive-color="#9aa0a6"
      safe-area-inset-bottom
    >
      <van-tabbar-item name="footprint">足迹册</van-tabbar-item>
      <van-tabbar-item name="time">时光册</van-tabbar-item>
      <van-tabbar-item name="mine">我的</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Footprint from './views/Footprint.vue'
import Timebook from './views/Timebook.vue'
import Mine from './views/Mine.vue'

const tab = ref('footprint')
</script>

<style>
.app-shell {
  min-height: 100vh;
  background: var(--zj-bg);
}
</style>
