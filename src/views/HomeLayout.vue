<template>
  <el-container class="layout-container">
    <el-aside width="220px" class="aside">
      <div class="logo">CI/CD 平台</div>
      <el-menu :default-active="active" router class="sidebar-menu">
        <el-menu-item index="/repos" class="menu-item">仓库管理</el-menu-item>
        <el-menu-item index="/tasks" class="menu-item">任务管理</el-menu-item>
        <el-menu-item index="/servers" class="menu-item">服务器管理</el-menu-item>
      </el-menu>
    </el-aside>
    <el-container class="main-wrap">
      <el-header class="header">
        <div class="right">
          <span class="user">{{ auth.username }} ({{ auth.role }})</span>
          <el-button size="small" class="btn-feedback" @click="onLogout">退出</el-button>
        </div>
      </el-header>
      <el-main class="main-content">
        <div class="page-enter">
          <router-view />
        </div>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const active = computed(() => route.path)

async function onLogout() {
  auth.logout()
  await router.push('/login')
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
}

.aside {
  background: linear-gradient(180deg, #1a1d29 0%, #252936 100%);
  box-shadow: 2px 0 12px rgba(0, 0, 0, 0.06);
  transition: box-shadow 0.25s ease;
  z-index: 10;
}
.aside:hover {
  box-shadow: 2px 0 20px rgba(0, 0, 0, 0.08);
}

.logo {
  height: 56px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  font-weight: 700;
  font-size: 1.1rem;
  color: #e8eaef;
  letter-spacing: 0.02em;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  animation: logoFade 0.5s ease;
}
@keyframes logoFade {
  from {
    opacity: 0;
    transform: translateX(-8px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.sidebar-menu {
  border-right: none;
  background: transparent;
}
/* 默认菜单项：高对比度浅色文字，深色背景下清晰可读 */
.sidebar-menu :deep(.el-menu-item) {
  margin: 4px 10px;
  border-radius: 8px;
  color: #f2f3f5;
  font-weight: 500;
  transition: background-color 0.2s ease, transform 0.2s ease, padding-left 0.2s ease, color 0.2s ease;
}
.sidebar-menu :deep(.el-menu-item:hover) {
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
  padding-left: 20px;
}
.sidebar-menu :deep(.el-menu-item.is-active) {
  background: rgba(64, 158, 255, 0.3);
  color: #79bbff;
}

.main-wrap {
  background: #f0f2f6;
  overflow: hidden;
}

.header {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  transition: box-shadow 0.2s ease;
  z-index: 10;
}
.header:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.user {
  color: #606266;
  font-size: 13px;
}

.main-content {
  padding: 20px;
  overflow: auto;
}
</style>

