import { PrefabMgr } from './PrefabMgr';
import { GameCfg } from './GameCfg';
import { AudioMgr } from './AudioMgr';
import { PaoPaoUtil } from './PaoPaoUtil';
import { PaoPaoManager } from './PaoPaoManager';
import { Platform } from './Platform';
import { Events } from './Events';
const { ccclass, property } = cc._decorator;

@ccclass
export class RecoverLifeLayer extends cc.Component {
    @property(cc.Sprite)
    timerSprite: cc.Sprite | null = null;

    @property(cc.Button)
    relifeBtn: cc.Button | null = null;

    @property(cc.Button)
    skipBtn: cc.Button | null = null;

    @property(cc.SpriteAtlas)
    uiAtlas: cc.SpriteAtlas | null = null;

    @property(cc.Node)
    videoPlace: cc.Node | null = null;

    private playNode: cc.Node | null = null;
    private tm: number = 0;
    private pasueFlag: boolean = false;
    private _schedule: any = null;
    private shareBtnClicked: boolean = false;
    private videoBtnClicked: boolean = false;
    private _status: string = '';

    start() {
        const t = this;
        GameCfg.shareState ? this.showHelpBtn() : this.showVideoBtn();
        this.initTimer();
        this.runTimerAction();
        this.pasueFlag = false;
        
        cc.director.on("RestMainNodePos", () => {}, this);
        
        if (GameCfg.bannerControl) {
            PaoPaoUtil.instance.hideBannerAdd();
        } else {
            if (this.skipBtn && this.skipBtn.node) {
                this.skipBtn.node.active = false;
            }
            PaoPaoUtil.instance.showBannerAdd(true);
        }
        
        this._schedule = this.scheduleOnce(() => {
            this._schedule = false;
            if (GameCfg.bannerControl) {
                PaoPaoUtil.instance.showBannerAdd(true);
            }
        }, 0.1 * PaoPaoManager.instance.random(10, 20));
        
        this.shareBtnClicked = false;
        this.videoBtnClicked = false;
        this.initVideo();
    }

    private initVideo(): void {
        if (GameCfg.endVideoRemoteInfo.videoRemoteUrl) {
            this.createVideo();
        }
    }

    private initTimer(): void {
        this.tm = 5;
        if (this.timerSprite && this.uiAtlas) {
            this.timerSprite.spriteFrame = this.uiAtlas.getSpriteFrame("ui_fuhuo_djs_sz_" + this.tm);
        }
    }

    private runTimerAction(): void {
        console.log("this.tm ==== ", this.tm);
        const t = this;
        
        if (this.timerSprite && this.timerSprite.node) {
            this.timerSprite.node.runAction(cc.repeatForever(cc.sequence(
                cc.delayTime(1),
                cc.callFunc(() => {
                    if (!t.pasueFlag) {
                        t.tm--;
                        if (t.tm >= 0) {
                            if (t.timerSprite && t.uiAtlas) {
                                t.timerSprite.spriteFrame = t.uiAtlas.getSpriteFrame("ui_fuhuo_djs_sz_" + t.tm);
                            }
                            AudioMgr.instance.playEffect("audio_timer.mp3");
                        } else {
                            if (t.timerSprite && t.timerSprite.node) {
                                t.timerSprite.node.stopAllActions();
                            }
                            if (t.skipBtn && t.skipBtn.node) {
                                t.skipBtn.node.active = true;
                            }
                            t.onSkipBtnCallfunc();
                        }
                    }
                })
            )));
        }
    }

    private showHelpBtn(): void {
        this._status = "share";
        if (this.relifeBtn && this.relifeBtn.node) {
            this.relifeBtn.node.active = false;
            this.relifeBtn.interactable = false;
        }
    }

    private showVideoBtn(): void {
        this._status = "video";
        if (this.relifeBtn && this.relifeBtn.node) {
            this.relifeBtn.node.active = true;
            this.relifeBtn.interactable = true;
        }
        PaoPaoUtil.instance.createVedio(GameCfg.videoIdArr[5]);
    }

    onDestroy(): void {
        if (this._schedule) {
            PaoPaoUtil.instance.showBannerAdd(true);
        }
        PrefabMgr.instance.unloadPrefab(this.node.name);
        PrefabMgr.instance.unloadPrefab("playNode");
        cc.director.targetOff(this);
    }

    public relifeBtnCallfunc(): void {
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "复活继续按钮", "");
        const e = this;
        this.pasueFlag = true;
        AudioMgr.instance.playEffect("btn.mp3");
        
        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (cc.isValid(this.node) && success) {
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "复活继续按钮");
                this.relifeSuccess();
            }else{
                if (cc.isValid(e.node)) {
                    e.videoBtnClicked = false;
                    e.pasueFlag = false;
                    if (e.skipBtn && e.skipBtn.node) {
                        e.skipBtn.node.active = true;
                    }
                    Platform.instance.showToast("Ad unavailable, please try later.");
                }
            }
        });
    }

    private share(t?: boolean): void {
        const e = this;
        this.pasueFlag = true;
        
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic((success: boolean) => {
                if (cc.isValid(e.node)) {
                    e.shareBtnClicked = false;
                    if (success) {
                        e.relifeSuccess();
                    } else {
                        e.runTimerAction();
                        console.error("分享失败");
                        PaoPaoUtil.instance.showModal(() => {
                            e.share(true);
                        });
                    }
                }
            }, t);
        } else {
            this.shareBtnClicked = false;
            console.error("目前状态不能share");
            Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    private relifeSuccess(): void {
        if (cc.isValid(this.node)) {
            this.node.destroy();
            const event = new cc.Event.EventCustom(Events.FU_HUO_SUCCESS);
            cc.director.dispatchEvent(event);
        }
    }

    private helpBtnCallfunc(): void {
        if (!this.shareBtnClicked) {
            this.shareBtnClicked = true;
            this.share();
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    private onSkipBtnCallfunc(): void {
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "复活跳过按钮", "");
        
        if (this._status === "share") {
            this.showVideoBtn();
        } else {
            this.node.destroy();
            const event = new cc.Event.EventCustom(Events.OPEN_RESULT_LAYER);
            cc.director.dispatchEvent(event);
        }
        AudioMgr.instance.playEffect("btn.mp3");
    }

    private videocallback(): void {
        console.log("videocallback   playing");
        /*const t = GameCfg.videoBaseInfo.info;
        const e: any = {};
        e.adId = GameCfg.endVideoRemoteInfo.adId;
        e.siteId = GameCfg.endVideoRemoteInfo.siteId;
        
        const i: any = e.info = {};
        i.advertisingId = t.advertisingId;
        i.apiKey = t.apiKey;
        i.appVersion = t.appVersion;
        i.bundleId = t.bundleId;
        i.channel = t.channel;
        i.language = t.language;
        i.model = t.model;
        i.os = t.os;
        i.osVersion = t.osVersion;
        i.userId = t.userId;
        
        _G.Http.post("https://moregame.gamesuion.com/api/sdk/v3/display", JSON.stringify(e), (success: boolean, response: string) => {
            if (success) {
                const result = JSON.parse(response);
                if (result.code === 0) {
                    console.log("广告视频播放成功  上传");
                }
            }
        });*/
    }

    private videoClickcallback(): void {
        console.log("videoClickcallback   clicked");
        /*Platform.instance.showMarket(GameCfg.endVideoRemoteInfo.videoJumpShopUrl);
        
        const t = GameCfg.videoBaseInfo.info;
        const e: any = {};
        e.adId = GameCfg.endVideoRemoteInfo.adId;
        e.siteId = GameCfg.endVideoRemoteInfo.siteId;
        
        const i: any = e.info = {};
        i.advertisingId = t.advertisingId;
        i.apiKey = t.apiKey;
        i.appVersion = t.appVersion;
        i.bundleId = t.bundleId;
        i.channel = t.channel;
        i.language = t.language;
        i.model = t.model;
        i.os = t.os;
        i.osVersion = t.osVersion;
        i.userId = t.userId;
        
        _G.Http.post("https://moregame.gamesuion.com/api/sdk/v3/display", JSON.stringify(e), (success: boolean, response: string) => {
            if (success) {
                const result = JSON.parse(response);
                if (result.code === 0) {
                    console.log("广告视频点击成功  上传");
                }
            }
        });
        */
    }

    private createVideo(): void {
        console.log("createVideo");
        const node = new cc.Node();
        node.width = 300;
        node.height = 180;
        
        const videoPlayer = node.addComponent(cc.VideoPlayer);
        videoPlayer.resourceType = 0;
        videoPlayer.remoteURL = GameCfg.endVideoRemoteInfo.videoRemoteUrl;
        videoPlayer.keepAspectRatio = true;
        
        if (this.videoPlace) {
            node.parent = this.videoPlace;
        }
        
        node.runAction(cc.sequence(
            cc.delayTime(0.2),
            cc.callFunc(() => {
                videoPlayer.play();
            }.bind(this))
        ));
        
        node.on("playing", this.videocallback, this);
        node.on("clicked", this.videoClickcallback, this);
    }
}