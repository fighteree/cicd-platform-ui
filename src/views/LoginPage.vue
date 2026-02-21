<template>
  <div class="wrap">
    <div class="bg-shape bg-shape-1" />
    <div class="bg-shape bg-shape-2" />
    <div class="bg-shape bg-shape-3" />
    <transition name="login-card" appear>
      <el-card class="card card-hover" shadow="hover">
        <div class="title">CI/CD 平台登录</div>
        <el-form :model="form" label-width="88px" @keyup.enter="onLogin">
          <el-form-item label="租户ID">
            <el-input v-model.number="form.tenantId" placeholder="例如 1" />
          </el-form-item>
          <el-form-item label="用户名">
            <el-input v-model="form.username" placeholder="admin" />
          </el-form-item>
          <el-form-item label="密码">
            <el-input v-model="form.password" type="password" show-password />
          </el-form-item>
          <el-button type="primary" class="btn-login btn-feedback" :loading="loading" @click="onLogin">登录</el-button>
        </el-form>
      </el-card>
    </transition>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { loginApi } from '../api/auth'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'

const router = useRouter()
const auth = useAuthStore()
const loading = ref(false)

const form = reactive({
  tenantId: auth.tenantId || 1,
  username: '',
  password: ''
})

async function onLogin() {
  loading.value = true
  try {
    const res = await loginApi(form)
    auth.setLogin(res)
    await router.push('/')
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.wrap {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
  background-size: 200% 200%;
  animation: bgShift 12s ease infinite;
  position: relative;
  overflow: hidden;
}

@keyframes bgShift {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.bg-shape {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  opacity: 0.25;
  animation: float 8s ease-in-out infinite;
}
.bg-shape-1 {
  width: 320px;
  height: 320px;
  background: #667eea;
  top: -80px;
  left: -80px;
  animation-delay: 0s;
}
.bg-shape-2 {
  width: 280px;
  height: 280px;
  background: #764ba2;
  bottom: -60px;
  right: -60px;
  animation-delay: -3s;
}
.bg-shape-3 {
  width: 200px;
  height: 200px;
  background: #f093fb;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  animation-delay: -5s;
}
@keyframes float {
  0%, 100% { transform: translate(0, 0); }
  33% { transform: translate(20px, -20px); }
  66% { transform: translate(-15px, 15px); }
}

.card {
  width: 420px;
  position: relative;
  z-index: 1;
  border-radius: 16px;
  border: none;
}
.title {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #303133;
  letter-spacing: 0.02em;
}
.btn-login {
  width: 100%;
  height: 40px;
  font-weight: 500;
  border-radius: 8px;
}

.login-card-enter-active {
  transition: opacity 0.5s ease, transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.login-card-enter-from {
  opacity: 0;
  transform: scale(0.92) translateY(24px);
}
</style>

