<template>
  <el-card class="card-hover page-card">
    <div class="toolbar">
      <div class="left">
        <el-button type="primary" class="btn-feedback" :loading="triggering" @click="openTriggerDialog">立即构建</el-button>
        <el-button type="danger" :disabled="selectedIds.length === 0" @click="batchDelete">批量删除</el-button>
      </div>
      <div class="right">
        <el-button class="btn-feedback" @click="load">
          重新加载</el-button>
      </div>
    </div>

    <div class="table-note text-muted">高亮行为当前运行版</div>
    <el-table
      :data="rows"
      style="width: 100%"
      class="table-animate"
      @row-click="onRow"
      @selection-change="onSelectionChange"
      :row-class-name="tableRowClassName"
    >
      <el-table-column type="selection" width="48" />
      <el-table-column prop="buildNo" label="构建ID" width="80" />
      <el-table-column prop="branch" label="分支" width="100" />
      <el-table-column prop="version" label="版本号" width="100">
        <template #default="{ row }">{{ row.version || '-' }}</template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="140" show-overflow-tooltip>
        <template #default="{ row }">{{ row.remark || '-' }}</template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="构建时间" min-width="160" class-name="col-time">
        <template #default="{ row }"><span class="cell-nowrap">{{ formatTime(row.createdAt) }}</span></template>
      </el-table-column>
      <el-table-column label="最后启动" min-width="160" class-name="col-time">
        <template #default="{ row }">
          <span v-if="row.lastDeployedAt" class="cell-nowrap">{{ formatTime(row.lastDeployedAt) }}</span>
          <span v-else class="text-muted">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="durationMs" label="耗时(ms)" width="88" align="right" />
      <el-table-column label="操作" min-width="200" fixed="right" class-name="col-actions">
        <template #default="{ row }">
          <div class="action-cell">
            <el-tooltip content="构建日志（编译/打包过程）" placement="top">
              <el-button size="small" link type="primary" @click.stop="openLog(row)">日志</el-button>
            </el-tooltip>
            <el-button size="small" link type="warning" @click.stop="onCancel(row)" :disabled="!canCancel(row)">取消</el-button>
            <el-button
              size="small"
              type="success"
              @click.stop="openDeploy(row)"
              :disabled="row.status !== 'SUCCESS' || deployButtonDisabled(row)"
              :loading="deployButtonDisabled(row)"
            >{{ deployButtonDisabled(row) ? '发布中' : '部署' }}</el-button>
            <el-button
              v-if="deployButtonDisabled(row)"
              size="small"
              link
              type="primary"
              @click.stop="openDeployLogDrawer(row)"
            >查看发布日志</el-button>
            <el-popconfirm title="确认删除？将同时删除构建产物和所有相关日志。" @confirm="onDelete(row)">
              <template #reference>
                <el-button size="small" link type="danger" @click.stop>删除</el-button>
              </template>
            </el-popconfirm>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrap">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @current-change="load"
        @size-change="load"
      />
    </div>
  </el-card>

  <!-- 立即构建：确认弹窗（分支、版本号、备注） -->
  <el-dialog v-model="triggerDialogVisible" title="确认构建" width="440px" append-to-body>
    <el-form label-width="80px">
      <el-form-item label="分支" required>
        <el-input v-model="triggerForm.branch" placeholder="例如 main" />
      </el-form-item>
      <el-form-item label="版本号">
        <el-input v-model="triggerForm.version" placeholder="可选，如 v1.0.0" />
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="triggerForm.remark" type="textarea" :rows="3" placeholder="可选，说明本次发布内容" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="triggerDialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="triggering" @click="confirmTrigger">确定构建</el-button>
    </template>
  </el-dialog>

  <el-drawer v-model="logVisible" size="55%" :title="logTitle" append-to-body>
    <div ref="buildLogBoxRef" class="logbox">
      <pre class="logpre">{{ logText }}</pre>
    </div>
  </el-drawer>

  <el-drawer v-model="deployVisible" size="55%" :title="deployTitle" append-to-body @close="onDeployDrawerClose">
    <div v-if="deploying">
      <el-alert title="部署任务已提交，以下为各服务器部署实时日志" type="info" show-icon :closable="false" />
    </div>
    <div style="color: var(--el-text-color-secondary); font-size: 12px; margin-bottom: 8px;">查看发布/部署日志：点击下方某台服务器的「查看部署日志」</div>
    <el-table :data="deployTargets" style="width: 100%; margin-top: 12px">
      <el-table-column prop="serverName" label="服务器" width="160" />
      <el-table-column prop="host" label="主机" width="180" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="部署日志" width="140">
        <template #default="{ row }">
          <el-button size="small" class="btn-feedback" @click="openDeployLog(row)">查看部署日志</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div v-if="deployLogVisible" ref="deployLogBoxRef" class="logbox" style="margin-top: 12px">
      <div style="margin-bottom: 4px; color: #909399">{{ deployLogTitle }}</div>
      <pre class="logpre">{{ deployLogText }}</pre>
    </div>
  </el-drawer>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { cancelBuild, deployBuild, listBuilds, triggerBuild, deleteBuild, batchDeleteBuilds, getDeployStatus, getBuildLog } from '../api/builds'

const props = defineProps({
  taskId: { type: String, required: true }
})

const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const selectedIds = ref([])

const triggerDialogVisible = ref(false)
const triggerForm = ref({ branch: 'main', version: '', remark: '' })
const triggering = ref(false)

async function load() {
  const res = await listBuilds(props.taskId, page.value, pageSize.value)
  rows.value = res.list || []
  total.value = res.total ?? 0
}

function openTriggerDialog() {
  triggerForm.value = { branch: 'main', version: '', remark: '' }
  triggerDialogVisible.value = true
}

async function confirmTrigger() {
  if (!triggerForm.value.branch?.trim()) {
    ElMessage.warning('请输入分支')
    return
  }
  triggering.value = true
  try {
    const b = await triggerBuild(props.taskId, {
      branch: triggerForm.value.branch.trim(),
      version: triggerForm.value.version?.trim() || undefined,
      remark: triggerForm.value.remark?.trim() || undefined
    })
    ElMessage.success(`已触发构建 #${b.buildNo}`)
    triggerDialogVisible.value = false
    await load()
    openLog({ id: b.id, buildNo: b.buildNo, status: b.status })
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '触发失败')
  } finally {
    triggering.value = false
  }
}

function formatTime(val) {
  if (!val) return '-'
  const d = new Date(val)
  if (isNaN(d.getTime())) return val
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const h = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  return `${y}-${m}-${day} ${h}:${min}:${s}`
}

const statusLabels = {
  SUCCESS: '成功',
  FAILED: '失败',
  RUNNING: '运行中',
  QUEUED: '排队中',
  CANCELED: '已取消'
}
const statusTagTypes = {
  SUCCESS: 'success',
  FAILED: 'danger',
  RUNNING: 'primary',
  QUEUED: 'info',
  CANCELED: 'info'
}
function statusLabel(s) {
  return statusLabels[s] ?? s ?? '-'
}
function statusTagType(s) {
  return statusTagTypes[s] ?? 'info'
}

function isLastDeployed(row) {
  if (!row.lastDeployedAt) return false
  const withDeployed = rows.value.filter(r => r.lastDeployedAt)
  if (withDeployed.length === 0) return false
  const maxTime = Math.max(...withDeployed.map(r => new Date(r.lastDeployedAt).getTime()))
  return new Date(row.lastDeployedAt).getTime() === maxTime
}

function tableRowClassName({ row }) {
  return isLastDeployed(row) ? 'row-last-deployed' : ''
}

function onSelectionChange(selection) {
  selectedIds.value = selection.map(r => r.id)
}

function canCancel(row) {
  return ['QUEUED', 'RUNNING'].includes(row.status)
}

async function onCancel(row) {
  try {
    await cancelBuild(props.taskId, row.id)
    ElMessage.success('已取消')
    await load()
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '取消失败')
  }
}

async function onDelete(row) {
  try {
    await deleteBuild(props.taskId, row.id)
    ElMessage.success('已删除')
    await load()
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '删除失败')
  }
}

async function batchDelete() {
  if (selectedIds.value.length === 0) return
  try {
    await batchDeleteBuilds(props.taskId, selectedIds.value)
    ElMessage.success('已批量删除')
    await load()
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '批量删除失败')
  }
}

const logVisible = ref(false)
const logTitle = ref('')
const logText = ref('')
const currentLogBuildId = ref(null)
const buildLogBoxRef = ref(null)
let ws = null
let statusPollTimer = null

async function openLog(row) {
  logTitle.value = `构建日志：#${row.buildNo}（${statusLabel(row.status)}）`
  logText.value = ''
  currentLogBuildId.value = row.id
  logVisible.value = true

  if (ws) ws.close()
  ws = null
  if (statusPollTimer) {
    clearInterval(statusPollTimer)
    statusPollTimer = null
  }

  // 先拉取已持久化的构建日志（编译/打包过程）
  try {
    const content = await getBuildLog(props.taskId, row.id)
    if (content) logText.value = content
  } catch (_) {}
  scrollBuildLogToBottom()

  const isLive = row.status === 'QUEUED' || row.status === 'RUNNING'
  if (isLive) {
    const room = `build:${row.id}`
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/logs?room=${encodeURIComponent(room)}`
    ws = new WebSocket(url)
    ws.onopen = () => {}
    ws.onmessage = (ev) => {
      logText.value += ev.data + '\n'
      scrollBuildLogToBottom()
    }
    ws.onerror = () => {
      ElMessage.warning('WebSocket 连接异常')
    }
    ws.onclose = () => {}

    const buildId = row.id
    statusPollTimer = setInterval(async () => {
      await load()
      const r = rows.value.find(x => x.id === buildId)
      if (r) {
        logTitle.value = `构建日志：#${r.buildNo}（${statusLabel(r.status)}）`
        if (['SUCCESS', 'FAILED', 'CANCELED'].includes(r.status)) {
          clearInterval(statusPollTimer)
          statusPollTimer = null
          if (ws) {
            ws.close()
            ws = null
          }
          // 构建结束后拉取已保存的完整日志并展示
          try {
            const content = await getBuildLog(props.taskId, buildId)
            if (content) logText.value = content
            scrollBuildLogToBottom()
          } catch (_) {}
        }
      }
    }, 2000)
  }
}

function scrollBuildLogToBottom() {
  nextTick(() => {
    const el = buildLogBoxRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function onRow(row) {
  openLog(row)
}

// 部署：点击后该行部署按钮不可再点，直到关闭抽屉或部署结束
const currentDeployBuildId = ref(null)
const deployVisible = ref(false)
const deployTitle = ref('')
const deploying = ref(false)
const deployTargets = ref([])
let deployWsMap = {}

function deployButtonDisabled(row) {
  return currentDeployBuildId.value === row.id
}

function onDeployDrawerClose() {
  // 不在此恢复部署按钮，仅部署成功或失败时恢复；保留 deployTargets 以便「查看发布日志」可重新打开
  // 只有发布成功或失败后退出窗口，才清空各服务器发布日志缓存
  if (currentDeployBuildId.value == null) {
    clearDeployLogCache()
  }
}

/** 部署进行中时，从操作列点击「查看发布日志」重新打开发布日志界面 */
function openDeployLogDrawer(row) {
  if (currentDeployBuildId.value !== row.id) return
  deployVisible.value = true
  if (deployTargets.value.length > 0) {
    openDeployLog(deployTargets.value[0])
  }
}

const deployLogVisible = ref(false)
const deployLogTitle = ref('')
const deployLogText = ref('')
const deployLogBoxRef = ref(null)
/** 当前选中的服务器（用于 WS 更新时刷新对应展示） */
const currentDeployLogTargetId = ref(null)
/** 按 targetId 存储各服务器发布日志，切换服务器时不清空，仅发布成功/失败并关闭抽屉后清空 */
const deployLogByTargetId = ref({})
let deployStatusPollTimer = null

function scrollDeployLogToBottom() {
  nextTick(() => {
    const el = deployLogBoxRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function clearDeployLogCache() {
  deployLogByTargetId.value = {}
  currentDeployLogTargetId.value = null
  deployLogText.value = ''
  deployLogVisible.value = false
}

async function openDeploy(row) {
  if (row.status !== 'SUCCESS') return
  if (currentDeployBuildId.value === row.id) return
  currentDeployBuildId.value = row.id
  deploying.value = true
  try {
    deployTitle.value = `部署构建 #${row.buildNo}`
    deployVisible.value = true

    const res = await deployBuild(row.id)
    deployTargets.value = res.targets || []
    deployWsMap = {}
    deployLogByTargetId.value = {}

    // 自动打开第一个服务器的发布日志
    if (deployTargets.value.length > 0) {
      openDeployLog(deployTargets.value[0])
    }

    for (const t of deployTargets.value) {
      const room = `deployTarget:${t.id}`
      const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/logs?room=${encodeURIComponent(room)}`
      const w = new WebSocket(url)
      w.onopen = () => {}
      w.onmessage = (ev) => {
        const line = ev.data + '\n'
        const prev = deployLogByTargetId.value[t.id] ?? ''
        const next = prev + line
        deployLogByTargetId.value = { ...deployLogByTargetId.value, [t.id]: next }
        if (currentDeployLogTargetId.value === t.id) {
          deployLogText.value = next
          scrollDeployLogToBottom()
        }
      }
      w.onerror = () => {}
      w.onclose = () => {}
      deployWsMap[t.id] = w
    }

    const buildId = row.id
    if (deployStatusPollTimer) {
      clearInterval(deployStatusPollTimer)
      deployStatusPollTimer = null
    }
    deployStatusPollTimer = setInterval(async () => {
      try {
        const status = await getDeployStatus(buildId)
        if (status === 'SUCCESS' || status === 'FAILED') {
          if (deployStatusPollTimer) {
            clearInterval(deployStatusPollTimer)
            deployStatusPollTimer = null
          }
          if (currentDeployBuildId.value === buildId) {
            currentDeployBuildId.value = null
            // 发布结束，仅在此处不立刻清空日志；等用户关闭抽屉后再清空
          }
          if (status === 'SUCCESS') {
            await load()
          }
        }
      } catch (_) {}
    }, 2000)
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '部署发起失败')
    deployVisible.value = false
    currentDeployBuildId.value = null
  } finally {
    deploying.value = false
  }
}

function openDeployLog(target) {
  currentDeployLogTargetId.value = target.id
  deployLogVisible.value = true
  deployLogTitle.value = `服务器 ${target.serverName} (${target.host})`
  // 切换服务器时只切换展示该服务器已积累的日志，不清空
  const cached = deployLogByTargetId.value[target.id]
  deployLogText.value = cached != null ? cached : ''
  scrollDeployLogToBottom()
}

onMounted(load)

watch(logText, () => scrollBuildLogToBottom())
watch(deployLogText, () => scrollDeployLogToBottom())

watch(logVisible, (visible) => {
  if (!visible && statusPollTimer) {
    clearInterval(statusPollTimer)
    statusPollTimer = null
  }
})

onBeforeUnmount(() => {
  if (ws) ws.close()
  if (statusPollTimer) {
    clearInterval(statusPollTimer)
    statusPollTimer = null
  }
  if (deployStatusPollTimer) {
    clearInterval(deployStatusPollTimer)
    deployStatusPollTimer = null
  }
  Object.values(deployWsMap || {}).forEach((w) => {
    try { w.close() } catch {}
  })
})
</script>

<style scoped>
.page-card {
  border-radius: 12px;
  transition: box-shadow 0.25s ease, transform 0.25s ease;
}
.page-card :deep(.el-card__body) {
  padding: 18px 20px;
}
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.table-note {
  font-size: 12px;
  margin-bottom: 8px;
}
.left {
  display: flex;
  gap: 12px;
  align-items: center;
}
.pagination-wrap {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.table-animate :deep(tbody tr) {
  transition: background-color 0.15s ease;
}
.table-animate :deep(tbody tr.row-last-deployed) {
  background-color: #f0f9eb;
}
.table-animate :deep(.el-table__cell) {
  padding: 10px 12px;
}
.action-cell {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  align-items: center;
}
.text-muted {
  color: var(--el-text-color-secondary);
}
.cell-nowrap {
  white-space: nowrap;
}
.table-animate :deep(.col-time .cell) {
  white-space: nowrap;
}
.logbox {
  height: calc(100vh - 120px);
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
}
</style>
