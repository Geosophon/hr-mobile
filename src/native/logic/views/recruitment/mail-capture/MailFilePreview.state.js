// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import {getSessionId} from '@skzz/libs-base';
import axios from "axios";
import { getBusinessBaseUrl } from "@native/services";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const service = useDataService('mailCaptureList');
const PdfPreview = void 0;
async function loadFile(file, signal) {
    const result = await service.button('download').query({ 'mailCapture.download': { id: props.messageId, partId: file.assetId } });
    const value = dataset(result, 'mailCapture.download'), permit = value?.data ?? value;
    const response = await axios.get(getBusinessBaseUrl().replace(/\/$/, '') + permit.path, { headers: { 'X-HR-Mail-Ticket': permit.ticket, sessionId: getSessionId() || '', applicationId: 'hr', clientId: 'qw' }, responseType: 'blob', signal });
    return { blob: response.data, fileName: permit.fileName };
}
return {props,service,PdfPreview,loadFile};
}
