export type StatusTone = 'warning' | 'info' | 'success' | 'danger' | 'neutral'
const statusField = /^(?:state|status|health|phase|\w+State|\w+Status|stateLabel|statusLabel|statusText|processingLabel|publicLabel|enabled)$/
const codes: Record<StatusTone, Set<string>> = {
 warning: new Set(['pending','awaiting_review','needs_review','needs_manual','unknown','blocked','retry_wait','untested','unsubmitted','unprepared','returned','partial','incomplete','source_missing','uploaded','awaiting_file','proposed','sent','captured','reserve','hold','review','finish_requested','await_provider']),
 info: new Set(['running','queued','active','recommending','parsing','uploading','transferring','submitted','published','first_scheduled','second_scheduled','interview_scheduled']),
 success: new Set(['succeeded','completed','finished','confirmed','approved','accepted','ready','claimed','hired','reviewed','enabled','tested','synced','saved','transferred','manual_ready','auto_ready','complete_record','self_confirmed','pass','hire']),
 danger: new Set(['failed','rejected','declined','not_hired','reject','technical_interrupted','timeout','candidate_confirmation_timeout','interviewer_confirmation_timeout','no_show','invalid']),
 neutral: new Set(['closed','cancelled','withdrawn','expired','revoked','disabled','draft','invalidated','replaced','skipped','excluded','duplicate','stale_result']),
}
/** Only status fields receive a badge; names and free text keep their original appearance. */
export function statusTone(field: string, value: unknown, label?: unknown): StatusTone | undefined {
 if (!statusField.test(field)) return
 if (typeof value === 'boolean') return /^(enabled|status)$/.test(field) ? value ? 'success' : 'neutral' : undefined
 if (typeof value !== 'string' || !value || value === '—') return
 const text = typeof label === 'string' ? label : value
 if (text === '—') return
 if (field === 'state' && /^待.*(?:安排|排期|预约)$/.test(text)) return 'danger'
 if (field === 'state' && (value === 'first_scheduled' || text === '初面已预约')) return
 // List labels describe dispatch and confirmation, independently of technical meeting state.
 if (field === 'meetingState' && text === '待准备') return 'danger'
 if (field === 'meetingState' && /^已安排（(?:线上|线下)）$/.test(text)) return 'success'
 if (field === 'state' && /^待(?:面试官|应聘者|双方)确认$/.test(text)) return 'danger'
 if (field === 'state' && text === '面试官反馈，待HR处理') return 'warning'
 if (field === 'phase' && (text === '待面试' || ['awaiting_interviewer','awaiting_candidate','proposed','transfer_pending','addition_pending'].includes(value) || /待.*确认/.test(text))) return 'danger'
 // The displayed business meaning can refine a generic state, e.g. closed → 二面被拒绝.
 if (/失败|未通过|不通过|未录用|拒绝|驳回|中断|超时|未参加/.test(text)) return 'danger'
 if (/已取消|已关闭|已撤回|已撤销|已过期|已失效|已改期|停用|草稿|已略过|已排除|重复记录/.test(text)) return 'neutral'
 // Failed calls may display “未完成”; retain their failure meaning.
 if (codes.danger.has(value)) return 'danger'
 if (/待|等待|需人工|未初筛|未完成|未测试|未提交|部分完成|不可用/.test(text)) return 'warning'
 if (/进行中|执行中|推荐职位中|解析中|初筛中|上传中|转入收录中|排队中|已预约|已提交|已发布/.test(text)) return 'info'
 if (/通过|已完成|已确认|已认领|已就绪|已复核|已录用|已接受|已同步|已保存|已转入|就绪|启用|反馈已处理/.test(text)) return 'success'
 for (const tone of Object.keys(codes) as StatusTone[]) if (codes[tone].has(value)) return tone
 if (/^(?:awaiting_|waiting_)|_(?:pending|manual|evaluation|review|confirming|returned)$/.test(value)) return 'warning'
 if (/_(?:active|scheduled)$/.test(value)) return 'info'
 if (/_(?:rejected|declined)$/.test(value)) return 'danger'
 if (/_(?:expired|revoked)$/.test(value)) return 'neutral'
 if (/_(?:passed|approved|accepted)$/.test(value)) return 'success'
 return 'neutral'
}
