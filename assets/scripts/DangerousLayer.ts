import { PrefabMgr } from './PrefabMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { AudioMgr } from './AudioMgr';
import { Platform } from './Platform';
import { PaoPaoManager } from './PaoPaoManager';
import { Events } from './Events';
const { ccclass, property } = cc._decorator;

@ccclass
export class DangerousLayer extends cc.Component {
    @property({ type: cc.Button })
    videoBtn: cc.Button | null = null;

    @property({ type: cc.Button })
    closeBtn: cc.Button | null = null;

    @property({ type: cc.Node })
    inner: cc.Node | null = null;

    private _schedule: any = null;
    private shareBtnClicked: boolean = false;
    private videoBtnClicked: boolean = false;

    start() {
        if (this.videoBtn && this.videoBtn.node) {
            this.videoBtn.node.active = true;
            this.videoBtn.interactable = true;
        }

        this._schedule = this.scheduleOnce(() => {
            this._schedule = null;
            if (GameCfg.bannerControl) {
                PaoPaoUtil.instance.showBannerAdd(true);
            }
        }, 0.1 * PaoPaoManager.instance.random(10, 20));

        this.shareBtnClicked = false;
        this.videoBtnClicked = false;
    }

    onDestroy() {
        if (this._schedule) {
            PaoPaoUtil.instance.showBannerAdd(true);
        }
        PrefabMgr.instance.unloadPrefab("prefab/" + this.node.name);
    }

    getSuccess() {
        if (this.closeBtn && this.closeBtn.node) {
            this.closeBtn.node.active = false;
            this.closeBtn.interactable = false;
        }

        if (this.videoBtn && this.videoBtn.node) {
            this.videoBtn.node.active = false;
            this.videoBtn.interactable = false;
        }

        if (this.inner) {
            const worldPos = this.inner.parent!.convertToWorldSpaceAR(this.inner.position);
            const event = new cc.Event.EventCustom(Events.REWARD_PROP);
            (event as any).setUserData(worldPos);
            cc.director.getScene()?.emit(Events.REWARD_PROP, worldPos);
        }

        PaoPaoManager.instance.changeMetexByModule("dangerousLayer");

        this.node.runAction(cc.sequence(
            cc.delayTime(0.5),
            cc.fadeOut(0.1),
            cc.callFunc(() => {
                if (cc.isValid(this.node)) {
                    this.node.destroy();
                }
            })
        ));
    }

    share() {
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic((success: boolean) => {
                if (cc.isValid(this.node)) {
                    this.shareBtnClicked = false;
                    if (success) {
                        this.getSuccess();
                    } else {
                        PaoPaoUtil.instance.showModal(() => {
                            this.share();
                        });
                    }
                }
            });
        } else {
            this.shareBtnClicked = false;
            console.error("目前状态不能share");
            Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    onVideoBtnCallfunc() {
        this.videoBtnClicked = true;
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽危险界面点击按钮", "");

        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (cc.isValid(this.node)) {
                this.videoBtnClicked = false;
                if (success) {
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "无尽危险界面按钮");
                    this.getSuccess();
                }else{
                    if (cc.isValid(this.node)) {
                        this.videoBtnClicked = false;
                    }
                }
            }
        });

        AudioMgr.instance.playEffect("btn.mp3");
    }

    onShareBtnCallfunc() {
        if (!this.shareBtnClicked) {
            this.shareBtnClicked = true;
            this.share();
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    onCloseBtnCallfunc() {
        if (cc.isValid(this.node)) {
            this.node.destroy();
        }
        AudioMgr.instance.playEffect("btn.mp3");
    }
}