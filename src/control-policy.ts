export interface ControlButton { buttonId?: string; isHiddenButton?: boolean | number | string }
export function authorizedButton(definitions: ControlButton[] | undefined, requested?: ControlButton, seq?: number): (ControlButton & Record<string, unknown>) | undefined {
  const definition = requested?.buttonId ? definitions?.find(button => button.buttonId === requested.buttonId) : seq == null ? undefined : definitions?.[seq]
  if (!definition?.buttonId || [true, 1, '1', 'true'].includes(definition.isHiddenButton as never)) return
  const result: ControlButton & Record<string, unknown> = { ...definition }
  for (const [key, value] of Object.entries(requested || {})) if (value != null) result[key] = value
  result.buttonId = definition.buttonId
  return result
}
export function selectionEqual(left: unknown, right: unknown, key = 'value') {
  if (left && right && typeof left === 'object' && typeof right === 'object') return left === right || (Object.prototype.hasOwnProperty.call(left,key) && Object.prototype.hasOwnProperty.call(right,key) && (left as Record<string, unknown>)[key] === (right as Record<string, unknown>)[key])
  return left === right
}
