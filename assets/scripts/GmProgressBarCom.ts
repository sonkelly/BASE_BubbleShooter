import { GmBaseCom } from './GmBaseCom';

const { ccclass, property, executeInEditMode, inspector, requireComponent, menu, disallowMultiple } = cc._decorator;

@ccclass
@inspector('packages://gm_binder_plugin/inspector/com/binder/coms/com_progressbar.js')
@menu('Gm/Binder/ProgressBarBind')
export default class GmProgressBarCom extends GmBaseCom {
    @property
    min_num: number = 0;

    @property
    max_num: number = 1;

    onLoad(): void {
        this.com_type = "cc.ProgressBar";
        this.modifycontrol_enable_show = false;
        super.onLoad();
    }

    comListenerFunc(event: any, customEventData: any, value: string, index: number): void {
        super.comListenerFunc(event, customEventData, value, index);
        
        let progressValue = parseFloat(value);
        
        // Clamp value between min_num and max_num
        progressValue = Math.max(this.min_num, Math.min(this.max_num, progressValue));
        
        // Normalize to 0-1 range
        const normalizedProgress = (progressValue - this.min_num) / (this.max_num - this.min_num);
        
        if (this.more_enable) {
            const targetComponent = this.coms[index];
            if (targetComponent && targetComponent instanceof cc.ProgressBar) {
                targetComponent.progress = normalizedProgress;
            }
        } else {
            if (this.com && this.com instanceof cc.ProgressBar) {
                this.com.progress = normalizedProgress;
            }
        }
    }
}