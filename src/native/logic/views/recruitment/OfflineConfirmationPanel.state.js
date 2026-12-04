// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const service = useDataService('appointmentList'), busy = ref(false), error = ref(''), target = ref('both'), optionId = ref(''), verified = ref(false), invalidate = ref(false);
const timeSelector = ref();
const communications = ref({});
const channels = [{ value: 'phone', label: '电话' }, { value: 'wechat', label: '微信' }, { value: 'in_person', label: '当面' }, { value: 'other', label: '其他' }];
const open = computed({ get: () => props.modelValue, set: (value) => {
        if (!busy.value)
            emit('update:modelValue', value);
    } });
const sides = computed(() => target.value === 'both' ? ['staff', 'candidate'] : [target.value]);
const usesOptions = computed(() => props.proposal.mode === 'digital' || props.proposal.state === 'awaiting_candidate');
const options = computed(() => (props.proposal.options || []).filter((slot) => slot.staffState === 'accepted'));
const sideName = (side) => side === 'staff' ? '面试官' : '应聘者';
function stamp(raw) { return new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short' }).format(new Date(raw)); }
watch(() => props.modelValue, value => {
    if (value) {
        target.value = usesOptions.value ? 'candidate' : props.proposal.candidateSelection ? 'staff' : 'both';
        optionId.value = '';
        verified.value = false;
        invalidate.value = false;
        error.value = '';
        communications.value = Object.fromEntries(['staff', 'candidate'].map(side => [side, { channel: 'phone', communicatedAt: new Date(), note: '' }]));
    }
}, { immediate: true });
watch(target, () => { verified.value = false; invalidate.value = false; error.value = ''; });
async function save() {
    if (busy.value)
        return;
    error.value = '';
    if (!verified.value) {
        error.value = '请确认已与所选人员沟通并同意所填具体时间';
        return;
    }
    const input = { id: props.proposal.id, expectedRevision: props.proposal.revision, target: target.value, verified: true, communications: {} };
    if (usesOptions.value) {
        if (!optionId.value) {
            error.value = '请选择已沟通确认的具体时段';
            return;
        }
        input.optionId = optionId.value;
    }
    else {
        const selections = timeSelector.value?.validate();
        if (!selections)
            return;
        if (target.value === 'staff')
            input.selections = selections;
        else
            input.selection = selections[0];
    }
    for (const side of sides.value) {
        const value = communications.value[side];
        if (!value?.channel || !value.communicatedAt) {
            error.value = `请填写${sideName(side)}的沟通方式和时间`;
            return;
        }
        if (value.channel === 'other' && !String(value.note || '').trim()) {
            error.value = '其他沟通方式请填写备注说明';
            return;
        }
        input.communications[side] = { channel: value.channel, communicatedAt: new Date(value.communicatedAt).toISOString(), note: String(value.note || '').trim() };
    }
    if (invalidate.value)
        input.invalidateCandidateConfirmation = true;
    busy.value = true;
    try {
        const response = await service.button('registerConfirmation').exec({ 'schedule.registerConfirmation': input });
        const result = dataset(response, 'schedule.registerConfirmation');
        const value = result?.data ?? result;
        ElMessage.success(value.state === 'booked' ? '已登记并生成正式预约' : '已登记，等待另一方确认');
        emit('changed', value);
        emit('update:modelValue', false);
    }
    catch (e) {
        error.value = e?.message || '登记失败，请刷新确认进度后重试';
    }
    finally {
        busy.value = false;
    }
}
return {props,emit,service,busy,error,target,optionId,verified,invalidate,timeSelector,communications,channels,open,sides,usesOptions,options,sideName,stamp,save};
}
