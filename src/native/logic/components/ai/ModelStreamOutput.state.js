// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';

export function useBusinessState(__props={},__emit=()=>{}) {
__props;
function formatted(value) {
    try {
        return JSON.stringify(JSON.parse(value), null, 2);
    }
    catch {
        return value;
    }
}
return {formatted};
}
