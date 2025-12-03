import { AudioMgr } from './AudioMgr';
import { Platform } from './Platform';

const { ccclass, property } = cc._decorator;

@ccclass
export class ResetBtn extends cc.Component {
    start() {}

    onClick() {
        this.node.parent.parent.destroy();
        
        const restartEvent = new cc.Event.EventCustom('RESTART', true);
        cc.director.dispatchEvent(restartEvent);
        
        AudioMgr.instance.playEffect('btn.mp3');
        
        if (Platform.instance.logEvent) {
            Platform.instance.logEvent(
                Platform.instance.LogEventType.SelectContent, 
                "无尽模式重新开始按钮", 
                ""
            );
        }
    }
}