// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';

export function useBusinessState(__props={},__emit=()=>{}) {
__props;
function label(value) { return { completed: '已完成', confirmed: '已确认', proposed: '待确认', cancelled: '已取消', replaced: '已改期', no_show: '未参加', expired: '已过期', draft: '草稿', sent: '已发出', accepted: '已接受', declined: '已拒绝', revoked: '已撤销', pass: '通过', reject: '不通过', reserve: '储备', hold: '待议' }[value] || value; }
function stamp(value) { return value ? new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : ''; }
export {};
return {label,stamp};
}
