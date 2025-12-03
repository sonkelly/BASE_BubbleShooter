import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { PaoPaoUtil } from './PaoPaoUtil';
import { StageConfigManager } from './StageConfigManager';
import { Platform } from './Platform';
import { Events } from './Events';

const { ccclass, property } = cc._decorator;

@ccclass
export class StageGameFailResult extends cc.Component {
    @property(cc.Node)
    bg: cc.Node = null;

    start() {
        Platform.instance.showInsertAd();
        PaoPaoUtil.instance.showBannerAdd(true);
        
        const level = StageConfigManager.instance.getLevel();
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "关卡失败", "" + level);
    }

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
        PaoPaoUtil.instance.hideBannerAdd();
    }

    onCloseBtnCallfunc() {
        this.insertAdFunc();
        
        const event = new cc.Event.EventCustom(Events.EXIT_STAGE_GAME_LAYER);
        event.setUserData("stageMapLayer");
        cc.director.dispatchEvent(event);
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    reStartBtnCallfunc() {
        this.insertAdFunc();
        
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "玩关卡几关", "" + StageConfigManager.instance.getLevel());
        
        const animation = this.bg.getComponent(cc.Animation);
        if (animation) {
            animation.play("bgClose");
            animation.on("finished", () => {
                animation.targetOff(this);
                this.node.destroy();
                
                const event = new cc.Event.EventCustom(Events.RESTART);
                cc.director.dispatchEvent(event);
            }, this);
        }
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    private insertAdFunc() {
        if (Platform.instance.isForceVideo()) {
            Platform.instance.showInsertAdStrategy1(StageConfigManager.instance.getLevel());
        }
    }
}