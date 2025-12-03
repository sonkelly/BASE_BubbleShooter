import { PrefabMgr } from './PrefabMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { AudioMgr } from './AudioMgr';
import { Platform } from './Platform';
import { PaoPaoManager } from './PaoPaoManager';

const { ccclass, property } = cc._decorator;

@ccclass
export class ComboRewardLayer extends cc.Component {
    @property({ type: cc.Button })
    videoBtn: cc.Button | null = null;

    @property({ type: cc.Button })
    closeBtn: cc.Button | null = null;

    @property({ type: cc.Node })
    bg: cc.Node | null = null;

    private _schedule: any = null;
    private shareBtnClicked: boolean = false;
    private videoBtnClicked: boolean = false;
    private closeCb: (() => void) | null = null;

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
        if (this.closeCb) {
            this.closeCb();
        }
        PrefabMgr.instance.unloadPrefab(`prefab/${this.node.name}`);
    }

    getSuccess() {
        PaoPaoManager.instance.getLongLineUseRight();
        PaoPaoManager.instance.addLongLineGetNum();
        PaoPaoManager.instance.resetComboCount();
        this.node.destroy();
    }

    setCloseCB(cb: () => void) {
        this.closeCb = cb;
    }

    share(isRetry?: boolean) {
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic((success: boolean) => {
                if (cc.isValid(this.node)) {
                    this.shareBtnClicked = false;
                    if (success) {
                        this.getSuccess();
                    } else {
                        PaoPaoUtil.instance.showModal(() => {
                            this.share(true);
                        });
                    }
                }
            }, isRetry);
        } else {
            this.shareBtnClicked = false;
            console.error("目前状态不能share");
            Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    onVideoBtnCallfunc() {
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽Combo奖励点击按钮", "");
        this.videoBtnClicked = true;

        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (cc.isValid(this.node)) {
                this.videoBtnClicked = false;
                if (success) {
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "无尽Combo按钮");
                    this.getSuccess();
                }
            }
        }, () => {
            if (cc.isValid(this.node)) {
                this.videoBtnClicked = false;
                Platform.instance.showToast("after watching the video, you can get mysterious props!");
            }
        });

        AudioMgr.instance.playEffect("btn.mp3");
    }

    onShareBtnCallfunc() {
        if (!this.shareBtnClicked) {
            this.shareBtnClicked = true;
            if (PaoPaoManager.instance.getLongLineGetType() !== "share") {
                this.getSuccess();
            } else {
                this.share();
            }
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    onCloseBtnCallfunc() {
        this.closeLayer();
        AudioMgr.instance.playEffect("btn.mp3");
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽Combo关闭按钮", "");
    }

    closeLayer() {
        if (!this.bg) return;

        const animation = this.bg.getComponent(cc.Animation);
        if (animation) {
            animation.play("PopLengthLayerClose");
            animation.on("finished", () => {
                animation.targetOff(this);
                this.node.destroy();
            }, this);
        } else {
            this.node.destroy();
        }
    }
}