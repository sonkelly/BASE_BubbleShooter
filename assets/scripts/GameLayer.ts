const { ccclass, property } = cc._decorator;

import { PrefabMgr } from "./PrefabMgr";
import { AudioMgr } from "./AudioMgr";
import { PaoPaoUtil } from "./PaoPaoUtil";
import { GameCfg } from "./GameCfg";
import { Platform } from "./Platform";
import { PaoPaoManager } from "./PaoPaoManager";
import { Events } from "./Events";

@ccclass
export default class GameLayer extends cc.Component {
    @property({ type: cc.SpriteAtlas })
    public uiAltas: cc.SpriteAtlas | null = null;

    @property({ type: cc.SpriteAtlas })
    public stageAltas: cc.SpriteAtlas | null = null;

    @property({ type: cc.SpriteAtlas })
    public paopaoAltas: cc.SpriteAtlas | null = null;

    @property({ type: cc.Layout })
    public paopaoLayer: cc.Layout | null = null;

    @property({ type: cc.Node })
    public uiNode: cc.Node | null = null;

    @property({ type: cc.Label })
    public curScore: cc.Label | null = null;

    @property({ type: cc.Label })
    public bestScore: cc.Label | null = null;

    @property({ type: cc.Label })
    public stepLabel: cc.Label | null = null;

    @property({ type: cc.Sprite })
    public titleBg: cc.Sprite | null = null;

    @property({ type: cc.Sprite })
    public uiRewardTip: cc.Sprite | null = null;

    @property({ type: cc.Node })
    public comboTips: cc.Node | null = null;

    @property({ type: cc.Node })
    public energyNode: cc.Node | null = null;

    @property({ type: cc.Animation })
    public PopyAni: cc.Animation | null = null;

    @property({ type: cc.Animation })
    public jimiAni: cc.Animation | null = null;

    @property({ type: cc.Node })
    public guide2000: cc.Node | null = null;

    @property({ type: cc.Node })
    public nodeBoxReward: cc.Node | null = null;

    @property({ type: cc.Node })
    public nodeYcxProp: cc.Node | null = null;

    @property({ type: cc.Node })
    public tempBox: cc.Node | null = null;

    @property({ type: cc.Node })
    public tempYcxNode: cc.Node | null = null;

    // runtime fields
    public likeNode: any = null;
    private beginPos: cc.Vec2 | null = null;
    private _touchID: number | null = null;
    private _lastUpdatePos: any = null;
    private _moveTouch: any = null;
    private _schedule: boolean = false;
    private boxRewardPauseFlag: boolean = false;
    private boxRewardLeftTime: number = 0;
    private ycxPropPauseFlag: boolean = false;
    private ycxRewardLeftTime: number = 0;
    private doubleNode: cc.Node | null = null;

    onLoad () {
        // compatibility from original: cc.p = cc.v2
        // init
        PaoPaoManager.instance.clearPaoPaoPoolInterval();
        this.addTouchListener();
        this.addEvents();
        this.freshStepNum();
        this.freshBanner();
    }

    start () {
        if (this.paopaoLayer) this.paopaoLayer.getComponent && this.paopaoLayer.getComponent("PaoPaoLayer") && this.paopaoLayer.getComponent("PaoPaoLayer").setPaoPaoAltas(this.paopaoAltas);
        if (this.uiNode) this.uiNode.getComponent && this.uiNode.getComponent("Ui") && this.uiNode.getComponent("Ui").setPaoPaoAltas(this.paopaoAltas);

        this.freshScore();
        this.freshEnergyNode();
        this.fitScreen();

        this.boxRewardPauseFlag = false;
        this.boxRewardLeftTime = 0;
        this.updateBoxRewardUI();

        this.ycxPropPauseFlag = false;
        this.ycxRewardLeftTime = 0;

        if (PaoPaoManager.instance.isGuide(1)) {
            if (!PaoPaoManager.instance.isGuide(2000)) {
                if (this.guide2000) {
                    this.guide2000.active = true;
                    // using legacy actions; keep original style
                    this.guide2000.runAction && this.guide2000.runAction(cc.repeatForever(cc.sequence(cc.delayTime(2), cc.fadeOut(1), cc.delayTime(15), cc.fadeIn(0.6))));
                }
            }
        } else {
            this.showGuide(1);
            if (!PaoPaoManager.instance.isGuide(2000)) {
                if (this.guide2000) {
                    this.guide2000.active = true;
                    this.guide2000.runAction && this.guide2000.runAction(cc.repeatForever(cc.sequence(cc.delayTime(1), cc.fadeOut(1), cc.delayTime(15), cc.fadeIn(1))));
                }
            }
        }

        if (!PaoPaoManager.instance.isShowMiniNode()) {
            this.scheduleOnce(function() {}, 10);
        }

        this.schedule(this.culGameTime, 60);

        if (GameCfg.isFirstInStar) {
            GameCfg.isFirstInStar = false;
        }

        this.PopyAni && this.PopyAni.play && this.PopyAni.play("popy_sybs_loop");
        this.jimiAni && this.jimiAni.play && this.jimiAni.play("jimy_wjms_jiazaitiao_loop");
        AudioMgr.instance.playMusic("bj_yxjm.mp3", true);
    }

    updateBoxRewardUI () {
        if (this.boxRewardLeftTime > 0 && this.nodeBoxReward) {
            const tLabel = this.nodeBoxReward.getChildByName("labelBoxRewardTime")?.getComponent(cc.Label);
            this.nodeBoxReward.active = true;
            this.nodeBoxReward.getChildByName("bxjl_ef")?.getComponent(cc.Animation)?.play("dh_bxjl_ef");
            if (tLabel) tLabel.string = "00:30";
            // stop any previous actions then run repeatForever
            this.nodeBoxReward.stopAllActions && this.nodeBoxReward.stopAllActions();
            this.nodeBoxReward.runAction && this.nodeBoxReward.runAction(cc.repeatForever(cc.sequence(cc.delayTime(1), cc.callFunc(function() {
                if (!this.boxRewardPauseFlag) {
                    this.boxRewardLeftTime--;
                    if (this.boxRewardLeftTime < 0) {
                        this.nodeBoxReward.stopAllActions && this.nodeBoxReward.stopAllActions();
                        this.boxRewardLeftTime = 0;
                        this.nodeBoxReward.active = false;
                    } else {
                        let e: any = this.boxRewardLeftTime;
                        if (e < 10) e = "0" + e;
                        tLabel.string = "00:" + e;
                    }
                }
            }.bind(this)))));
        }
    }

    updateYCXRewardUI (isFree?: boolean) {
        if (this.ycxRewardLeftTime > 0 && this.nodeYcxProp) {
            const tLabel = this.nodeYcxProp.getChildByName("labelYcxTime")?.getComponent(cc.Label);
            const freeNode = this.nodeYcxProp.getChildByName("free");
            this.nodeYcxProp.active = true;
            const anim = this.nodeYcxProp.getChildByName("ycx_ef")?.getComponent(cc.Animation);
            if (isFree) {
                if (freeNode) freeNode.active = true;
                anim && anim.play("dh_ycx_02_ef");
            } else {
                if (freeNode) freeNode.active = false;
                anim && anim.play("dh_ycx_01_ef");
            }
            if (tLabel) tLabel.string = "00:30";
            this.nodeYcxProp.stopAllActions && this.nodeYcxProp.stopAllActions();
            this.nodeYcxProp.runAction && this.nodeYcxProp.runAction(cc.repeatForever(cc.sequence(cc.delayTime(1), cc.callFunc(function() {
                if (!this.ycxPropPauseFlag) {
                    this.ycxRewardLeftTime--;
                    if (this.ycxRewardLeftTime < 0) {
                        this.nodeYcxProp.stopAllActions && this.nodeYcxProp.stopAllActions();
                        this.ycxRewardLeftTime = 0;
                        this.nodeYcxProp.active = false;
                        this.ycxPropPauseFlag = false;
                    } else {
                        let tt: any = this.ycxRewardLeftTime;
                        if (tt < 10) tt = "0" + tt;
                        tLabel && (tLabel.string = "00:" + tt);
                    }
                }
            }.bind(this)))));
        }
    }

    culGameTime () {
        if (PaoPaoManager.instance.taskHasFinished(3)) {
            this.unschedule(this.culGameTime);
        } else {
            PaoPaoManager.instance.changeTaskProgress(3, 1);
        }
    }

    addEvents () {
        const self = this;
        cc.director.on(Events.FRESH_SCORE, function() { self.freshScore(); }, this);
        cc.director.on(Events.FRESH_BESTSCORE, function() { self.freshBestScore(); }, this);
        cc.director.on(Events.FRESH_STEP, function() { self.freshStepNum(); }, this);
        cc.director.on(Events.OPEN_FUHUO_LAYER, function() { self.openFuHuoLayer(); }, this);
        cc.director.on(Events.OPEN_RESULT_LAYER, function() { self.openResultLayer(); }, this);
        cc.director.on(Events.OPEN_PAUSE_LAYER, function() { self.openPauseLayer(); }, this);
        cc.director.on(Events.SHOW_REWARD_TIPS, function(e: any) { self.showRewardTips(e.getUserData()); }, this);
        cc.director.on(Events.OPEN_GIFT_LAYER, function(e: any) { self.rewardBoxLogic(e.getUserData()); }, this);
        cc.director.on(Events.OPEN_DANGEROUS_LAYER, function() { self.openDangerousLayer(); }, this);
        cc.director.on(Events.REWARD_PROP, function(e: any) { self.getProp(e.getUserData()); }, this);
        cc.director.on(Events.REWARD_PROP_BY_ID, function(e: any) { self.getPorpById(e.__custom_Prop_Id__, e.__custom_Prop_count__, e.getUserData()); }, this);
        cc.director.on(Events.OPEN_GET_LONG_LINE_TIPS, function() { self.showComboTips(); }, this);
        cc.director.on(Events.OPEN_GET_LONG_LINE_LAYER, function() { self.ycxPropLogic(); }, this);
        cc.director.on(Events.OPEN_FU_BAG_LAYER, function() { self.openFuBagLayer(); }, this);
        cc.director.on(Events.OPEN_FU_CARD_SHOP, function() { self.openCardShop(); }, this);
        cc.director.on(Events.OPEN_RECORD_LAYER, function(e: any) { self.openRecordLayer(e.getUserData()); }, this);
        cc.director.on(Events.OPEN_GUIDE_LAYER, function(e: any) { self.showGuide(e.getUserData()); }, this);
        cc.director.on(Events.CLOSE_GUIDE_LAYER, function() { self.closeGuide(); }, this);
        cc.director.on(Events.HIDE_ADD_MININODE, function() { self.removeMiniNode(); self.removeMiniLayer && self.removeMiniLayer(); }, this);
        cc.director.on(Events.OPEN_TURN_TABLE, function() {}, this);
        cc.director.on("RestMainNodePos", function() { self.fitUi(); }, this);
    }

    onDestroy () {
        PaoPaoUtil.instance.hideBannerAdd();
        cc.director.targetOff(this);
        const evt = new cc.Event.EventCustom(Events.UNLOAD_ENDLESSGAMELAYER);
        cc.director.dispatchEvent(evt);
    }

    addTouchListener () {
        this.node.on(cc.Node.EventType.TOUCH_START, this.onTouchBegin, this);
        this.node.on(cc.Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.node.on(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.on(cc.Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    onTouchBegin (event: cc.Event.EventTouch) {
        if (PaoPaoManager.instance.getEliMutex()) return;
        this.beginPos = event.getLocation();
        this._touchID = event.getID();
        this._lastUpdatePos = event.getLocation();
        this.uiNode && this.uiNode.getComponent && this.uiNode.getComponent("Ui") && this.uiNode.getComponent("Ui").touchBegin(event.getLocation());
    }

    onTouchMove (event: cc.Event.EventTouch) {
        if (PaoPaoManager.instance.getEliMutex()) return;
        if (this.beginPos && this._lastUpdatePos && this._touchID === event.getID()) {
            const diff = event.getLocation().sub(this._lastUpdatePos);
            if (diff.mag() < 1) return;
            this._moveTouch = event;
            this.moveSelector();
        }
    }

    moveSelector () {
        this._schedule = false;
        if (this._moveTouch) {
            this._lastUpdatePos = this._moveTouch;
            this.uiNode && this.uiNode.getComponent && this.uiNode.getComponent("Ui") && this.uiNode.getComponent("Ui").touchMove(this._moveTouch.getLocation());
        }
    }

    onTouchEnd (event: EventTouch) {
        if (PaoPaoManager.instance.getEliMutex()) return;
        if (this._touchID === event.getID()) {
            this._touchID = null;
            this.uiNode && this.uiNode.getComponent && this.uiNode.getComponent("Ui") && this.uiNode.getComponent("Ui").touchEnd(event.getLocation());
            this.beginPos = null;
        }
    }

    onTouchCancel (event: EventTouch) {
        if (PaoPaoManager.instance.getEliMutex()) return;
        if (this._touchID === event.getID()) {
            this._touchID = null;
            this.uiNode && this.uiNode.getComponent && this.uiNode.getComponent("Ui") && this.uiNode.getComponent("Ui").touchCancel(event.getLocation());
            this.beginPos = null;
        }
    }

    freshScore () {
        const s = PaoPaoManager.instance.getScore();
        if (this.curScore) this.curScore.string = "" + s;
        console.log("PaoPaoManager.instance.getScore()  === ", s);
        if (!PaoPaoManager.instance.isGuide(2000) && s >= 2000) {
            if (this.guide2000) {
                this.guide2000.stopAllActions && this.guide2000.stopAllActions();
                this.guide2000.active = false;
            }
            PaoPaoManager.instance.finishGuide(2000);
        }
        this.freshBestScore();
    }

    freshBestScore () {
        if (this.bestScore) this.bestScore.string = "" + PaoPaoManager.instance.getHeighestScore();
    }

    freshStepNum () {
        if (this.stepLabel) this.stepLabel.string = "" + PaoPaoManager.instance.getStep();
    }

    fitScreen () {
        //@todo fitScreen
        /*const win = cc.winSize;
        const design = cc.view.getDesignResolutionSize();
        if (win.height / 2 - design.height / 2 >= 100) return;
        if (this.paopaoLayer && this.titleBg) {
            this.paopaoLayer.node.y = win.height / 2 - this.titleBg.node.height;
        }*/

        const windowSize = cc.winSize;
        const designSize = cc.view.getDesignResolutionSize();

        const offset = windowSize.height / 2 - designSize.height / 2;
        const threshold = 100;

        if (offset >= threshold) {
            this.paopaoLayer.node.y = windowSize.height / 2 - this.titleBg.node.height;
        }
    }

    openFuHuoLayer () {
        const name = "recoverLifeLayer";
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + name, (prefab: any) => {
            if (prefab) {
                if (this.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.name = name;
                inst.zIndex = 1;
                inst.parent = this.node;
            }
        });
    }

    openResultLayer () {
        const self = this;
        const loadResult = function() {
            const tname = "resultLayer";
            PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + tname, (prefab: any) => {
                if (prefab) {
                    if (self.node.getChildByName(tname)) return;
                    const inst = cc.instantiate(prefab);
                    inst.name = tname;
                    inst.zIndex = 1;
                    inst.parent = self.node;
                }
            });
        };

        const score = PaoPaoManager.instance.getScore();
        let a = 0;
        if (score === 2000) a = 5;
        else if (score > 2000) a = 5 * Math.ceil((score - 2000) / 500);

        if (a > 0) {
            const doubleNodeName = "doubleToolNode";
            PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + doubleNodeName, (prefab: any) => {
                if (prefab) {
                    const inst = cc.instantiate(prefab);
                    inst.name = doubleNodeName;
                    inst.position = cc.v2(0, 0);
                    inst.parent = this.node;
                    inst.getComponent("DoubleGetManager") && inst.getComponent("DoubleGetManager").initDoubleNode(PaoPaoManager.instance.propId.Gold, a, loadResult);
                    this.doubleNode = inst;
                }
            });
        } else {
            loadResult();
        }
    }

    openPauseLayer () {
        const name = "pauseLayer";
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + name, (prefab: any) => {
            if (prefab) {
                if (this.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.getComponent("PauseLayer") && inst.getComponent("PauseLayer").setSceneType(2);
                inst.name = name;
                inst.zIndex = 1;
                inst.parent = this.node;
            }
        });
    }

    rewardBoxLogic (pos?: cc.Vec2) {
        if (!pos) pos = cc.v2(375, 600);
        const local = this.node.convertToNodeSpaceAR(pos);
        const temp = this.tempBox ? cc.instantiate(this.tempBox) : null;
        if (!temp) return;
        temp.active = true;
        temp.position = local;
        temp.zIndex = 1;
        temp.parent = this.node;

        const worldTarget = this.nodeBoxReward ? this.nodeBoxReward.convertToWorldSpaceAR(cc.v2(0,0)) : cc.v2(0,0);
        const targetLocal = this.node.convertToNodeSpaceAR(worldTarget);
        console.log("worldPoint =========== ", pos);
        console.log("targetOffsetGameLayerPos =========== ", targetLocal);

        let r: number;
        r = local.x <= 0 ? 150 : -150;
        const s = [cc.v2(r - 50, local.y + 300), cc.v2(r, local.y + 100), targetLocal];
        temp.runAction && temp.runAction(cc.sequence(cc.spawn(cc.bezierTo(1, s).easing(cc.easeOut(1)), cc.sequence(cc.scaleTo(0.3, 1.3), cc.scaleTo(0.7, 0.8))), cc.callFunc(() => {
            temp.destroy();
            this.boxRewardPauseFlag = false;
            if (this.boxRewardLeftTime <= 0) {
                this.boxRewardLeftTime = 30;
                this.updateBoxRewardUI();
            } else {
                this.boxRewardLeftTime = 30;
            }
        })));
    }

    openGiftLayer () {
        this.boxRewardPauseFlag = true;
        const name = "giftLayer";
        const self = this;
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + name, (prefab: any) => {
            if (prefab) {
                if (self.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.getComponent("GiftLayer") && inst.getComponent("GiftLayer").setCloseCB(function(flag: boolean) {
                    if (flag) {
                        this.boxRewardPauseFlag = false;
                        this.boxRewardLeftTime = 0;
                        this.nodeBoxReward && this.nodeBoxReward.stopAllActions && this.nodeBoxReward.stopAllActions();
                        this.nodeBoxReward && (this.nodeBoxReward.active = false);
                    } else {
                        this.boxRewardPauseFlag = false;
                    }
                }.bind(self));
                inst.name = name;
                inst.zIndex = 1;
                inst.parent = self.node;
                Platform.instance.logEvent && Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开无尽宝箱界面", "");
            }
        });
        AudioMgr.instance.playEffect && AudioMgr.instance.playEffect("btn.mp3");
    }

    openDangerousLayer () {
        const name = "dangerousLayer";
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + name, (prefab: any) => {
            if (prefab) {
                if (this.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.name = name;
                inst.zIndex = 1;
                inst.parent = this.node;
                Platform.instance.logEvent && Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开无尽危险界面", "");
            }
        });
    }

    ycxPropLogic () {
        if (PaoPaoManager.instance.isGuide(21)) {
            const e = this.tempYcxNode ? cc.instantiate(this.tempYcxNode) : null;
            if (!e) return;
            e.active = true;
            e.x = this.tempYcxNode!.x;
            e.y = this.tempYcxNode!.y;
            e.zIndex = 1;
            e.parent = this.node;
            e.scale = 0.4;
            const bez = [cc.v2(e.x - 15, e.x + 75), cc.v2(e.x - 30, e.x + 150), cc.v2(this.nodeYcxProp ? this.nodeYcxProp.x : 0, this.nodeYcxProp ? this.nodeYcxProp.y : 0)];
            e.runAction && e.runAction(cc.sequence(cc.spawn(cc.bezierTo(0.6, bez).easing(cc.easeOut(1)), cc.scaleTo(0.6, 1.1)), cc.callFunc(() => {
                e.destroy();
                if (1 === GameCfg.YCXPropFreeNum) {
                    this.ycxRewardLeftTime = 30;
                    this.updateYCXRewardUI(true);
                } else {
                    this.ycxRewardLeftTime = 30;
                    this.updateYCXRewardUI(false);
                }
                this.ycxPropPauseFlag = false;
            })));
        } else {
            this.openComboRewardLayer(function() {
                this.ycxPropLogic();
            }.bind(this));
            PaoPaoManager.instance.finishGuide(21);
        }
        PaoPaoManager.instance.resetComboCount();
    }

    clickYcxCB () {
        Platform.instance.logEvent && Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽Combo奖励点击按钮", "");
        if (1 === GameCfg.YCXPropFreeNum) {
            GameCfg.YCXPropFreeNum = 0;
            PaoPaoUtil.instance.setLocalData && PaoPaoUtil.instance.setLocalData(GameCfg.YCXPropRecord, GameCfg.YCXPropFreeNum);
            this.useYcxProp();
        } else {
            this.ycxPropPauseFlag = true;
            const self = this;
            Platform.instance.createRewardedVideoAd && Platform.instance.createRewardedVideoAd("", function(success: boolean) {
                if (success) {
                    Platform.instance.logEvent && Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "无尽Combo按钮");
                    self.useYcxProp();
                    self.ycxPropPauseFlag = false;
                }
            }, function() {
                self.ycxPropPauseFlag = false;
                Platform.instance.showToast && Platform.instance.showToast("after watching the video, you can get mysterious props!");
            });
        }
        AudioMgr.instance.playEffect && AudioMgr.instance.playEffect("btn.mp3");
    }

    useYcxProp () {
        PaoPaoManager.instance.getLongLineUseRight();
        PaoPaoManager.instance.addLongLineGetNum();
        PaoPaoManager.instance.resetComboCount();
        this.nodeYcxProp && this.nodeYcxProp.stopAllActions && this.nodeYcxProp.stopAllActions();
        this.ycxRewardLeftTime = 0;
        this.nodeYcxProp && (this.nodeYcxProp.active = false);
        this.ycxPropPauseFlag = false;
    }

    openComboRewardLayer (closeCB?: Function) {
        const name = "comboRewardLayer";
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + name, (prefab: any) => {
            if (prefab) {
                if (this.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.getComponent("ComboRewardLayer") && inst.getComponent("ComboRewardLayer").setCloseCB(closeCB);
                inst.name = name;
                inst.zIndex = 1;
                inst.parent = this.node;
            }
        });
    }

    getProp (pos?: cc.Vec2) {
        const self = this;
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/prop", (prefab: any) => {
            if (prefab && !self.node.getChildByName("getProp")) {
                pos = pos || cc.v2(cc.winSize.width / 2, cc.winSize.height / 2);
                const local = self.node.convertToNodeSpaceAR(pos);
                const inst = cc.instantiate(prefab);
                inst.name = "getProp";
                inst.zIndex = 1;
                inst.position = local;
                inst.opacity = 0;
                inst.parent = self.node;
                const a = PaoPaoManager.instance.randomOneProp();
                inst.getComponent("Prop") && inst.getComponent("Prop").setTex(self.paopaoAltas!.getSpriteFrame("paopao_" + a));
                const targetMap: any = {};
                const ui = self.uiNode && self.uiNode.getComponent && self.uiNode.getComponent("Ui");
                ui && ui.propBtns && ui.propBtns.forEach(function(btn: any, idx: number) {
                    const pid = PaoPaoManager.instance.propId.BOMB + idx;
                    targetMap["" + pid] = self.node.convertToNodeSpaceAR(self.uiNode!.convertToWorldSpaceAR(btn.position));
                });
                inst.runAction && inst.runAction(cc.sequence(cc.spawn(cc.fadeIn(0.3), cc.moveBy(0.3, cc.v2(0, 250))), cc.delayTime(1), cc.moveTo(0.3, targetMap[a]), cc.callFunc(() => {
                    inst.destroy();
                    const tbtn = ui && ui.propBtns && ui.propBtns[a - PaoPaoManager.instance.propId.BOMB];
                    tbtn && tbtn.runAction && tbtn.runAction(cc.sequence(cc.scaleTo(0.1, 1.1), cc.scaleTo(0.8, 1)));
                    PaoPaoManager.instance.addProp(a, 1);
                })));
            }
        });
    }

    getPorpById (id: number, count: number, pos?: cc.Vec2) {
        const self = this;
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/prop", (prefab: any) => {
            if (prefab && !self.node.getChildByName("getProp")) {
                pos = pos || cc.v2(cc.winSize.width / 2, cc.winSize.height / 2);
                const local = self.node.convertToNodeSpaceAR(pos);
                const inst = cc.instantiate(prefab);
                inst.name = "getProp";
                inst.zIndex = 1;
                inst.position = local;
                inst.opacity = 0;
                inst.parent = self.node;
                const s = id;
                inst.getComponent("Prop") && inst.getComponent("Prop").setTex(self.paopaoAltas!.getSpriteFrame("paopao_" + s));
                const targetMap: any = {};
                const ui = self.uiNode && self.uiNode.getComponent && self.uiNode.getComponent("Ui");
                ui && ui.propBtns && ui.propBtns.forEach(function(btn: any, idx: number) {
                    const pid = PaoPaoManager.instance.propId.BOMB + idx;
                    targetMap["" + pid] = self.node.convertToNodeSpaceAR(self.uiNode!.convertToWorldSpaceAR(btn.position));
                });
                inst.runAction && inst.runAction(cc.sequence(cc.spawn(cc.fadeIn(0.3), cc.moveBy(0.3, cc.v2(0, 250))), cc.delayTime(1), cc.moveTo(0.3, targetMap[s]), cc.callFunc(() => {
                    inst.destroy();
                    const tbtn = ui && ui.propBtns && ui.propBtns[s - PaoPaoManager.instance.propId.BOMB];
                    tbtn && tbtn.runAction && tbtn.runAction(cc.sequence(cc.scaleTo(0.1, 1.1), cc.scaleTo(0.8, 1)));
                    PaoPaoManager.instance.addProp(s, count);
                })));
            }
        });
    }

    onPauseBtnCallfunc () {
        this.openPauseLayer();
        AudioMgr.instance.playEffect && AudioMgr.instance.playEffect("btn.mp3");
    }

    showRewardTips (score: number) {
        console.log("showRewardTips sc :" + score);
        let spFrame: any = null;
        let audioFile: string | null = null;
        const self = this;
        if (score >= PaoPaoManager.instance.rewardScDis.EXCELLENT) {
            spFrame = this.stageAltas && this.stageAltas.getSpriteFrame("tsy_unbelievable");
            audioFile = "tsy_unbelievable.mp3";
            this.PopyAni && this.PopyAni.play && this.PopyAni.play("popy_sybs_funny");
            this.PopyAni && this.PopyAni.on && this.PopyAni.on("finished", this.onPopyFunEnd, this);
        } else if (score >= PaoPaoManager.instance.rewardScDis.GREAT) {
            spFrame = this.stageAltas && this.stageAltas.getSpriteFrame("tsy_amazing");
            audioFile = "tsy_amazing.mp3";
            this.PopyAni && this.PopyAni.play && this.PopyAni.play("popy_sybs_funny");
            this.PopyAni && this.PopyAni.on && this.PopyAni.on("finished", this.onPopyFunEnd, this);
        } else {
            if (!(score >= PaoPaoManager.instance.rewardScDis.GOOD)) return;
            spFrame = this.stageAltas && this.stageAltas.getSpriteFrame("tsy_excellent");
            audioFile = "tsy_excellent.mp3";
            this.PopyAni && this.PopyAni.play && this.PopyAni.play("popy_sybs_funny");
            this.PopyAni && this.PopyAni.on && this.PopyAni.on("finished", this.onPopyFunEnd, this);
        }

        console.log("audioFile : " + audioFile);
        if (spFrame && this.uiRewardTip) {
            this.uiRewardTip.spriteFrame = spFrame;
            this.uiRewardTip.node.scale = 5;
            this.uiRewardTip.node.active = true;
            this.uiRewardTip.node.opacity = 0;
            this.uiRewardTip.node.stopAllActions && this.uiRewardTip.node.stopAllActions();
            this.uiRewardTip.node.runAction && this.uiRewardTip.node.runAction(cc.sequence(cc.spawn(cc.scaleTo(0.2, 1), cc.fadeIn(0.2)), cc.blink(1, 2), cc.callFunc(function() {
                self.uiRewardTip && (self.uiRewardTip.node.active = false);
            })));
            audioFile && AudioMgr.instance.playEffect && AudioMgr.instance.playEffect(audioFile);
        }
    }

    onPopyFunEnd () {
        this.PopyAni && this.PopyAni.off && this.PopyAni.off("finished", this.onPopyFunEnd, this);
        this.PopyAni && this.PopyAni.play && this.PopyAni.play("popy_sybs_loop");
    }

    freshBanner () {
        PaoPaoUtil.instance.showBannerAdd();
    }

    fitUi () {
        const win = cc.director.getWinSize();
        const e = GameCfg.adNormalHeight > GameCfg.defaultHeight ? GameCfg.adNormalHeight : GameCfg.defaultHeight;
        const bottomWidget = this.uiNode && this.uiNode.getComponent && this.uiNode.getComponent(cc.Widget) ? this.uiNode.getComponent(cc.Widget).bottom : 0;
        const o = e > bottomWidget ? e : bottomWidget;
        // GameCfg.shareState; // original had this unused
        if (this.uiNode) this.uiNode.y = o - win.height / 2;
    }

    showComboTips () {
        if (PaoPaoManager.instance.getComboCount() > 1) {
            this.comboTips && this.comboTips.getChildByName("CombNo") && this.comboTips.getChildByName("CombNo").getComponent(cc.Label).string = ":" + PaoPaoManager.instance.getComboCount();
            const anim = this.comboTips && this.comboTips.getComponent(cc.Animation);
            anim && anim.play();
        }
        this.freshEnergyNode();
    }

    freshEnergyNode () {
        const t = PaoPaoManager.instance.getComboCount();
        const e = PaoPaoManager.instance.getMaxComboCount();
        console.log("freshEnergyNode  comboCount =   ", t);
        console.log("freshEnergyNode  maxCombo =   ", e);
        const pro = this.energyNode && this.energyNode.getChildByName("pro");
        if (pro) {
            const pb = pro.getComponent(cc.ProgressBar);
            pb && (pb.progress = t / e);
            this.jimiAni && this.jimiAni.play && this.jimiAni.play("jimy_wjms_jiazaitiao_funny");
            this.jimiAni && this.jimiAni.on && this.jimiAni.on("finished", this.onJimyFunEnd, this);
        }
        if (t >= e) {
            AudioMgr.instance.playEffect && AudioMgr.instance.playEffect("yx_jimy.mp3");
            console.log("送一个道具");
        }
    }

    onJimyFunEnd () {
        this.jimiAni && this.jimiAni.play && this.jimiAni.play("jimy_wjms_jiazaitiao_loop");
        this.jimiAni && this.jimiAni.off && this.jimiAni.off("finished", this.onJimyFunEnd, this);
    }

    openFuBagLayer () {
        const name = "cardShopTip";
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + name, (prefab: any) => {
            if (prefab) {
                if (this.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.name = name;
                inst.zIndex = 1;
                inst.parent = this.node;
            }
        });
    }

    openCardShop () {
        const name = "cardShop";
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + name, (prefab: any) => {
            if (prefab) {
                if (this.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.name = name;
                inst.zIndex = 1;
                inst.parent = this.node;
            }
        });
    }

    openRecordLayer (data: any) {
        const name = "recordLayer";
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + name, (prefab: any) => {
            if (prefab) {
                if (this.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.name = name;
                inst.zIndex = 1;
                inst.parent = this.node;
                inst.getComponent("RecordLayer") && inst.getComponent("RecordLayer").setData(data);
            }
        });
    }

    showGuide (id?: any) {
        // intentionally empty as original
    }

    closeGuide () {
        const t = this.node.getChildByName("guideLayer");
        if (t) {
            const comp = t.getComponent("GuideLayer");
            if (comp) {
                const gid = comp.getGuideID();
                if (1 == gid) {
                    const evt = new cc.Event.EventCustom(Events.OPEN_CHANGE_GUIDE);
                    cc.director.dispatchEvent(evt);
                }
                PaoPaoManager.instance.finishGuide(gid);
                t.destroy();
            }
        }
    }

    addMiniNode () {
        const name = "addMiniNode";
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/addMiniProgram/" + name, (prefab: any) => {
            if (prefab) {
                if (this.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.name = name;
                inst.zIndex = 1;
                inst.parent = this.node;
                const sysInfo = PaoPaoUtil.instance.getSystemInfo();
                if (sysInfo) {
                    const r = cc.winSize;
                    const menuInfo = PaoPaoUtil.instance.getMenuButtonInfo();
                    const c = r.height / sysInfo.windowHeight;
                    const l = c * menuInfo.top;
                    const u = c * menuInfo.right;
                    const h = c * menuInfo.width;
                    const p = c * menuInfo.height;
                    const d = cc.v2(u - r.width / 2 - h / 2, r.height / 2 - l - p / 2);
                    inst.position = d;
                }
            }
        });
    }

    removeMiniNode () {
        const t = this.node.getChildByName("addMiniNode");
        cc.isValid(t) && t.destroy();
    }

    openTurnTable () {
        Platform.instance.logEvent && Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开转盘界面", "");
        const name = "circleNode";
        PrefabMgr.instance.loadPrefab && PrefabMgr.instance.loadPrefab("prefab/" + name, (prefab: any) => {
            if (prefab) {
                if (this.node.getChildByName(name)) return;
                const inst = cc.instantiate(prefab);
                inst.zIndex = 10000;
                inst.name = name;
                inst.parent = this.node;
                inst.getComponent("TurnPlateManager") && inst.getComponent("TurnPlateManager").initTurnPlateManager();
            }
        });
    }
}