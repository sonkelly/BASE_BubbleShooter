import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { SignDayManager } from './SignDayManager';
import { Platform } from './Platform';
import { Events } from './Events';
import { PaoPaoManager } from './PaoPaoManager';

const { ccclass, property } = cc._decorator;

@ccclass
export class SignManager extends cc.Component {
    @property([cc.Node])
    dayNodeArr: cc.Node[] = [];

    @property(cc.Node)
    doubleGetBtn: cc.Node = null;

    @property(cc.Node)
    unDouble: cc.Node = null;

    @property(cc.Node)
    starGameScene: cc.Node = null;

    @property(cc.Vec2)
    firstPos: cc.Vec2 = new cc.Vec2(-166, 173);

    @property(cc.Vec2)
    secondPos: cc.Vec2 = new cc.Vec2(-233, -10);

    @property
    signDays: number = -1;

    @property(cc.Node)
    signDoubleNode: cc.Node = null;

    private doubleNode: cc.Node = null;
    private formMain: boolean = false;

    initSingNode(): void {
        PaoPaoUtil.instance.judgeSignDay();
        this.createItem();
    }

    initDasState(): void {
        this.signDays = -1;
        let t: boolean = false;
        let e: number = 0;
        
        console.log("initDasState gameConfig.signDay = ", GameCfg.signDay);
        
        for (let o: number = this.dayNodeArr.length - 1; o > -1; o--) {
            if (GameCfg.signDay[o]) {
                if (GameCfg.signDay[o] === 1) {
                    if (t) {
                        e = GameCfg.signDayState.addSignState;
                    } else {
                        e = GameCfg.signDayState.todayState;
                        this.signDays = o;
                    }
                } else {
                    e = GameCfg.signDayState.signState;
                }
                t = true;
            } else {
                e = t ? GameCfg.signDayState.addSignState : GameCfg.signDayState.unSignState;
            }
            
            this.dayNodeArr[o].getComponent(SignDayManager)!.initSignDayNode(o, e);
        }

        if (this.signDays === -1) {
            this.doubleGetBtn.active = false;
            this.unDouble.active = true;
        } else {
            this.doubleGetBtn.active = true;
            this.unDouble.active = false;
        }

        const n: cc.Node = this.doubleGetBtn.getChildByName("sp")!;
        const a: cc.Node = this.doubleGetBtn.getChildByName("videoSp")!;
        const r: cc.Node = this.doubleGetBtn.getChildByName("imgSelect")!;
        
        n.active = false;
        a.active = false;
        r.active = true;
    }

    createItem(): void {
        for (let t: number = 0; t < 7; t++) {
            this.dayNodeArr[t].getComponent(SignDayManager)!.bindSingManager(this);
            this.dayNodeArr[t].active = false;
        }
        this.initDasState();
    }

    start(): void {
        Platform.instance.createBannerAd();
    }

    onDestroy(): void {
        Platform.instance.closeBannerAd();
        
        if (this.formMain) {
            this.formMain = false;
            const t = new cc.Event.EventCustom(Events.Event_OpenVideo);
            cc.director.dispatchEvent(t)
        }
        
        PaoPaoUtil.instance.hideBannerAdd();
        PrefabMgr.instance.unloadPrefab(this.node.name);
        cc.director.targetOff(this);
    }

    getBtnAsw(): void {
        if (this.signDays !== -1) {
            this.closeAsw();
            PaoPaoUtil.instance.changeSignDayState(this.signDays);
            const t = GameCfg.signRewardArr[this.signDays];
            this.initDasState();
            this.openSignDayNode(PaoPaoManager.instance.propId.Gold, t[0].num);
        }
        AudioMgr.instance.playEffect("btn.mp3");
    }

    closeAsw(): void {
        const t = new cc.Event.EventCustom(Events.Event_UpdateRedPoint);
        cc.director.dispatchEvent(t);
        GameCfg.isFirstSignOpen = false;
        this.node.destroy();
        AudioMgr.instance.playEffect("btn.mp3");
    }

    doubleGetBtnAsw(): void {
        this.doubleGetBtn.getComponent(cc.Button)!.enabled = false;
        this.getBtnAsw();
        AudioMgr.instance.playEffect("btn.mp3");
        
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "签到按钮点击", "");
        this.closeAsw();
    }

    share(t: boolean): void {
        const e = this;
        
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic(function(t: boolean) {
                if (t) {
                    const n = GameCfg.signRewardArr[e.signDays];
                    e.openSignDayNode(GameCfg.signDoubleNodeType.againState, n, 2);
                    e.initDasState();
                } else {
                    console.error("分享失败");
                    PaoPaoUtil.instance.showModal(function() {
                        e.share(true);
                    });
                }
            }, t);
        } else {
            console.error("目前状态不能share");
            Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    getRewardTool(t: any[]): void {
        for (let e: number = 0; e < t.length; e++) {
            if (t[e].type !== 1008) {
                StageConfigManager.instance.addDiamond(t[e].num);
            } else {
                GameCfg.totalPlateNum += t[e].num;
                PaoPaoUtil.instance.setLocalData(GameCfg.totalPlateNumRecord, GameCfg.totalPlateNum);
            }
        }
    }

    openSignDayNode(t: any, e: any, i?: number): void {
        const o = this;
        const a: boolean = !i;
        const r: string = "doubleToolNode";
        
        PrefabMgr.instance.loadPrefab("prefab/" + r, function(i: any) {
            if (i) {
                const n: cc.Node = cc.instantiate(i);
                n.name = r;
                n.position = new cc.Vec2(0, 0);
                n.parent = find("Canvas")!;
                n.zIndex = 99900;
                n.getComponent("DoubleGetManager")!.initDoubleNode(t, e, null, a);
                o.doubleNode = n;
            }
        });
    }

    bindStarGameScene(t: cc.Node): void {
        this.starGameScene = t;
    }
}