import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { PaoPaoUtil } from './PaoPaoUtil';
import { StageConfigManager } from './StageConfigManager';
import { PaoPaoManager } from './PaoPaoManager';
import { Events } from './Events';
import { Platform } from './Platform';

const { ccclass, property } = cc._decorator;

@ccclass
export class StageGameBeginLayer extends cc.Component {
    @property(cc.Node)
    bg: cc.Node = null;

    @property(cc.Node)
    star1: cc.Node = null;

    @property(cc.Node)
    star2: cc.Node = null;

    @property(cc.Node)
    star3: cc.Node = null;

    @property(cc.Label)
    score: cc.Label = null;

    @property(cc.Label)
    stageTitle: cc.Label = null;

    @property(cc.Node)
    rewardBox: cc.Node = null;

    @property(cc.Animation)
    rewardBoxAni: cc.Animation = null;

    @property(cc.Node)
    starFrame: cc.Node = null;

    @property(cc.Node)
    nextBtnNode: cc.Node = null;

    @property(cc.Node)
    videoNextBtnNode: cc.Node = null;

    @property(cc.Node)
    unlockBtnNode: cc.Node = null;

    @property({
        type: cc.Node
    })
    mask: cc.Node = null;

    private eLevel: number = 0;
    private curStageLevel: number = -1;
    private doubleNode: cc.Node = null;
    private videoBtnClicked: boolean = false;

    setStage(t: number): void {
        this.eLevel = t;
    }

    start(): void {
        Platform.instance.createBannerAd();
        this.curStageLevel = -1;
        
        let t = StageConfigManager.instance.getLevel();
        if (this.eLevel) {
            t = this.eLevel;
        }
        
        const e = StageConfigManager.instance.getStageInfo(t);
        this.score.string = "" + e.score;
        this.stageTitle.string = "第 " + t + " 关";
        
        this.showStar(e.star, 1);
        console.log("this.showStar ============== ", e.star);
        
        if (e.star === 3) {
            if (StageConfigManager.instance.isCanGet3StarReward(t)) {
                this.curStageLevel = t;
                this.rewardBox.active = true;
                this.starFrame.active = false;
            } else {
                this.rewardBox.active = false;
                this.starFrame.active = true;
            }
            console.log("reward box ===============");
        } else if (e.star === 0) {
            console.log("找之前的是否有3星的奖励");
            for (let i = 1; i < t; i++) {
                if (StageConfigManager.instance.isCanGet3StarReward(i)) {
                    this.curStageLevel = i;
                    break;
                }
            }
            this.rewardBox.active = this.curStageLevel > -1;
            this.starFrame.active = this.curStageLevel <= -1;
        } else {
            this.rewardBox.active = false;
            this.starFrame.active = true;
        }
        
        if (this.rewardBox.active) {
            this.rewardBoxAni.play("ksyxjiangli_ef");
        }
        
        this.rewardBox.active ? this.nextBtnNode.setPosition(0, -172) : this.nextBtnNode.setPosition(0, -250);
        this.rewardBox.active = false;
        
        if (e.status !== "newLock") {
            this.videoNextBtnNode.active = e.star < 3;
            this.nextBtnNode.active = e.star >= 3;
        } else {
            this.videoNextBtnNode.active = false;
        }
        
        this.unlockBtnNode.active = false;
        
        if (t % 11 === 1) {
            console.log("----------------------------新章节");
            this.unlockBtnNode.active = false;
            this.videoNextBtnNode.active = false;
            this.nextBtnNode.active = true;
        }
    }

    onDestroy(): void {
        Platform.instance.closeBannerAd();
        PrefabMgr.instance.unloadPrefab(this.node.name);
        PaoPaoUtil.instance.hideBannerAdd();
    }

    showStar(t: number, e: number): void {
        if (e > t) return;
        
        const starNode = this[`star${e}` as keyof this] as cc.Node;
        if (starNode) {
            const effect = starNode.getChildByName("effect");
            if (effect) {
                effect.active = true;
            }
        }
        
        e++;
        this.showStar(t, e);
    }

    onBeginBtnCallfunc(): void {
        const event = new cc.Event.EventCustom(Events.EXIT_STAGE_MAP, true);
        event.setUserData("stageGameLayer");
        cc.director.dispatchEvent(event);
        
        const level = StageConfigManager.instance.getLevel();
        //window.firebaseSdkManager.event("level", level);
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "玩关卡几关", "" + level);
        AudioMgr.instance.playEffect("btn.mp3");
    }

    videoBtnClick(): void {
        const t = this;
        Platform.instance.createRewardedVideoAd("", function(e: boolean) {
            e && t.onBeginBtnCallfunc();
        });
    }

    onCloseBtnCallfunc(): void {
        const t = this;
        const animation = this.bg.getComponent(cc.Animation);
        
        if (animation) {
            this.mask.runAction(cc.fadeOut(0.2));
            animation.play("bgClose");
            animation.on("finished", function() {
                animation.targetOff(t);
                t.node.destroy();
            }, this);
        }
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    getRewardCb(): void {
        if (this.curStageLevel <= 0) return;
        
        const t = this;
        const reward = StageConfigManager.instance.get3StarReward(this.curStageLevel);
        
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "宝箱点击", "");
        Platform.instance.createRewardedVideoAd("", function(i: boolean) {
            if (t.node.isValid) {
                t.videoBtnClicked = false;
                if (i) {
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "宝箱点击");
                    t.openReward(PaoPaoManager.instance.propId.Gold, reward);
                    StageConfigManager.instance.setStageInfo(t.curStageLevel, {
                        reward: 1
                    });
                    t.rewardBox.active = false;
                    t.starFrame.active = true;
                }
            }
        }, function() {
            t.videoBtnClicked = false;
            Platform.instance.showToast("You have to finish watching video!");
        });
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    openReward(t: number, e: number, o?: any): void {
        const n = this;
        const a = !o;
        const r = "doubleToolNode";
        
        PrefabMgr.instance.loadPrefab("prefab/" + r, function(i: any) {
            if (i) {
                const prefab = cc.instantiate(i);
                prefab.name = r;
                prefab.setPosition(cc.Vec2.ZERO);
                prefab.parent = n.node;
                prefab.getComponent("DoubleGetManager").initDoubleNode(t, e, null, a);
                n.doubleNode = prefab;
            }
        });
    }
}