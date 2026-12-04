<script setup lang="ts">
import {ref,computed} from 'vue';import {useMobileMenus} from '../menus';import {menuGroups} from '../../mobile-policy'
import {menuIcon as icon} from '../menu-icons'
const keyword=ref(''),{tree}=useMobileMenus(),groups=computed(()=>menuGroups(tree.value,keyword.value))
</script><template><section class="n-padded n-menu"><van-search v-model="keyword" placeholder="搜索功能" background="transparent"/><section v-for="group in groups" :key="group.id" class="n-section"><header><h3>{{group.title}}</h3><span class="n-muted">{{group.children.length}} 个功能</span></header><van-grid :column-num="3" :border="false"><van-grid-item v-for="item in group.children" :key="item.id" :to="item.path" :icon="icon(item.id)" :text="item.title"/></van-grid></section><van-empty v-if="!groups.length" :description="keyword?'没有匹配的功能':'暂无已授权功能'"/></section></template>
