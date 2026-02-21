<template>
  <el-card class="card-hover page-card">
    <div class="toolbar">
      <el-input v-model="keyword" placeholder="按名称/URL搜索" style="width: 320px" clearable @change="load" />
      <el-button type="primary" class="btn-feedback" @click="openCreate">添加仓库</el-button>
    </div>
    <el-table :data="rows" style="width: 100%" class="table-animate">
      <el-table-column prop="name" label="名称" width="180" />
      <el-table-column prop="gitUrl" label="Git URL" />
      <el-table-column prop="authType" label="认证" width="120" />
      <el-table-column prop="status" label="状态" width="90">
        <template #default="{ row }">{{ row.status === 1 ? '启用' : '禁用' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="320">
        <template #default="{ row }">
          <el-button size="small" class="btn-feedback" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" class="btn-feedback" @click="showBranches(row)">分支</el-button>
          <el-popconfirm title="确认删除？" @confirm="onDelete(row)">
            <template #reference>
              <el-button size="small" type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="dlgVisible" :title="dlgTitle" width="720px" append-to-body>
    <el-form :model="form" label-width="110px">
      <el-form-item label="名称">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="Git URL">
        <el-input v-model="form.gitUrl" placeholder="https://... 或 git@..." />
      </el-form-item>
      <el-form-item label="认证方式">
        <el-select v-model="form.authType" teleported style="width: 220px">
          <el-option label="无" value="NONE" />
          <el-option label="账号密码" value="PASSWORD" />
          <el-option label="SSH 私钥" value="SSH_KEY" />
        </el-select>
      </el-form-item>

      <template v-if="form.authType === 'PASSWORD'">
        <el-form-item label="用户名">
          <el-input v-model="form.gitUsername" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.gitPassword" type="password" show-password />
        </el-form-item>
      </template>

      <template v-if="form.authType === 'SSH_KEY'">
        <el-form-item label="私钥">
          <el-input v-model="form.sshPrivateKey" type="textarea" :rows="6" />
        </el-form-item>
        <el-form-item label="口令(可选)">
          <el-input v-model="form.sshPassphrase" type="password" show-password />
        </el-form-item>
      </template>

      <el-form-item label="备注">
        <el-input v-model="form.remark" />
      </el-form-item>
      <el-form-item label="状态">
        <el-switch v-model="statusEnabled" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dlgVisible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="onSave">保存并验证</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="branchVisible" title="远程分支" width="560px" append-to-body>
    <el-table :data="branchRows" style="width: 100%">
      <el-table-column prop="name" label="分支名" />
    </el-table>
  </el-dialog>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { createRepo, deleteRepo, listRepos, repoBranches, updateRepo } from '../api/repos'

const keyword = ref('')
const rows = ref([])

const dlgVisible = ref(false)
const dlgTitle = ref('')
const saving = ref(false)
const editingId = ref(null)

const form = reactive({
  name: '',
  gitUrl: '',
  authType: 'NONE',
  gitUsername: '',
  gitPassword: '',
  sshPrivateKey: '',
  sshPassphrase: '',
  remark: '',
  status: 1
})

const statusEnabled = computed({
  get: () => form.status === 1,
  set: (v) => (form.status = v ? 1 : 0)
})

const branchVisible = ref(false)
const branchRows = ref([])

async function load() {
  rows.value = await listRepos(keyword.value)
}

function resetForm() {
  Object.assign(form, {
    name: '',
    gitUrl: '',
    authType: 'NONE',
    gitUsername: '',
    gitPassword: '',
    sshPrivateKey: '',
    sshPassphrase: '',
    remark: '',
    status: 1
  })
}

function openCreate() {
  editingId.value = null
  dlgTitle.value = '添加仓库'
  resetForm()
  dlgVisible.value = true
}

function openEdit(row) {
  editingId.value = row.id
  dlgTitle.value = '编辑仓库'
  resetForm()
  Object.assign(form, {
    name: row.name,
    gitUrl: row.gitUrl,
    authType: row.authType,
    gitUsername: row.gitUsername,
    remark: row.remark,
    status: row.status
  })
  dlgVisible.value = true
}

async function onSave() {
  saving.value = true
  try {
    const payload = { ...form }
    if (editingId.value) await updateRepo(editingId.value, payload)
    else await createRepo(payload)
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
    await deleteRepo(row.id)
    ElMessage.success('已删除')
    await load()
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
  }
}

async function showBranches(row) {
  try {
    const list = await repoBranches(row.id)
    branchRows.value = list.map((n) => ({ name: n }))
    branchVisible.value = true
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '获取分支失败')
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
</style>

