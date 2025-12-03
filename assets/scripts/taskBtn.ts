import { AudioMgr } from './AudioMgr';
import { Events } from './Events';
import { Platform } from './Platform';
const { ccclass, property } = cc._decorator;

@ccclass
export class taskBtn extends cc.Component {

    start() {}

    onClicked() {
        const event = new cc.Event.EventCustom(Events.OPEN_TASK_LAYER);
        cc.director.dispatchEvent(event);
        AudioMgr.instance.playEffect('btn.mp3');
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开任务界面", "");
    }
}