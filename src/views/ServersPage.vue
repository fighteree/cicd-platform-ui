<template>
  <el-card class="card-hover page-card">
    <div class="toolbar">
      <el-input v-model="keyword" placeholder="按名称/IP搜索" style="width: 320px" clearable @change="load" />
      <el-button type="primary" class="btn-feedback" @click="openCreate">添加服务器</el-button>
    </div>

    <el-table :data="rows" style="width: 100%" class="table-animate">
      <el-table-column prop="name" label="名称" width="160" />
      <el-table-column prop="host" label="主机" width="180" />
      <el-table-column prop="port" label="端口" width="90" />
      <el-table-column prop="loginUser" label="用户" width="120" />
      <el-table-column prop="authType" label="认证" width="110" />
      <el-table-column label="Shell" width="100">
        <template #default="{ row }">{{ row.osType === 'WINDOWS' ? 'cmd' : 'sh' }}</template>
      </el-table-column>
      <el-table-column prop="tags" label="标签" />
      <el-table-column label="操作" width="220">
        <template #default="{ row }">
          <el-button size="small" class="btn-feedback" @click="openEdit(row)">编辑</el-button>
          <el-popconfirm title="确认删除？" @confirm="onDelete(row)">
            <template #reference>
              <el-button size="small" type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="dlgVisible" :title="dlgTitle" width="760px" append-to-body>
    <el-form :model="form" label-width="120px">
      <el-form-item label="名称">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="主机/IP">
        <el-input v-model="form.host" placeholder="例如 10.0.0.12" />
      </el-form-item>
      <el-form-item label="端口">
        <el-input-number v-model="form.port" :min="1" :max="65535" />
      </el-form-item>
      <el-form-item label="登录用户">
        <el-input v-model="form.loginUser" placeholder="例如 root" />
      </el-form-item>
      <el-form-item label="认证方式">
        <el-select v-model="form.authType" teleported style="width: 220px">
          <el-option label="密码" value="PASSWORD" />
          <el-option label="私钥" value="KEY" />
        </el-select>
      </el-form-item>

      <template v-if="form.authType === 'PASSWORD'">
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" show-password />
        </el-form-item>
      </template>
      <template v-else>
        <el-form-item label="私钥">
          <el-input v-model="form.privateKey" type="textarea" :rows="6" />
        </el-form-item>
        <el-form-item label="私钥口令(可选)">
          <el-input v-model="form.privateKeyPassphrase" type="password" show-password />
        </el-form-item>
      </template>

      <el-form-item label="OS 类型">
        <el-select v-model="form.osType" teleported style="width: 220px">
          <el-option label="Linux" value="LINUX" />
          <el-option label="Windows" value="WINDOWS" />
        </el-select>
      </el-form-item>
      <el-form-item label="Shell">
        <el-input :value="form.osType === 'WINDOWS' ? 'cmd' : 'sh'" disabled size="default" style="width: 220px" />
        <span class="form-tip">由 OS 类型自动决定，不可编辑</span>
      </el-form-item>
      <el-form-item label="标签">
        <el-input v-model="form.tags" placeholder="dev,test,prod" />
      </el-form-item>
      <el-form-item label="状态">
        <el-switch v-model="statusEnabled" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dlgVisible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { createServer, deleteServer, listServers, updateServer } from '../api/servers'

const keyword = ref('')
const rows = ref([])

const dlgVisible = ref(false)
const dlgTitle = ref('')
const saving = ref(false)
const editingId = ref(null)

const form = reactive({
  name: '',
  host: '',
  port: 22,
  loginUser: '',
  authType: 'PASSWORD',
  password: '',
  privateKey: '',
  privateKeyPassphrase: '',
  osType: 'LINUX',
  tags: '',
  status: 1
})

const statusEnabled = computed({
  get: () => form.status === 1,
  set: (v) => (form.status = v ? 1 : 0)
})

async function load() {
  rows.value = await listServers(keyword.value)
}

function resetForm() {
  Object.assign(form, {
    name: '',
    host: '',
    port: 22,
    loginUser: '',
    authType: 'PASSWORD',
    password: '',
    privateKey: '',
    privateKeyPassphrase: '',
    osType: 'LINUX',
    tags: '',
    status: 1
  })
}

function openCreate() {
  editingId.value = null
  dlgTitle.value = '添加服务器'
  resetForm()
  dlgVisible.value = true
}

function openEdit(row) {
  editingId.value = row.id
  dlgTitle.value = '编辑服务器'
  resetForm()
  Object.assign(form, {
    name: row.name,
    host: row.host,
    port: row.port,
    loginUser: row.loginUser,
    authType: row.authType,
    osType: row.osType,
    tags: row.tags,
    status: row.status
  })
  dlgVisible.value = true
}

async function onSave() {
  saving.value = true
  try {
    const payload = { ...form }
    if (editingId.value) await updateServer(editingId.value, payload)
    else await createServer(payload)
    ElMessage.success('保存成功')
    dlgVisible.value = false
    await load()
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function onDelete(row) {
  try {
    await deleteServer(row.id)
    ElMessage.success('已删除')
    await load()
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
  }
}

onMounted(load)
</script>

<style scoped>
.page-card {
  border-radius: 12px;
  transition: box-shadow 0.25s ease, transform 0.25s ease;
}
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.table-animate :deep(tbody tr) {
  transition: background-color 0.15s ease;
}
.form-tip {
  margin-left: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>

