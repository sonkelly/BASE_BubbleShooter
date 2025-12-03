import { PrefabMgr } from './PrefabMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { AudioMgr } from './AudioMgr';
import { Events } from './Events';
import { PaoPaoManager } from './PaoPaoManager';

const { ccclass, property } = cc._decorator;

@ccclass
export class GiftLayer extends cc.Component {
    @property(cc.Button)
    videoBtn: cc.Button | null = null;

    @property(cc.Button)
    closeBtn: cc.Button | null = null;

    @property(cc.Node)
    boxNode: cc.Node | null = null;

    @property(cc.Animation)
    boxAni: cc.Animation | null = null;

    private closeCb: ((success: boolean) => void) | null = null;
    private _schedule: any = null;
    private shareBtnClicked: boolean = false;
    private videoBtnClicked: boolean = false;

    start() {
        console.log("gift layer onStart");
        
        if (this.boxAni) {
            this.boxAni.on(cc.Animation.EventType.FINISHED, this.onBoxFinished, this);
        }

        if (this.videoBtn && this.videoBtn.node) {
            this.videoBtn.node.active = true;
            this.videoBtn.interactable = true;
        }

        cc.director.on("RestMainNodePos", () => {}, this);

        this._schedule = this.scheduleOnce(() => {
            this._schedule = null;
            if (GameCfg.bannerControl) {
                PaoPaoUtil.instance.showBannerAdd(true);
            }
        }, 0.1 * PaoPaoManager.instance.random(10, 20));
        this.shareBtnClicked = false;
        this.videoBtnClicked = false;
    }

    setCloseCB(cb: (success: boolean) => void) {
        this.closeCb = cb;
    }

    onBoxFinished() {
        if (this.boxAni) {
            this.boxAni.play("shenmiliwu_loop_ef");
        }
    }

    onDestroy() {
        PaoPaoUtil.instance.showBannerAdd(true);
        PrefabMgr.instance.unloadPrefab("prefab/" + this.node.name);
        cc.director.targetOff(this);
    }

    getSuccess() {
        if (this.closeBtn) {
            this.closeBtn.interactable = false;
        }
        if (this.videoBtn) {
            this.videoBtn.interactable = false;
        }

        if (this.closeCb) {
            this.closeCb(true);
        }

        cc.tween(this.node)
            .delay(0.5)
            .to(0.1, { opacity: 0 })
            .call(() => {
                this.node.destroy();
            })
            .start();

        if (this.boxNode && this.boxNode.parent) {
            let e = this.boxNode.parent.convertToWorldSpaceAR(this.boxNode.position)
            let i = new cc.Event.EventCustom(Events.REWARD_PROP);
                i.setUserData(e),
                cc.director.dispatchEvent(i)
        }
    }

    share(isRetry?: boolean) {
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic((success: boolean) => {
                if (this.node.isValid) {
                    this.shareBtnClicked = false;
                    if (success) {
                        this.getSuccess();
                    } else {
                        console.error("分享失败");
                        PaoPaoUtil.instance.showModal(() => {
                            this.share(true);
                        });
                    }
                }
            }, isRetry);
        } else {
            this.shareBtnClicked = false;
            console.error("目前状态不能share");
            // Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    onVideoBtnCallfunc() {
        this.videoBtnClicked = true;
        
        // Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "宝箱视频点击按钮", "rewardBoxContinue");
        
        // Platform.instance.createRewardedVideoAd("", (success: boolean) => {
        //     this.videoBtnClicked = false;
        //     if (this.node.isValid && success) {
        //         // Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "宝箱视频点击");
        //         this.getSuccess();
        //     }
        // }, () => {
        //     this.videoBtnClicked = false;
        //     return this.node.isValid;
        // });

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
        if (this.closeCb) {
            this.closeCb(false);
        }
        
        // Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "宝箱跳过按钮", "rewardBoxskip");
        
        this.node.destroy();
        AudioMgr.instance.playEffect("btn.mp3");
    }
}