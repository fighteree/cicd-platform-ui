<template>
  <el-card class="card-hover page-card">
    <div class="toolbar">
      <el-input v-model="keyword" placeholder="按任务名称搜索" style="width: 320px" clearable @change="load"/>
      <el-button type="primary" class="btn-feedback" @click="openCreate">添加任务</el-button>
    </div>

    <el-table :data="rows" style="width: 100%" class="table-animate">
      <el-table-column prop="name" label="任务名" width="200"/>
      <el-table-column prop="buildTool" label="构建工具" width="120"/>
      <el-table-column prop="toolVersion" label="版本" width="120"/>
      <el-table-column prop="artifactPath" label="产物路径"/>
      <el-table-column prop="enabled" label="启用" width="90">
        <template #default="{ row }">{{ row.enabled === 1 ? '是' : '否' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="480">
        <template #default="{ row }">
          <el-button size="small" type="primary" class="btn-feedback" @click="goBuilds(row)">构建/部署</el-button>
          <el-button size="small" class="btn-feedback" @click="openBindServers(row)">绑定服务器</el-button>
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

  <el-dialog v-model="dlgVisible" :title="dlgTitle" width="820px" append-to-body>
    <el-form :model="form" label-width="120px">
      <el-form-item label="任务名">
        <el-input v-model="form.name"/>
      </el-form-item>
      <el-form-item label="仓库">
        <el-select v-model="form.repoId" filterable teleported style="width: 420px" placeholder="请选择仓库">
          <el-option v-for="r in repos" :key="r.id" :label="`${r.name}  (${r.gitUrl})`" :value="r.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="构建工具">
        <el-select v-model="form.buildTool" teleported style="width: 220px">
          <el-option label="Maven" value="MAVEN"/>
          <el-option label="Gradle" value="GRADLE"/>
          <el-option label="Node" value="NODE"/>
        </el-select>
      </el-form-item>
      <el-form-item label="版本(可选)">
        <el-input v-model="form.toolVersion" placeholder="如 11/17 或 18" style="width: 220px"/>
      </el-form-item>
      <el-form-item label="工作目录(可选)">
        <el-input v-model="form.workingDir" placeholder="monorepo 子目录，例如 backend/"/>
      </el-form-item>
      <el-form-item label="构建命令">
        <el-input v-model="form.buildCommand" placeholder="例如 mvn clean package"/>
      </el-form-item>
      <el-form-item label="产物路径">
        <el-input v-model="form.artifactPath" placeholder="例如 target/*.jar 或 dist/**"/>
      </el-form-item>
      <el-form-item label="构建成功自动部署">
        <el-switch v-model="autoDeployEnabled"/>
      </el-form-item>
      <el-form-item label="启用">
        <el-switch v-model="enabledSwitch"/>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dlgVisible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="bindDlgVisible" title="绑定服务器" width="820px" append-to-body>
    <el-table :data="boundServers" style="width: 100%">
      <el-table-column prop="serverName" label="服务器" width="180"/>
      <el-table-column prop="host" label="主机" width="160"/>
      <el-table-column prop="deployDir" label="部署目录"/>
      <el-table-column prop="appPort" label="应用端口" width="100"/>
      <el-table-column label="操作" width="240">
        <template #default="{ row }">
          <el-button size="small" class="btn-feedback" @click="openServerLog(row)">查看日志</el-button>
          <el-button size="small" class="btn-feedback" @click="editBinding(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="confirmUnbind(row)">解绑</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-divider>添加服务器</el-divider>
    <el-form :model="bindForm" label-width="120px">
      <el-form-item label="选择服务器">
        <el-select v-model="bindForm.serverId" filterable teleported style="width: 420px" placeholder="请选择服务器">
          <el-option v-for="s in allServers" :key="s.id" :label="`${s.name} (${s.host}:${s.port})`" :value="s.id"/>
        </el-select>
      </el-form-item>
      <el-form-item label="部署目录">
        <el-input v-model="bindForm.deployDir" placeholder="例如 /opt/app 或 D:\apps"/>
      </el-form-item>
      <el-form-item label="应用端口" required>
        <el-input-number v-model="bindForm.appPort" :min="1" :max="65535" placeholder="必填，用于 kill 旧进程"/>
        <div style="color: #909399; font-size: 12px; margin-top: 4px">
          必填：应用监听的端口号（如 8080），部署前会按此端口 kill 旧进程
        </div>
      </el-form-item>
      <el-form-item label="部署前准备脚本" required>
        <el-input
            v-model="bindForm.prepScript"
            type="textarea"
            :rows="6"
            placeholder="必填。Shell 或 Bat 均可。&#10;职责：杀死旧进程 → 删除工作目录下所有数据 → 赋予工作目录全部权限。&#10;占位符 {{DEPLOY_DIR}}、{{APP_PORT}} 部署时自动替换。"
        />
        <div style="color: #909399; font-size: 12px; margin-top: 4px">
          Linux 用 .sh，Windows 用 .bat；部署时上传到工作目录并执行。
        </div>
        <div style="margin-top: 6px; display: flex; gap: 8px; flex-wrap: wrap;">
          <el-button size="small" @click="uploadPrepScript">上传脚本文件</el-button>
          <el-button size="small" @click="downloadPrepScript">下载当前脚本</el-button>
          <input ref="prepScriptFileInput" type="file" accept=".sh,.bat,.txt" style="display: none"
                 @change="onPrepScriptFileChange"/>
        </div>
      </el-form-item>
      <el-form-item label="部署脚本" required>
        <el-input
            v-model="bindForm.deployScript"
            type="textarea"
            :rows="8"
            placeholder="必填。即运行程序的脚本（启动应用）。&#10;例如：nohup java -jar app.jar > app.log 2>&1 &&#10;或 Windows：start /B java -jar app.jar"
        />
        <div style="color: #909399; font-size: 12px; margin-top: 4px">
          产物上传后在工作目录执行此脚本，用于启动应用。
        </div>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="binding" @click="bindServer">保存绑定</el-button>
      </el-form-item>
    </el-form>
  </el-dialog>

  <el-drawer v-model="serverLogVisible" title="服务器日志" size="55%" append-to-body destroy-on-close>
    <div class="server-log-header">{{ serverLogTitle }}</div>
    <div class="logbox">
      <pre class="logpre">{{ serverLogText }}</pre>
    </div>
  </el-drawer>
</template>

<script setup>
import {computed, onBeforeUnmount, onMounted, reactive, ref} from 'vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import {useRouter} from 'vue-router'
import {listRepos} from '../api/repos'
import {listServers} from '../api/servers'
import {createTask, deleteTask, listTasks, updateTask} from '../api/tasks'
import {http} from '../api/http'

const router = useRouter()
const keyword = ref('')
const rows = ref([])
const repos = ref([])
const allServers = ref([])

const dlgVisible = ref(false)
const dlgTitle = ref('')
const saving = ref(false)
const editingId = ref(null)

const form = reactive({
  name: '',
  repoId: null,
  buildTool: 'MAVEN',
  toolVersion: '',
  buildCommand: 'mvn clean package',
  artifactPath: 'target/*.jar',
  workingDir: '',
  autoDeploy: 0,
  enabled: 1
})

const autoDeployEnabled = computed({
  get: () => form.autoDeploy === 1,
  set: (v) => (form.autoDeploy = v ? 1 : 0)
})
const enabledSwitch = computed({
  get: () => form.enabled === 1,
  set: (v) => (form.enabled = v ? 1 : 0)
})

async function load() {
  rows.value = await listTasks(keyword.value)
}

async function loadRepos() {
  repos.value = await listRepos('')
}

function resetForm() {
  Object.assign(form, {
    name: '',
    repoId: null,
    buildTool: 'Node',
    toolVersion: '',
    buildCommand: 'mvn clean package',
    artifactPath: 'target/*.jar',
    workingDir: '',
    autoDeploy: 0,
    enabled: 1
  })
}

function openCreate() {
  editingId.value = null
  dlgTitle.value = '添加任务'
  resetForm()
  dlgVisible.value = true
}

function openEdit(row) {
  editingId.value = row.id
  dlgTitle.value = '编辑任务'
  resetForm()
  Object.assign(form, {
    name: row.name,
    repoId: row.repoId,
    buildTool: row.buildTool,
    toolVersion: row.toolVersion,
    buildCommand: row.buildCommand,
    artifactPath: row.artifactPath,
    workingDir: row.workingDir,
    autoDeploy: row.autoDeploy,
    enabled: row.enabled
  })
  dlgVisible.value = true
}

async function onSave() {
  saving.value = true
  try {
    const payload = {...form}
    if (editingId.value) await updateTask(editingId.value, payload)
    else await createTask(payload)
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
    await deleteTask(row.id)
    ElMessage.success('已删除')
    await load()
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
  }
}

function goBuilds(row) {
  router.push(`/tasks/${row.id}/builds`)
}

// 绑定服务器相关
const bindDlgVisible = ref(false)
const currentTaskId = ref(null)
const boundServers = ref([])
const binding = ref(false)

const bindForm = reactive({
  serverId: null,
  deployDir: '',
  deployScript: '',
  appPort: null,
  prepScript: ''
})
const prepScriptFileInput = ref(null)

async function openBindServers(row) {
  currentTaskId.value = row.id
  bindDlgVisible.value = true
  await loadBoundServers(row.id)
  await loadAllServers()
}

async function loadBoundServers(taskId) {
  try {
    const {data} = await http.get(`/api/tasks/${taskId}/servers`)
    boundServers.value = data || []
  } catch (e) {
    ElMessage.error('加载绑定服务器失败')
  }
}

async function loadAllServers() {
  allServers.value = await listServers('')
}

function editBinding(row) {
  bindForm.serverId = row.serverId
  bindForm.deployDir = row.deployDir
  bindForm.deployScript = row.deployScript
  bindForm.appPort = row.appPort
  bindForm.prepScript = row.prepScript ?? ''
}

async function bindServer() {
  if (!bindForm.serverId || !bindForm.deployDir?.trim() || !bindForm.deployScript?.trim() || bindForm.appPort == null || !String(bindForm.prepScript ?? '').trim()) {
    ElMessage.warning('请填写完整信息：部署目录、应用端口、部署前准备脚本、部署脚本均为必填')
    return
  }
  binding.value = true
  try {
    await http.post(`/api/tasks/${currentTaskId.value}/servers`, bindForm)
    ElMessage.success('绑定成功')
    bindForm.serverId = null
    bindForm.deployDir = ''
    bindForm.deployScript = ''
    bindForm.appPort = null
    bindForm.prepScript = ''
    await loadBoundServers(currentTaskId.value)
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '绑定失败')
  } finally {
    binding.value = false
  }
}

function uploadPrepScript() {
  prepScriptFileInput.value?.click()
}

function onPrepScriptFileChange(e) {
  const f = e.target.files?.[0]
  if (!f) return
  const r = new FileReader()
  r.onload = () => {
    bindForm.prepScript = (r.result || '').toString()
    ElMessage.success('已加载脚本内容')
  }
  r.readAsText(f)
  e.target.value = ''
}

function downloadPrepScript() {
  const content = bindForm.prepScript?.trim() || '# 部署前准备脚本（必填）\n# 示例：创建目录、授权、按端口杀旧进程\n# mkdir -p /opt/app && chmod 755 /opt/app\n# fuser -k 8080/tcp 2>/dev/null || true'
  const blob = new Blob([content], {type: 'text/plain;charset=utf-8'})
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'prep_script.sh'
  a.click()
  URL.revokeObjectURL(a.href)
  ElMessage.success('已下载')
}

function confirmUnbind(row) {
  if (!currentTaskId.value || row?.serverId == null) return
  ElMessageBox.confirm('确认解绑该服务器？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => unbindServer(row)).catch(() => {
  })
}

async function unbindServer(row) {
  try {
    await http.delete(`/api/tasks/${currentTaskId.value}/servers/${row.serverId}`)
    ElMessage.success('已解绑')
    await loadBoundServers(currentTaskId.value)
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '解绑失败')
  }
}

// 查看服务器日志（实时流）
const serverLogVisible = ref(false)
const serverLogTitle = ref('')
const serverLogText = ref('')
let serverLogWs = null

async function openServerLog(row) {
  if (!currentTaskId.value) return
  try {
    const {value} = await ElMessageBox.prompt('请输入工作目录下的日志文件名（必填）', '查看服务器日志', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPlaceholder: '例如 output.log、app.log、nohup.out',
      inputValidator: (v) => (v && v.trim() ? true : '请输入日志文件名'),
      inputErrorMessage: '请输入日志文件名'
    })
    const logFile = (value && value.trim()) || ''
    if (!logFile) {
      ElMessage.warning('请输入日志文件名')
      return
    }
    serverLogTitle.value = `${row.serverName} (${row.host}) - 部署目录: ${row.deployDir || '-'}，日志文件: ${logFile}`
    serverLogText.value = ''
    serverLogVisible.value = true
    if (serverLogWs) {
      serverLogWs.close()
      serverLogWs = null
    }
    const room = `serverLog:${currentTaskId.value}:${row.serverId}`
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/logs?room=${encodeURIComponent(room)}`
    serverLogWs = new WebSocket(url)
    serverLogWs.onopen = () => {
      serverLogText.value = '[连接成功，正在拉取实时日志...]\n'
      http.post(`/api/tasks/${currentTaskId.value}/servers/${row.serverId}/log/stream`, null, {
        params: {logFile}
      }).catch(e => {
        serverLogText.value += '\n[启动日志流失败] ' + (e?.response?.data?.message || e?.message || '') + '\n'
      })
    }
    serverLogWs.onmessage = (ev) => {
      serverLogText.value += ev.data + '\n'
    }
    serverLogWs.onerror = () => {
      serverLogText.value += '\n[WebSocket 异常]\n'
    }
    serverLogWs.onclose = () => {
      serverLogWs = null
    }
  } catch (_) {
    // 用户取消
  }
}

onBeforeUnmount(() => {
  if (serverLogWs) serverLogWs.close()
})

onMounted(async () => {
  await loadRepos()
  await load()
})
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

.server-log-header {
  margin-bottom: 8px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.logbox {
  height: calc(100vh - 160px);
  overflow: auto;
  background: #0b1020;
  border-radius: 8px;
  padding: 12px;
}

.logpre {
  color: #d6e1ff;
  white-space: pre-wrap;
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
  font-size: 12px;
}
</style>

