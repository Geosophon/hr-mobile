// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';

export function useBusinessState(__props={},__emit=()=>{}) {
__props;
const meetingLabels = { manual: '需由原创建人取消外部会议', unknown: '取消结果或原会议创建结果待核查', needs_attention: '取消失败或待处理，请核查原会议', pending: '正在取消', cancelled: '已取消', not_created: '未创建，无需取消' };
const calendarLabels = { pending: '等待撤销', running: '正在撤销', blocked: '待配置或处理', failed: '撤销失败，请核查', unknown: '外部结果待核查', needs_attention: '尚未确认撤销，请核查', cancelled: '已撤销', not_created: '未发送，无需撤销' };
return {meetingLabels,calendarLabels};
}
