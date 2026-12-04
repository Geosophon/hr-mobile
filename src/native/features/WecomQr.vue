<script setup lang="ts">
import {reactive} from 'vue';import {useBusinessState} from '../logic/components/WecomQrLogin.state.js'
const props=defineProps<{target:string}>(),emit=defineEmits(['authorized']),vm:any=reactive(useBusinessState(props,emit))
</script><template><section class="n-qr"><van-loading v-if="vm.loading"/><van-notice-bar v-if="vm.error" :text="vm.error" wrapable/><iframe v-if="vm.prepared&&!vm.expired" :ref="el=>vm.frame=el" :src="vm.prepared.frameUrl" title="企业微信扫码登录" frameborder="0" sandbox="allow-scripts allow-same-origin allow-forms" @load="vm.frameLoaded"/><p v-if="vm.expired">二维码已过期</p><van-button class="n-link" icon="replay" :loading="vm.loading" @click="vm.refresh">刷新二维码</van-button></section></template>
