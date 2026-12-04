// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import {useCaptchaService,useSessionStore} from '@skzz/libs-base';
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { beginWecomLogin, bindWecomLogin, clearLoginSession, currentLoginMode, enterHrContext, finishWecomLogin, forgetAttempt, loginAttempt, LoginError, passwordLogin } from "@native/services/wecom-login";
import { oauthParameters, safeLoginTarget } from "@native/services/login-policy";
export function useBusinessState(__props={},__emit=()=>{}) {
const route = useRoute();
const router = useRouter();
const appTitle = import.meta.env.VITE_APP_TITLE;
const mode = currentLoginMode();
const loginView = ref(mode === 'qr' ? 'qr' : 'password');
const loading = ref(false);
const error = ref('');
const status = ref('正在检查登录状态…');
const captcha = ref('');
const binding = ref();
const form = reactive({ username: '', password: '', captcha: '', captchaId: '' });
const showPassword = computed(() => (mode !== 'wecom' && loginView.value === 'password') || !!binding.value);
const target = ref(safeLoginTarget(route.query.redirect));
let captchaRequest = 0;
async function loadCaptcha() {
    const request = ++captchaRequest;
    try {
        const result = await useCaptchaService().gen();
        if (request !== captchaRequest || !showPassword.value)
            return;
        captcha.value = result?.captcha ?? '';
        form.captchaId = result?.captchaId ?? '';
    }
    catch {
        if (request === captchaRequest && showPassword.value)
            error.value = '验证码加载失败，请点击刷新';
    }
}
async function enter() {
    const passwordPage = await enterHrContext();
    await router.replace(passwordPage || target.value);
}
async function login() {
    if (loading.value || !showPassword.value)
        return;
    loading.value = true;
    error.value = '';
    try {
        await passwordLogin({ ...form });
        if (binding.value) {
            await bindWecomLogin(binding.value.accountId, binding.value.state);
            forgetAttempt(binding.value.state);
            binding.value = undefined;
        }
        await enter();
        form.password = '';
    }
    catch (cause) {
        error.value = cause instanceof Error ? cause.message : '登录失败，请重试';
    }
    finally {
        form.captcha = '';
        loading.value = false;
        if (showPassword.value)
            await loadCaptcha();
    }
}
async function start(suppliedCallback) {
    if (loading.value)
        return;
    loading.value = true;
    error.value = '';
    try {
        const callback = suppliedCallback || oauthParameters(location.href);
        if (callback.error)
            throw new LoginError('企微授权未完成，请重新授权', 400);
        if (callback.state) {
            const attempt = loginAttempt(callback.state);
            target.value = attempt.target;
            // 地址仅保留 state 以恢复 NEED_BIND，一次性 code 不进入日志。
            const cleaned = new URL(location.href);
            cleaned.search = '';
            cleaned.hash = `/login/wecom?state=${encodeURIComponent(callback.state)}`;
            history.replaceState(history.state, '', cleaned);
            status.value = '正在验证企业微信身份…';
            const result = await finishWecomLogin(callback.state, callback.code);
            if (result.status === 'SUCCESS' && result.session?.sessionId) {
                forgetAttempt(callback.state);
                await enter();
            }
            else if (result.status === 'NEED_BIND' && result.account?.id) {
                binding.value = { state: callback.state, accountId: result.account.id };
                status.value = '请登录已有平台账号并确认绑定企业微信';
                await loadCaptcha();
            }
            else if (result.status !== 'NEED_AUTH') {
                throw new LoginError(result.message || '企微登录未完成，请重新授权');
            }
            return;
        }
        if (useSessionStore().getSessionId) {
            try {
                await enter();
                return;
            }
            catch (cause) {
                if (!(cause instanceof LoginError) || cause.code !== 401)
                    throw cause;
                clearLoginSession();
            }
        }
        if (mode === 'wecom') {
            status.value = '正在前往企业微信授权…';
            await beginWecomLogin(target.value);
        }
        else {
            status.value = '使用企业平台账号登录';
            if (showPassword.value)
                await loadCaptcha();
        }
    }
    catch (cause) {
        error.value = cause instanceof Error ? cause.message : '登录服务暂不可用，请重试';
    }
    finally {
        loading.value = false;
    }
}
async function switchLogin() {
    if (loading.value || binding.value)
        return;
    captchaRequest++;
    try {
        const callback = oauthParameters(location.href);
        if (callback.state)
            forgetAttempt(callback.state);
    }
    catch { /* 参数冲突时切换到全新的登录请求。 */ }
    resetCallbackAddress();
    loginView.value = loginView.value === 'password' ? 'qr' : 'password';
    error.value = '';
    form.password = '';
    form.captcha = '';
    if (showPassword.value)
        await loadCaptcha();
}
async function reauthorize() {
    if (binding.value)
        forgetAttempt(binding.value.state);
    binding.value = undefined;
    resetCallbackAddress();
    await start();
}
function resetCallbackAddress() {
    const url = new URL(location.href);
    url.search = '';
    url.hash = `/login?redirect=${encodeURIComponent(target.value)}`;
    history.replaceState(history.state, '', url);
}
onMounted(async () => {
    if (route.query.authError) {
        error.value = String(route.query.authError);
        if (showPassword.value)
            await loadCaptcha();
        return;
    }
    await start();
});
return {route,router,appTitle,mode,loginView,loading,error,status,captcha,binding,form,showPassword,target,captchaRequest,loadCaptcha,enter,login,start,switchLogin,reauthorize,resetCallbackAddress};
}
