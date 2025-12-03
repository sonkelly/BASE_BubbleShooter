import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { Platform } from './Platform';
import { StageConfigManager } from './StageConfigManager';
import { Events } from './Events';
const { ccclass, property } = cc._decorator;


enum LogEventType {
    SelectContent = 'select_content'
}

@ccclass
export class StageGameRevive extends cc.Component {
    @property(cc.Node)
    bg: cc.Node = null;

    private videoBtnClicked: boolean = false;

    start() {
        Platform.instance.showInsertAd();
        
        const anim = this.bg.getComponent(cc.Animation);
        if (anim) {
            anim.play();
            anim.on('finished', () => {
                anim.targetOff(this);
            }, this);
        }
    }

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }

    tryBtnClick() {
        const anim = this.bg.getComponent(cc.Animation);
        if (anim) {
            anim.play('bgClose');
            anim.on('finished', () => {
                anim.targetOff(this);
                this.node.destroy();
                
                const event = new cc.Event.EventCustom(Events.RESTART);
                cc.director.dispatchEvent(event);
            }, this);
        }
    }

    onCloseBtnCallfunc(shouldExit: boolean) {
        if (shouldExit) {
            const event = new cc.Event.EventCustom(Events.EXIT_STAGE_GAME_LAYER);
            (event as any).setUserData('stageMapLayer');
            cc.director.dispatchEvent(event);
            AudioMgr.instance.playEffect('btn.mp3');
        }
    }

    getSuccess() {
        StageConfigManager.instance.setEliMutex(false);
        StageConfigManager.instance.setGameOver(false);
        StageConfigManager.instance.addStep();
        StageConfigManager.instance.setHasAddStep(true);
        this.closeLayer(false);
        
        const event = new cc.Event.EventCustom(Events.ADD_BULLET_SUCCESS);
        cc.director.dispatchEvent(event);
    }

    onVideoBtnCallfunc() {
        this.videoBtnClicked = true;
        
        Platform.instance.logEvent(
            LogEventType.SelectContent, 
            "点击了关卡加5球按钮", 
            "" + StageConfigManager.instance.getLevel()
        );
        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (this.node.isValid) {
                this.videoBtnClicked = false;
                if (success) {
                    Platform.instance.logEvent(
                        LogEventType.SelectContent, 
                        "有效视频观看", 
                        "加5球按钮"
                    );
                    this.getSuccess();
                } else {
                    Platform.instance.showToast("You have to finish watching video");
                }
            }
        });
        
        AudioMgr.instance.playEffect('btn.mp3');
    }

    closeLayer(shouldExit: boolean = true) {
        const anim = this.bg.getComponent(cc.Animation);
        if (anim) {
            anim.play('bgClose');
            anim.on('finished', () => {
                anim.targetOff(this);
                this.onCloseBtnCallfunc(shouldExit);
                this.node.destroy();
            }, this);
        }
    }

    private share() {
        // Share implementation
    }
}