// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, inject, ref, watch } from "vue";
import {useMenuStore} from '@skzz/libs-base';
import { pagePresentationKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const presentation = inject(pagePresentationKey, undefined);
const menus = useMenuStore();
watch(() => props.columns, cols => {
    if (presentation)
        presentation.columns.value = cols || [];
}, { immediate: true });
const fields = computed(() => (props.columns || []).filter(c => c.field && c.field !== 'title' && c.title && c.visible !== false && !presentation?.hidden.value.includes(c.field)));
const expanded = ref({});
function visibleFields(row) { return expanded.value[String(row.id)] ? fields.value : fields.value.slice(0, 4); }
function buttons(row) {
    return (props.ops?.btns || []).map((entry) => entry.btn).filter((button) => {
        const definition = menus.buttons?.jobList?.find((b) => b.buttonId === button.buttonId);
        return definition && (!props.ops?.filter || props.ops.filter(definition, row));
    });
}
function action(button, row) {
    const event = String(button.event);
    switch (event) {
        case 'modify':
            emit('modify', button, row);
            break;
        case 'detail':
            emit('detail', button, row);
            break;
        case 'publish':
            emit('publish', button, row);
            break;
        case 'close':
            emit('close', button, row);
            break;
        case 'history':
            emit('history', button, row);
            break;
        case 'delete':
            emit('delete', button, row);
            break;
    }
}
return {props,emit,presentation,menus,fields,expanded,visibleFields,buttons,action};
}
