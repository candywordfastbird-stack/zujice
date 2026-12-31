<template>
  <div class="page-body">
    <div class="page-head">
      <h1 class="page-title">我的</h1>
      <p class="page-sub">所有数据都在这台手机上，不联网也不上传</p>
    </div>

    <div class="section" style="padding-top: 16px">
      <van-cell-group inset>
        <van-cell title="时光册主角" :value="hero" is-link @click="notYet" />
        <van-cell title="识别模式" value="认脸（成人）" is-link @click="notYet" />
        <van-cell title="扫描范围" value="全部照片" is-link @click="notYet" />
      </van-cell-group>
    </div>

    <div class="section">
      <van-cell-group inset>
        <van-cell title="重建全部索引" is-link @click="notYet" />
        <van-cell title="清空点亮记录" is-link @click="notYet" />
      </van-cell-group>
    </div>

    <div class="section">
      <van-cell-group inset>
        <van-cell title="版本" value="0.1.0 内测" />
        <van-cell title="关于" is-link @click="notYet" />
      </van-cell-group>
    </div>

    <p class="foot-note">足迹册 · 只为一个人做的小工具</p>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { showToast } from 'vant'

const hero = ref('妈妈')

function notYet() {
  showToast('这个还没做')
}
</script>

<style scoped>
.foot-note {
  margin: 34px 0 0;
  text-align: center;
  font-size: 12px;
  color: var(--zj-ink3);
}
</style>
