// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, inject, ref, watch } from "vue";
import {useMenuStore} from '@skzz/libs-base';
import { pagePresentationKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const presentation = inject(pagePresentationKey, undefined), menus = useMenuStore();
watch(() => props.columns, c => {
    if (presentation)
        presentation.columns.value = c || [];
}, { immediate: true });
const fields = computed(() => (props.columns || []).filter(c => c.field && c.title && c.visible !== false && !presentation?.hidden.value.includes(c.field)));
const primary = computed(() => fields.value.find(c => /name|title|project|contract|subject|label|account|form/i.test(c.field)) || fields.value[0]);
const cardFields = computed(() => fields.value.filter(c => c.field !== primary.value?.field));
const expanded = ref({});
function visibleFields(row) { return expanded.value[String(row.id)] ? cardFields.value : cardFields.value.slice(0, 4); }
function buttons(row) { return (props.ops?.btns || []).map((e) => e.btn).filter((button) => { const def = menus.buttons?.[props.menuId]?.find((b) => b.buttonId === button.buttonId); return def && !def.isHiddenButton && (!props.ops?.filter || props.ops.filter(def, row)); }); }
return {props,emit,presentation,menus,fields,primary,cardFields,expanded,visibleFields,buttons};
}
