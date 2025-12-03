import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { Platform } from './Platform';

const { ccclass, property } = cc._decorator;

@ccclass
export class ResultLayer extends cc.Component {
    @property(cc.Label)
    scoreLabel: cc.Label | null = null;

    private playNode: cc.Node | null = null;
    private _schedule: any = null;

    onDestroy() {
        if (this._schedule) {
            PaoPaoUtil.instance.showBannerAdd(true);
        }
        cc.director.targetOff(this);
        PrefabMgr.instance.unloadPrefab(this.node.name);
        PrefabMgr.instance.unloadPrefab("playNode");
    }

    start() {
        
        Platform.instance.showInsertAd();
        this.scoreLabel!.string = PaoPaoManager.instance.getScore().toString();
        
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽模式当周分", PaoPaoManager.instance.getScore().toString());
        
        cc.director.on("RestMainNodePos", () => {
            console.warn("rank RestMainNodePos");
        }, this);

        if (GameCfg.bannerControl) {
            PaoPaoUtil.instance.hideBannerAdd();
        } else {
            PaoPaoUtil.instance.showBannerAdd(true);
        }

        this._schedule = this.scheduleOnce(() => {
            this._schedule = null;
            if (GameCfg.bannerControl) {
                PaoPaoUtil.instance.showBannerAdd(true);
            }
        }, 0.1 * PaoPaoManager.instance.random(10, 20));
    }

    onChallengeBtnCallfunc() {
        this.share();
        AudioMgr.instance.playEffect("btn.mp3");
    }

    onRankBtnCallfunc() {
        AudioMgr.instance.playEffect("btn.mp3");
    }

    share(t?: any) {
        PaoPaoUtil.instance.getSharePic((success: boolean) => {
            if (success) {
                this.relifeSuccess();
            } else {
                console.error("分享失败");
                PaoPaoUtil.instance.showModal(() => {
                    this.share(true);
                });
            }
        }, t);
    }

    closeCb() {        
        if (GameCfg.debug) {
            const event = new cc.Event.EventCustom("EXIT_GAME_LAYER");
            event.setUserData("startLayer");
            cc.director.dispatchEvent(event);
        } else {
            const event = new cc.Event.EventCustom("EXIT_STAGE_GAME_LAYER");
            event.setUserData("startLayer");
            cc.director.dispatchEvent(event);
        }
        
        AudioMgr.instance.playEffect("btn.mp3");
        this.node.destroy();
    }

    resetCb() {        
        const event = new cc.Event.EventCustom("RESTART");
        cc.director.dispatchEvent(event);
        
        AudioMgr.instance.playEffect("btn.mp3");
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽模式重新开始按钮", "");
        
        this.node.destroy();

        if (Platform.instance.isForceVideo()) {
            Platform.instance.createRewardedVideoAd("", (success: boolean) => {
                const rewardData: any = {};
                if (success) {
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "无尽强制视频");
                    
                    let propId = PaoPaoManager.instance.propId.BOMB;
                    if (Math.floor(2 * Math.random()) === 0) {
                        propId = PaoPaoManager.instance.propId.COLOR;
                    }
                    
                    rewardData.type = propId;
                    rewardData.num = 1;
                    rewardData.doubleFlag = false;
                    
                    const rewardEvent = new cc.Event.EventCustom("Event_OpenCommonRewardUI");
                    rewardEvent.setUserData(rewardData);
                    cc.director.dispatchEvent(rewardEvent);
                }
                console.log("force pop video ================ ", rewardData);
            }, () => {});
        }
    }

    shareBtnClick() {
        AudioMgr.instance.playEffect("btn.mp3");
        Platform.instance.shareAsync();
    }

    private relifeSuccess() {
        // 复活成功逻辑
    }
}