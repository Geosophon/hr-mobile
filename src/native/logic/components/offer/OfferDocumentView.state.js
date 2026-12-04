// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
import DOMPurify from "dompurify";
import "@native/features/offer-document.css";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const safe = computed(() => DOMPurify.sanitize(props.html || '', { ADD_ATTR: ['style'], FORBID_TAGS: ['iframe', 'object', 'embed', 'svg', 'form', 'input'], FORBID_ATTR: ['id'] }));
return {props,safe};
}
