import { PrefabMgr } from './PrefabMgr';
import { GameCfg } from './GameCfg';
import { AudioMgr } from './AudioMgr';
import { PaoPaoUtil } from './PaoPaoUtil';
import { StageConfigManager } from './StageConfigManager';
import { Platform } from './Platform';

const { ccclass, property } = cc._decorator;

@ccclass
export class StageReward extends cc.Component {
    @property(cc.Node)
    bg: cc.Node = null;

    @property(cc.Label)
    goldNum: cc.Label = null;

    @property({
        type: cc.Button
    })
    nextBtn: cc.Button = null;

    @property({
        type: cc.Button
    })
    videoBtn: cc.Button = null;

    @property({
        type: cc.Node
    })
    mask: cc.Node = null;

    private _lv: number = 0;
    private _reward: number = 0;
    private _cf: Function | null = null;
    private _closeCb: Function | null = null;
    private videoBtnClicked: boolean = false;
    private shareBtnClicked: boolean = false;

    start() {
        this.nextBtn.node.active = false;
        this.videoBtn.node.active = true;
        this.videoBtn.interactable = true;
        this.showBanner();
    }

    showBanner(): void {
        // Implementation
    }

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
        PaoPaoUtil.instance.hideBannerAdd();
    }

    setLv(t: number) {
        this._lv = t;
        this._reward = StageConfigManager.instance.get3StarReward(t);
        this.goldNum.string = ":" + this._reward;
    }

    onCloseBtnCallfunc() {
        const e = this.bg.getComponent(cc.Animation);
        if (e) {
            this.mask.runAction(cc.fadeOut(0.2));
            e.play("bgClose");
            e.on("finished", () => {
                e.targetOff(this);
                this._closeCb && this._closeCb();
                this.node.destroy();
            }, this);
        }
        AudioMgr.instance.playEffect("btn.mp3");
    }

    onNextBtnCallfunc() {
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "玩关卡几关", "" + StageConfigManager.instance.getLevel());
        
        const e = this.bg.getComponent(cc.Animation);
        if (e) {
            e.play("bgClose");
            e.on("finished", () => {
                e.targetOff(this);
                this._cf && this._cf();
                this.node.destroy();
            }, this);
        }
        
        if (!this.cf) {
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    setNextCallfunc(t: Function) {
        this._cf = t;
    }

    setCloseCallfunc(t: Function) {
        this._closeCb = t;
    }

    getSuccess() {
        this.videoBtn.node.active = false;
        this.videoBtn.interactable = false;
        this.nextBtn.node.active = true;
        StageConfigManager.instance.changeMetexByModule("StageReward");
        StageConfigManager.instance.addDiamond(this._reward);
        StageConfigManager.instance.setStageInfo(this._lv, {
            reward: 1
        });
    }

    share(t?: boolean) {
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
            }, t);
        } else {
            this.shareBtnClicked = false;
            console.error("目前状态不能share");
            Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    onVideoBtnCallfunc() {
        this.videoBtnClicked = true;
        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (cc.isValid(this.node)) {
                this.videoBtnClicked = false;
                if (success) {
                    this.getSuccess();
                }
            }
        });
        AudioMgr.instance.playEffect("btn.mp3");
    }

    onShareBtnCallfunc() {
        this.share();
        AudioMgr.instance.playEffect("btn.mp3");
    }
}