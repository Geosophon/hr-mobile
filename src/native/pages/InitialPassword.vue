<script setup lang="ts">
import {reactive} from 'vue';import {useBusinessState} from '../logic/views/initial-password.state.js'
const vm:any=reactive(useBusinessState())
</script><template><main class="n-auth"><h1>设置新密码</h1><p class="n-muted">首次登录请更新密码，保存后重新登录。</p><van-notice-bar v-if="vm.error" :text="vm.error" wrapable/><van-form @submit="vm.submit"><van-field v-model="vm.password" label="新密码" type="password" autocomplete="new-password" :rules="[{required:true,message:'填写新密码'}]"/><van-field v-model="vm.confirmation" label="确认密码" type="password" autocomplete="new-password" :rules="[{required:true,message:'再次输入密码'}]"/><van-button type="primary" native-type="submit" block :loading="vm.busy">保存新密码</van-button></van-form></main></template>
