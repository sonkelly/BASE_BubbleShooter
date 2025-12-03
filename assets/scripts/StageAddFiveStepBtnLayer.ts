import { PrefabMgr } from './PrefabMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { AudioMgr } from './AudioMgr';
import { Events } from './Events';
import { StageConfigManager } from './StageConfigManager';
import { Platform } from './Platform';
import { PaoPaoManager } from './PaoPaoManager';

const { ccclass, property } = cc._decorator;

@ccclass
export class StageAddFiveStepBtnLayer extends cc.Component {
    @property(cc.Button)
    videoBtn: cc.Button | null = null;

    @property(cc.Node)
    bg: cc.Node | null = null;

    @property(cc.Node)
    mask: cc.Node | null = null;

    private _schedule: any = null;
    private videoBtnClicked: boolean = false;

    start() {
        if (!this.videoBtn || !this.videoBtn.node) return;

        this.videoBtn.node.active = true;
        this.videoBtn.interactable = true;
        
        PaoPaoUtil.instance.createVedio(GameCfg.videoIdArr[14]);
        
        this._schedule = this.scheduleOnce(() => {
            if (this.node && this.node.isValid) {
                this._schedule = null;
                if (GameCfg.bannerControl) {
                    PaoPaoUtil.instance.showBannerAdd(true);
                }
            }
        }, 0.1 * PaoPaoManager.instance.random(10, 20));
        this.videoBtnClicked = false;
    }

    onDestroy() {
        PaoPaoUtil.instance.hideBannerAdd();
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }

    getSuccess() {
        StageConfigManager.instance.addStep();
        StageConfigManager.instance.setHasAddStep(true);
        this.closeLayer();
        const event = new cc.Event.EventCustom(Events.ADD_BULLET_SUCCESS);
        cc.director.dispatchEvent(event);
    }

    onVideoBtnCallfunc() {
        this.videoBtnClicked = true;
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "点击了关卡加5球按钮", "" + StageConfigManager.instance.getLevel());
        
        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (this.node && this.node.isValid) {
                this.videoBtnClicked = false;
                if (success) {
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "加5球按钮");
                    this.getSuccess();
                } else {
                    Platform.instance.showToast("You have to finish watching video");
                }
            }
        });
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    onCloseBtnCallfunc() {
        this.closeLayer();
        AudioMgr.instance.playEffect("btn.mp3");
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "关卡模式关闭加5球", "" + StageConfigManager.instance.getLevel());
    }

    closeLayer() {
        if (!this.bg || !this.mask) return;

        const animation = this.bg.getComponent(cc.Animation);
        if (animation) {
            this.mask.runAction(cc.fadeOut(0.2));
            animation.play("bgAddFiveClose");
            animation.on("finished", () => {
                animation.targetOff(this);
                this.node.destroy();
            }, this);
        }
    }
}