export const ROLE_SCRIPT_DATASET_ID = 'role.roleScript'
export const ROLE_SCRIPT_BUTTON_ID = 'search'
export const ROLE_REMOVE_BUTTON_ID = 'remove'
export const ROLE_STATUS_BUTTON_ID = 'modify'

// 构造角色管理脚本查询参数，保持用户管理和权限管理的取数口径一致。
export function buildRoleScriptQuery({ applicationId, tenantId, requireConfig }) {
  return {
    [ROLE_SCRIPT_DATASET_ID]: {
      applicationId,
      tenantId,
      requireConfig
    }
  }
}

// 兼容旧脚本结果、标准 Dataset 包装和 resolveDataset 结果。
export function getRoleScriptRows(res) {
  const roleResult = res?.[ROLE_SCRIPT_DATASET_ID] ?? res
  if (Array.isArray(roleResult)) {
    return roleResult
  }
  return roleResult?.data ?? roleResult?.datas ?? []
}

// 构造角色删除脚本参数，删除统一交给后端校验用户占用并清理权限。
export function buildRoleRemovePayload({ applicationId, tenantId, roleId }) {
  return {
    [ROLE_SCRIPT_DATASET_ID]: {
      applicationId,
      tenantId,
      roleId
    }
  }
}

// 构造租户角色启停参数；只更新租户应用关系，不修改全局角色定义。
export function buildRoleStatusPayload({ applicationId, tenantId, roleId, status }) {
  return {
    [ROLE_SCRIPT_DATASET_ID]: {
      applicationId,
      tenantId,
      roleId,
      status
    }
  }
}
