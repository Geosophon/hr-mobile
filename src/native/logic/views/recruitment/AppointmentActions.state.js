// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
import {useMenuStore} from '@skzz/libs-base';
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const menus = useMenuStore();
const buttons = computed(() => new Map((props.ops.btns || []).flatMap((entry) => {
    const button = menus.buttons?.[props.menuId]?.find((definition) => definition.buttonId === entry.btn?.buttonId);
    return button && !button.isHiddenButton && (!props.ops.filter || props.ops.filter(button, props.row)) ? [[String(button.buttonId), button]] : [];
})));
const primary = computed(() => ['detail', 'registerConfirmation', 'meeting', 'cancel'].flatMap(id => buttons.value.has(id) ? [buttons.value.get(id)] : []));
const secondary = computed(() => ['reschedule', 'noShow'].flatMap(id => buttons.value.has(id) ? [buttons.value.get(id)] : []));
function presentation(button) { return { ...button, ...(button.buttonId === 'cancel' && props.row.feedbackType && props.row.state === 'declined' ? { label: '处理反馈' } : {}), type: 'primary', size: 'small', text: true, link: true, plain: false, circle: false, round: false, color: 'var(--el-color-primary)', bgColor: 'transparent', style: '' }; }
return {props,emit,menus,buttons,primary,secondary,presentation};
}
