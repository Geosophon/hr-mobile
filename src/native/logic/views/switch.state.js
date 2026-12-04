// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import {useSsoService} from '@skzz/libs-base';
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { HR_APPLICATION_ID, HR_TENANT_ID, resolveHrContext } from "@native/services/hr-context";
export function useBusinessState(__props={},__emit=()=>{}) {
const router = useRouter();
const title = import.meta.env.VITE_APP_TITLE;
const loading = ref(false);
const error = ref('');
async function enter() {
    if (loading.value)
        return;
    loading.value = true;
    error.value = '';
    try {
        const sso = useSsoService();
        resolveHrContext(await sso.listApplicationsWithTenants());
        await sso.switchContext(HR_TENANT_ID, HR_APPLICATION_ID);
        await router.replace('/');
    }
    catch (cause) {
        error.value = cause instanceof Error ? cause.message : '进入 HR 失败，请重试。';
    }
    finally {
        loading.value = false;
    }
}
onMounted(enter);
return {router,title,loading,error,enter};
}
