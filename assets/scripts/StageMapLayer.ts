import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { StageMapItem } from './StageMapItem';
import { StageConfigManager } from './StageConfigManager';
import { Events } from './Events';
import { Platform } from './Platform';

const { ccclass, property } = cc._decorator;

@ccclass
export class StageMapLayer extends cc.Component {
    @property(cc.ScrollView)
    scroll: cc.ScrollView = null;

    @property(cc.Node)
    content: cc.Node = null;

    @property(cc.Node)
    view: cc.Node = null;

    @property(cc.Node)
    exitBtn: cc.Node = null;

    @property(cc.Sprite)
    currStageMark: cc.Sprite = null;

    @property(cc.Label)
    starNum: cc.Label = null;

    @property(cc.Label)
    goldNum: cc.Label = null;

    @property(cc.Node)
    nodeTip: cc.Node = null;

    private stageMapItemList: StageMapItem[] = [];
    private _isAutoNext: boolean = false;
    private _stageCount: number = 0;
    private menuStatus: string = 'close';
    private stagesNodeArr: cc.Node[] = [];
    private stagesPathArr: cc.Node[] = [];
    private stageBeginFlagArr: { [key: number]: { nodeStart: cc.Node, nodeEnd: cc.Node } } = {};
    private _currStage: cc.Node = null;

    onLoad() {
        this.stageMapItemList = [];
        this.addEvts();
    }

    start() {
        this.freshStarCnt();
        this.freshGoldNum();
        AudioMgr.instance.playMusic("bj_ksjm.mp3", true);
    }

    isAutoNext(t: boolean) {
        this._isAutoNext = t;
        this._stageCount = StageConfigManager.instance.getStagesCount();
        console.log("this._stageCount ===== ", this._stageCount);
        this.content.width = 650 * Math.floor(this._stageCount / 11);
        this.menuStatus = "close";
        this.stagesNodeArr = new Array(this._stageCount);
        this.stagesPathArr = [];
        this.stageBeginFlagArr = {};
        this.addItem(1, Math.floor(this._stageCount / 11));
    }

    private addItem(t: number, e: number) {
        if (t > e) {
            this.initStages(e);
        } else {
            const a = "stageMapItem" + (t % 2 == 0 ? 2 : 1);
            PrefabMgr.instance.loadPrefab("prefab/Stage/" + a, (i: any) => {
                if (i) {
                    const r = cc.instantiate(i);
                    r.name = a;
                    r.position = new cc.Vec2(650 * (t - 1), -850);
                    r.parent = this.content;

                    const s = r.getChildByName("nodePath");
                    for (let c = 0; c < 11; c++) {
                        const l = c + 1;
                        const u = r.getChildByName("stageBtn" + l);
                        const h = s.getChildByName("nodePath" + l);
                        
                        if (u) {
                            this.stagesNodeArr[c + 11 * (t - 1)] = u;
                        }
                        if (h) {
                            this.stagesPathArr[c + 11 * (t - 1)] = h;
                        }
                    }

                    const p = s.getChildByName("nodeStart");
                    const d = s.getChildByName("nodeEnd");
                    this.stageBeginFlagArr[t] = {
                        nodeStart: p,
                        nodeEnd: d
                    };

                    let f = 0;
                    for (let g = 0; g < 11; g++) {
                        const m = g + 11 * (t - 1) + 1;
                        const _ = StageConfigManager.instance.getStageInfo(m);
                        console.log("index", m);
                        console.log("info", _);
                        f += _.star;
                    }

                    const v = r.getComponent(StageMapItem);
                    v.flushGift(f, t);
                    this.stageMapItemList.push(v);
                }
                t++;
                this.addItem(t, e);
            });
        }
    }

    private initStages() {
        let e = false;
        let i = -1;

        for (let n = 0; n < this.stagesNodeArr.length; n++) {
            const o = n;
            const nNode = this.stagesNodeArr[o];
            
            if (nNode) {
                const a = o + 1;
                const r = StageConfigManager.instance.getStageInfo(a);
                nNode.getComponent("StageBtn").setStatus(a, r.status, r.star);
                
                if ("newLock" === r.status) {
                    this.setCurrStage(nNode);
                    i = a;
                    e = true;
                    this.currStageMark.node.name = "" + a;
                    
                    if (this._isAutoNext) {
                        if (o > 0) {
                            let s = 0;
                            const c = Math.ceil(a / 11) - 1;
                            
                            if (0 == (a - 1) % 11) {
                                s = 1.5;
                                if (c > 0) {
                                    this.scroll.scrollToOffset(new cc.Vec2(650 * (c - 1), 0), 0);
                                }
                                
                                this.exitBtn.stopAllActions();
                                this.exitBtn.runAction(cc.sequence(cc.delayTime(0.3), cc.callFunc(() => {
                                    this.scroll.scrollToOffset(new cc.Vec2(650 * c, 0), 1.5);
                                })));
                            } else if (c > 0) {
                                this.scroll.scrollToOffset(new cc.Vec2(650 * c, 0), 0);
                            }
                            
                            this.scheduleOnce(() => {
                                const e = this.stagesNodeArr[o - 1];
                                const i = e.parent.convertToWorldSpaceAR(e.position);
                                const r = this.view.convertToNodeSpaceAR(i);
                                this.currStageMark.node.position = new cc.Vec2(r.x, r.y + 60);
                                console.log("initStages lastOffsetPoint : ", r);
                                
                                const s = nNode.parent.convertToWorldSpaceAR(nNode.position);
                                const c = this.view.convertToNodeSpaceAR(s);
                                const cPos = new cc.Vec2(c.x, c.y + 60);
                                console.log("initStages offsetPoint : ", cPos);
                                
                                this.currStageMark.node.runAction(cc.sequence(
                                    cc.moveTo(1, cPos),
                                    cc.callFunc(() => {
                                        this.currStageMark.node.stopAllActions();
                                        this.currStageMark.node.runAction(cc.repeatForever(
                                            cc.sequence(
                                                cc.moveBy(0.8, new cc.Vec2(0, 10)),
                                                cc.moveBy(0.7, new cc.Vec2(0, -10))
                                            )
                                        ));
                                    })
                                ));
                                
                                this.openRewardLayer(a, true);
                                const l = new cc.Event.EventCustom(Events.CLOSE_LOADING_LAYER);
                                cc.director.dispatchEvent(l);

                            }, 0.3 + s);
                        } else {
                            this.scheduleOnce(() => {
                                const e = StageConfigManager.instance.getMapLastPosition();
                                if (e && e.x <= -375 && e.x >= -this.scroll.getMaxScrollOffset().x - 375) {
                                    this.scroll.scrollToOffset(e);
                                }
                                console.log("stageBtn.parent: ", nNode.parent);
                                
                                const i = nNode.parent.convertToWorldSpaceAR(nNode.position);
                                console.log("initStagesL worldPoint : ", i);
                                
                                const o = this.view.convertToNodeSpaceAR(i);
                                this.currStageMark.node.position = new cc.Vec2(o.x, o.y + 60);
                                this.currStageMark.node.runAction(cc.repeatForever(
                                    cc.sequence(
                                        cc.moveBy(0.8, new cc.Vec2(0, 10)),
                                        cc.moveBy(0.7, new cc.Vec2(0, -10))
                                    )
                                ));
                                
                                const a = new cc.Event.EventCustom(Events.CLOSE_LOADING_LAYER);
                                cc.director.dispatchEvent(a)

                            }, 0.3);
                            this.openRewardLayer(a, false);
                        }
                    } else {
                        const l = Math.ceil(a / 11) - 1;
                        console.log("max offert ==== ", this.scroll.getMaxScrollOffset());
                        console.log("pageIndex=================== ", l);
                        this.scroll.scrollToOffset(new cc.Vec2(650 * l, 0), 1.5);
                        
                        this.scheduleOnce(() => {
                            const e = nNode.parent.convertToWorldSpaceAR(nNode.position);
                            console.log("initStagesL worldPoint : ", e);
                            
                            const i = this.view.convertToNodeSpaceAR(e);
                            this.currStageMark.node.position = new cc.Vec2(i.x, i.y + 60);
                            this.currStageMark.node.runAction(cc.repeatForever(
                                cc.sequence(
                                    cc.moveBy(0.8, new cc.Vec2(0, 10)),
                                    cc.moveBy(0.7, new cc.Vec2(0, -10))
                                )
                            ));
                            
                            const o = new cc.Event.EventCustom(Events.CLOSE_LOADING_LAYER);
                            cc.director.dispatchEvent(o);

                        }, 1.5);
                        
                        let u = a;
                        if (!StageConfigManager.instance.checkBeforeLevelThreeStar(a) || a % 11 != 1) {
                            u = StageConfigManager.instance.checkBeforeFirstNoThreeStar(a);
                        }
                        this.openRewardLayer(u, false);
                    }
                }
            }
        }

        if (!e) {
            const a = new cc.Event.EventCustom(Events.CLOSE_LOADING_LAYER);
            cc.director.dispatchEvent(a);
        }

        if (i > -1) {
            for (let r = 0; r < this.stagesPathArr.length; r++) {
                this.stagesPathArr[r].active = i - 1 > r;
            }

            const s = Math.ceil(i / 11);
            for (const c in this.stageBeginFlagArr) {
                const l = this.stageBeginFlagArr[c].nodeStart;
                const u = this.stageBeginFlagArr[c].nodeEnd;
                const numC = Number(c);
                
                if (numC < s) {
                    l.active = true;
                    u.active = true;
                } else if (numC == s) {
                    l.active = true;
                    u.active = false;
                } else {
                    l.active = false;
                    u.active = false;
                }
            }
        }
    }

    private setCurrStage(t: cc.Node) {
        this._currStage = t;
    }

    openRewardLayer(t: number) {
        if (t - 1 <= 0) return;
        
        if ((StageConfigManager.instance.isUnLockStage(t) || StageConfigManager.instance.isManager())) {
            if (StageConfigManager.instance.getStagesCount() < t && !StageConfigManager.instance.isManager()) {
                Platform.instance.showToast("Coming soon！");
            } else {
                StageConfigManager.instance.setLevel(t);
                StageConfigManager.instance.reset();
                this.openStageGameBeginLayer(t);
            }
        }
    }

    scrollEvt() {
        const t = parseInt(this.currStageMark.node.name) - 1;
        if (t < this.stagesNodeArr.length) {
            const e = this.stagesNodeArr[t];
            if (e) {
                const i = e.parent.convertToWorldSpaceAR(e.position);
                const o = this.view.convertToNodeSpaceAR(i);
                this.currStageMark.node.position = new cc.Vec2(o.x, o.y + 60);
                this.currStageMark.node.stopAllActions();
                this.currStageMark.node.runAction(cc.repeatForever(
                    cc.sequence(
                        cc.moveBy(0.8, new cc.Vec2(0, 10)),
                        cc.moveBy(0.7, new cc.Vec2(0, -10))
                    )
                ));
            }
        }
    }

    private addEvts() {        
        cc.director.on(Events.OPEN_STAGE_GAME_BEGIN, () => {
            const e = StageConfigManager.instance.getLevel();
            this.openStageGameBeginLayer(e);
        }, this);

        cc.director.on(Events.FRESH_TOTAL_STAR_NUM, () => {
            this.freshStarCnt();
        }, this);

        cc.director.on(Events.FRESH_GOLD_NUM, () => {
            this.freshGoldNum();
        }, this);

        cc.director.on(Events.Event_ShowUnlockTip, (e: any) => {
            this.showTip(e);
        }, this);
    }

    onDestroy() {
        Platform.instance.closeBannerAd();
        cc.director.targetOff(this);
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }

    onExitBtnCallfunc() {
        const t = new cc.Event.EventCustom(Events.EXIT_STAGE_MAP);
        t.setUserData("startLayer");
        cc.director.dispatchEvent(t);
        AudioMgr.instance.playEffect("btn.mp3");
    }

    onMaskBtnCallfunc() {
        this.menuClose();
    }

    onGoldPlusBtnCallfunc() {
        const t = new cc.Event.EventCustom(Events.OPEN_GOLD_SHOP);
        cc.director.dispatchEvent(t);
        AudioMgr.instance.playEffect("btn.mp3");
    }

    fitScreen() {
        const t = cc.winSize;
        const e = cc.view.getDesignResolutionSize();
        
        if (t.height / 2 - e.height / 2 < 100) {
            this.node.getChildByName("titleBg").getComponent(cc.Widget).top = -53;
            this.node.getChildByName("titleBg").getComponent(cc.Widget).enabled = true;
        } else {
            this.node.getChildByName("titleBg").getComponent(cc.Widget).top = 0;
            this.node.getChildByName("titleBg").getComponent(cc.Widget).enabled = true;
        }
    }

    private openStageGameBeginLayer(t: number) {
        const o = "stageGameBegin";
        PrefabMgr.instance.loadPrefab("prefab/Stage/" + o, (i: any) => {
            if (i) {
                if (this.node.getChildByName(o)) return;
                
                const n = cc.instantiate(i);
                n.name = o;
                n.zIndex = 1;
                n.parent = this.node;
                n.getComponent("StageGameBeginLayer").setStage(t);
            }
        });
    }

    openStageRewardLayer(t: number, e: Function, o: Function) {
        const a = "stageReward";
        PrefabMgr.instance.loadPrefab("prefab/Stage/" + a, (i: any) => {
            if (i) {
                if (this.node && this.node.getChildByName(a)) return;
                
                const r = cc.instantiate(i);
                r.name = a;
                r.zIndex = 1;
                r.parent = this.node;
                r.getComponent("StageReward").setLv(t);
                r.getComponent("StageReward").setNextCallfunc(e);
                r.getComponent("StageReward").setCloseCallfunc(o);
            }
        });
    }

    freshStarCnt() {
        this.starNum.string = "" + StageConfigManager.instance.getStarTotalNumber();
    }

    getPos(): cc.Vec2 {
        return this.scroll.getScrollOffset();
    }

    freshGoldNum() {
        this.goldNum.string = "" + StageConfigManager.instance.getDiamondCount();
    }

    showTip(t: any) {
        const e = t.getUserData();
        const i = this.nodeTip.getChildByName("tip");
        const o = i.addComponent(cc.Label);
        o.fontSize = 32;
        o.overflow = 3;
        o.horizontalAlign = 1;
        i.width = 340;
        o.string = e;
        this.nodeTip.getComponent(cc.Animation).play("showStageUnlock");
    }
}