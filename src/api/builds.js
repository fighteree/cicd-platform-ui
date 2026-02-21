import { http } from './http'

export async function listBuilds(taskId, page = 1, size = 10) {
  const { data } = await http.get(`/api/tasks/${taskId}/builds`, { params: { page, size } })
  return data
}

export async function triggerBuild(taskId, { branch, version, remark }) {
  const { data } = await http.post(`/api/tasks/${taskId}/builds`, { branch: branch || 'main', version: version || undefined, remark: remark || undefined })
  return data
}

export async function cancelBuild(taskId, buildId, reason) {
  await http.post(`/api/tasks/${taskId}/builds/${buildId}/cancel`, null, { params: { reason } })
}

export async function deleteBuild(taskId, buildId) {
  await http.delete(`/api/tasks/${taskId}/builds/${buildId}`)
}

export async function batchDeleteBuilds(taskId, buildIds) {
  await http.post(`/api/tasks/${taskId}/builds/batch-delete`, buildIds)
}

export async function deployBuild(buildId, serverIds) {
  const payload = serverIds && serverIds.length ? { serverIds } : {}
  const { data } = await http.post(`/api/builds/${buildId}/deploy`, payload)
  return data
}

/** 查询某构建最近一次部署状态，用于轮询直到 SUCCESS/FAILED */
export async function getDeployStatus(buildId) {
  const { data } = await http.get(`/api/builds/${buildId}/deploy/status`)
  return data?.status ?? ''
}

/** 获取构建日志持久化内容（编译/打包过程）。无日志时返回 null。 */
export async function getBuildLog(taskId, buildId) {
  const res = await http.get(`/api/tasks/${taskId}/builds/${buildId}/log`, {
    responseType: 'text',
    validateStatus: (s) => s === 200 || s === 404
  })
  if (res.status === 404) return null
  return typeof res.data === 'string' ? res.data : null
}

