// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { onMounted, provide, ref } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { refreshBusinessKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const service = useDataService('integrationSettings'), state = ref(), busy = ref(false), error = ref('');
async function load() {
    busy.value = true;
    error.value = '';
    try {
        const res = await service.button('search').query({ 'integration.status': {} });
        const value = dataset(res, 'integration.status');
        state.value = value?.data ?? value;
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : '集成状态读取失败';
    }
    finally {
        busy.value = false;
    }
}
onMounted(load);
provide(refreshBusinessKey, load);
return {service,state,busy,error,load};
}
