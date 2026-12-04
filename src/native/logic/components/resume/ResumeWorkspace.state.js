// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
import { useRoute } from "vue-router";
import { resumePreviewFiles } from "@native/domain/resumePreview";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const route = useRoute(), activeMenu = computed(() => props.menu || String(route.meta.menuId || 'applicationList'));
const files = computed(() => resumePreviewFiles(props.record));
const split = computed(() => props.record?.resumeSplit);
const order = computed(() => props.record?.pageOrder);
return {props,emit,route,activeMenu,files,split,order};
}
