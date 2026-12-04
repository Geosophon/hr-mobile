// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { ref } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const service = useDataService(props.menu), open = ref(false), detail = ref(), busy = ref(false);
const labels = { confirmed: '已预约', completed: '已完成', cancelled: '已取消', replaced: '已改期', proposed: '待确认', expired: '已过期', no_show: '未参加', finished: '已完成', await_provider: '等待准备', ready: '准备就绪', active: '进行中', complete_record: '记录完整', technical_interrupted: '记录待处理' };
function stamp(s) { return s ? new Date(s).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '—'; }
async function inspect(row) {
    busy.value = true;
    try {
        const res = await service.button('recordDetail').query({ 'recruitment.recordDetail': { id: row.id } });
        const d = dataset(res, 'recruitment.recordDetail');
        detail.value = d?.data ?? d;
        open.value = true;
    }
    catch (e) {
        ElMessage.error(e.message || '面试记录读取失败');
    }
    finally {
        busy.value = false;
    }
}
return {props,service,open,detail,busy,labels,stamp,inspect};
}
