import {createApp} from 'vue'
import {createPinia} from 'pinia'
import Vant,{showFailToast} from 'vant'
import 'vant/lib/index.css'
import App from './App.vue'
import router from './router'
import setupService from './services'
import {installSessionAccessReset} from './services/session-access'
import {installSessionExpiryHandling} from './services/session-expiry'
import './native.css'
setupService()
const app=createApp(App)
app.use(createPinia())
installSessionAccessReset(router)
installSessionExpiryHandling(router)
app.use(Vant)
app.use(router)
app.config.errorHandler=(error)=>{console.error('[mobile]',error);showFailToast(error instanceof Error?error.message:'页面处理失败，请重试')}
app.mount('#app')
