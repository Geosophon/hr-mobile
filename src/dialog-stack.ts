const stack: object[] = []
export function removeDialog(key: object) { const index = stack.indexOf(key); if (index >= 0) stack.splice(index, 1) }
export function activateDialog(key: object) { removeDialog(key); stack.push(key) }
export function isTopDialog(key: object) { return stack[stack.length - 1] === key }
