// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const model = mobileModel(__props, __emit, { required: true });
const props = __props;
const tree = computed(() => {
    const nodes = new Map(props.options.map(category => [String(category.value), { value: category.value, label: category.label }]));
    const roots = [];
    for (const category of props.options) {
        const node = nodes.get(String(category.value));
        const parent = category.parentId == null ? undefined : nodes.get(String(category.parentId));
        if (parent && parent !== node) {
            const prefix = parent.label + ' / ';
            if (node.label.startsWith(prefix))
                node.label = node.label.slice(prefix.length);
            if (!parent.children)
                parent.children = [];
            parent.children.push(node);
        }
        else
            roots.push(node);
    }
    return roots;
});
return {model,props,tree};
}
