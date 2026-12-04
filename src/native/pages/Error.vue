<script setup lang="ts">
import {useRoute} from 'vue-router';const route=useRoute()
</script><template><section class="n-padded"><van-empty image="error" :description="route.path==='/401'?'当前账号没有此功能权限':'页面不存在'"><van-button type="primary" to="/mobile/menu">返回主菜单</van-button></van-empty></section></template>
