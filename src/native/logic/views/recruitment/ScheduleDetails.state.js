// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const proposal = computed(() => props.detail.recordKind === 'proposal' ? props.detail : props.detail.proposal);
const facts = computed(() => proposal.value?.confirmationDetails || {});
const channels = { phone: '电话', wechat: '微信', in_person: '当面', other: '其他' };
function source(side) { const value = facts.value[side]; return value?.source === 'hr_offline' ? 'HR登记线下确认' : value?.source === 'online' ? '本人线上确认' : '历史确认，来源未记录'; }
const states = { awaiting_interviewer: '待面试官确定时间', awaiting_candidate: '待应聘者选择时间', booked: '双方已确认', declined: '面试官已拒绝安排', cancelled: '已取消', expired: '已过期' };
const times = computed(() => {
    if (proposal.value) {
        const options = proposal.value.options || [];
        return options.filter((s) => s.staffState !== 'rejected');
    }
    return props.detail.startAt ? [{ startAt: props.detail.startAt, endAt: props.detail.endAt, staffState: props.detail.state === 'confirmed' ? 'accepted' : 'offered' }] : [];
});
function stamp(value) { return value ? new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '—'; }
return {props,proposal,facts,channels,source,states,times,stamp};
}
