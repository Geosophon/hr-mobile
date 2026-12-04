// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { ref } from "vue";
import { useRouter } from "vue-router";
import { clearLoginSession, ssoDataset } from "@native/services/wecom-login";
export function useBusinessState(__props={},__emit=()=>{}) {
const password = ref('');
const confirmation = ref('');
const error = ref('');
const busy = ref(false);
const router = useRouter();
async function submit() {
    if (busy.value)
        return;
    if (!password.value || password.value !== confirmation.value) {
        error.value = '请输入新密码，并确保两次输入一致';
        return;
    }
    busy.value = true;
    error.value = '';
    try {
        await ssoDataset('modify', 'user.modifyPassword', { oldPassword: '', password: password.value, rePassword: confirmation.value });
        clearLoginSession();
        await router.replace('/login');
    }
    catch (cause) {
        error.value = cause instanceof Error ? cause.message : '修改密码失败，请重试';
    }
    finally {
        busy.value = false;
        password.value = '';
        confirmation.value = '';
    }
}
return {password,confirmation,error,busy,router,submit};
}
