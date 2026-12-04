// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { onBeforeUnmount, onMounted, ref } from "vue";
import { forgetAttempt, prepareWecomQrLogin } from "@native/services/wecom-login";
import { wecomQrCallback } from "@native/services/login-policy";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const frame = ref();
const prepared = ref();
const loading = ref(false);
const loaded = ref(false);
const error = ref('');
const expired = ref(false);
let generation = 0;
let handedOff = false;
let expiryTimer;
let loadTimer;
function clearTimers() { clearTimeout(expiryTimer); clearTimeout(loadTimer); }
async function refresh() {
    const current = ++generation;
    clearTimers();
    if (prepared.value)
        forgetAttempt(prepared.value.state);
    prepared.value = undefined;
    loading.value = true;
    loaded.value = false;
    expired.value = false;
    error.value = '';
    try {
        const result = await prepareWecomQrLogin(props.target);
        if (current !== generation) {
            forgetAttempt(result.state);
            return;
        }
        prepared.value = result;
        loadTimer = setTimeout(() => {
            if (!loaded.value)
                error.value = '二维码加载超时，请刷新重试';
        }, 15000);
        expiryTimer = setTimeout(() => {
            expired.value = true;
            forgetAttempt(result.state);
        }, Math.max(0, result.expiresAt - Date.now()));
    }
    catch (cause) {
        if (current === generation)
            error.value = cause instanceof Error ? cause.message : '二维码加载失败，请重试';
    }
    finally {
        if (current === generation)
            loading.value = false;
    }
}
function frameLoaded() {
    loaded.value = true;
    clearTimeout(loadTimer);
    // 与企业微信官方 WwLogin 的内嵌登录握手一致。
    frame.value?.contentWindow?.postMessage('ask_usePostMessage', 'https://open.work.weixin.qq.com');
}
function authorized(event) {
    const attempt = prepared.value;
    if (!attempt || !loaded.value || expired.value || handedOff || Date.now() >= attempt.expiresAt)
        return;
    if (event.origin !== 'https://open.work.weixin.qq.com' || event.source !== frame.value?.contentWindow)
        return;
    const callback = wecomQrCallback(event.data, attempt.callback, attempt.state);
    if (!callback)
        return;
    handedOff = true;
    clearTimers();
    emit('authorized', callback);
}
onMounted(() => { window.addEventListener('message', authorized); void refresh(); });
onBeforeUnmount(() => {
    generation++;
    clearTimers();
    window.removeEventListener('message', authorized);
    if (prepared.value && !handedOff)
        forgetAttempt(prepared.value.state);
});
return {props,emit,frame,prepared,loading,loaded,error,expired,generation,handedOff,expiryTimer,loadTimer,clearTimers,refresh,frameLoaded,authorized};
}
