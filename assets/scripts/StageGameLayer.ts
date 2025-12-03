const { ccclass, property } = cc._decorator;
import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { PaoPaoUtil } from './PaoPaoUtil';
import { GameCfg } from './GameCfg';
import { Events } from './Events';
import { StageConfigManager } from './StageConfigManager';
import { DataManager2 } from './DataManager2';
import { PaoPaoManager } from './PaoPaoManager';
import { Platform } from './Platform';
@ccclass
export default class StageGameLayer extends cc.Component {
    @property({ type: cc.SpriteAtlas })
    uiAltas: cc.SpriteAtlas | null = null;

    @property({ type: cc.SpriteAtlas })
    stageAltas: cc.SpriteAtlas | null = null;

    @property({ type: cc.SpriteAtlas })
    paopaoAltas: cc.SpriteAtlas | null = null;

    @property({ type: cc.Layout })
    paopaoLayer: cc.Layout | null = null;

    @property({ type: cc.Node })
    uiNode: cc.Node | null = null;

    @property({ type: cc.Node })
    rabbitNode: cc.Node | null = null;

    @property({ type: cc.Label })
    curScore: cc.Label | null = null;

    @property({ type: cc.Label })
    stepLabel: cc.Label | null = null;

    @property({ type: cc.Sprite })
    titleBg: cc.Sprite | null = null;

    @property({ type: cc.Sprite })
    uiRewardTip: cc.Sprite | null = null;

    @property({ type: cc.Node })
    comboTips: cc.Node | null = null;

    @property({ type: cc.ProgressBar })
    progress: cc.ProgressBar | null = null;

    @property({ type: cc.Sprite })
    star1Sp: cc.Sprite | null = null;

    @property({ type: cc.Sprite })
    star2Sp: cc.Sprite | null = null;

    @property({ type: cc.Sprite })
    star3Sp: cc.Sprite | null = null;

    @property({ type: cc.Node })
    targetNodePlace: cc.Node | null = null;

    @property({ type: cc.Label })
    tagetNum: cc.Label | null = null;

    @property({ type: cc.Node })
    stageAddFiveStepBtn: cc.Node | null = null;

    @property({ type: cc.Animation })
    jimiAni: cc.Animation | null = null;

    @property({ type: cc.Node })
    zhantaiNode: cc.Node | null = null;

    @property({ type: cc.Animation })
    PopyAni: cc.Animation | null = null;

    @property({ type: cc.Animation })
    exchangeAni: cc.Animation | null = null;

    @property({ type: cc.Button })
    pasueBtn: cc.Button | null = null;
    
    sideBox: any = null;
    tryPlayNode: any = null;
    likeNode: any = null;
    beginPos: cc.Vec2 | null = null;
    _touchID: number | null = null;
    _lastUpdatePos: any = null;
    _moveTouch: any = null;
    _schedule: boolean = false;
    _paopaoLayerMinY: number = 0;
    fengmiFlag: number = 1;

    onLoad() {
        StageConfigManager.instance.clearPaoPaoPoolInterval();
        this.addTouchListener();
        this.addEvents();
        this.freshStepNum();
        this.freshTargetNum();
        this.initProgress();
        this.fengmiFlag = 1;
    }

    start() {
        const self = this;
        DataManager2.instance.propGetList = {};
        this.preloadPrefab(function () {
            if (self.paopaoLayer) {
                self.paopaoLayer.getComponent('StagePaoPaoLayer')?.setPaoPaoAltas(self.paopaoAltas);
            }
            if (self.uiNode) {
                self.uiNode.getComponent('StageUi')?.setPaoPaoAltas(self.paopaoAltas);
            }
            self.freshScore();
            self.fitScreen();
            self.runBeginAni();
            AudioMgr.instance.playMusic('bj_yxjm.mp3', true);
            PaoPaoManager.instance.setEliMutex(false);
        });
    }

    culGameTime() {
        if (PaoPaoManager.instance.taskHasFinished(3)) {
            this.unschedule(this.culGameTime as any);
        } else {
            console.log('没有完成 任务  1');
            PaoPaoManager.instance.changeTaskProgress(3, 1);
        }
    }

    addEvents() {
        const self = this;
        cc.director.on(Events.FRESH_SCORE, function () {
            self.freshScore();
            self.freshProgress();
        }, this);

        cc.director.on(Events.FRESH_STEP, function () {
            self.freshStepNum();
        }, this);

        cc.director.on(Events.OPEN_FUHUO_LAYER, function () {
            self.openFuHuoLayer();
        }, this);

        cc.director.on(Events.OPEN_RESULT_LAYER, function () {
            self.openResultLayer();
        }, this);

        cc.director.on(Events.OPEN_PAUSE_LAYER, function () {
            self.openPauseLayer();
        }, this);

        cc.director.on(Events.SHOW_REWARD_TIPS, function (e: any) {
            self.showRewardTips(e.getUserData());
        }, this);

        cc.director.on(Events.OPEN_GIFT_LAYER, function () {
            self.openGiftLayer();
        }, this);

        cc.director.on(Events.OPEN_DANGEROUS_LAYER, function () {
            self.openDangerousLayer();
        }, this);

        cc.director.on(Events.REWARD_PROP, function (e: any) {
            self.getProp(e.getUserData());
        }, this);

        cc.director.on(Events.OPEN_GET_LONG_LINE_TIPS, function () {
            self.showComboTips();
        }, this);

        cc.director.on(Events.OPEN_GET_LONG_LINE_LAYER, function () {
            self.openComboRewardLayer();
        }, this);

        cc.director.on(Events.OPEN_FU_BAG_LAYER, function () {
            self.openFuBagLayer();
        }, this);

        cc.director.on(Events.OPEN_FU_CARD_SHOP, function () {
            self.openCardShop();
        }, this);

        cc.director.on(Events.OPEN_RECORD_LAYER, function (e: any) {
            self.openRecordLayer(e.getUserData());
        }, this);

        cc.director.on(Events.OPEN_GUIDE_LAYER, function (e: any) {
            self.showGuide(e.getUserData());
        }, this);

        cc.director.on(Events.CLOSE_GUIDE_LAYER, function () {
            self.closeGuide();
        }, this);

        cc.director.on(Events.HIDE_ADD_MININODE, function () {
            self.removeMiniNode();
            self.removeMiniLayer?.();
        }, this);

        cc.director.on(Events.OPEN_TURN_TABLE, function () {
            self.openTurnTable();
        }, this);

        cc.director.on(Events.INIT_PAOTA, function () {
            self.runBeginAni();
            self.freshProgress();
            self.hideGetPaoPaoIcon();
        }, this);

        cc.director.on(Events.UPDATE_PAOPAOLAYER_POS, function () {
            self.changePaopaoLayerPosition();
        }, this);

        cc.director.on(Events.UPDATE_TARGET_NUMBER, function () {
            self.freshTargetNum();
        }, this);

        cc.director.on(Events.GET_TARGET, function (e: any) {
            self.getTarget(e.getUserData());
        }, this);

        cc.director.on(Events.PLAY_GAME_WIN_EFFECT, function (e: any) {
            self.addWinEffect(e.getUserData());
        }, this);

        cc.director.on(Events.OPEN_STAGE_GAME_WIN, function () {
            self.openGameWinLayer();
        }, this);

        cc.director.on(Events.OPEN_STAGE_GAME_FAILED, function () {
            self.openGameFailLayer();
        }, this);

        cc.director.on(Events.OPEN_ADD_BULLET_LAYER, function () {
            self.openAddBulletLayer();
        }, this);

        cc.director.on(Events.CLOSE_BULLET_LAYER, function () {
            self.closeAddBulletLayer();
        }, this);

        cc.director.on(Events.ADD_BULLET_SUCCESS, function () {
            self.hideGetPaoPaoIcon();
        }, this);
    }

    onDestroy() {
        cc.director.targetOff(this);
    }

    addTouchListener() {
        this.node.on(cc.Node.EventType.TOUCH_START, this.onTouchBegin, this);
        this.node.on(cc.Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.node.on(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.on(cc.Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    onTouchBegin(t: cc.EventTouch) {
        if (StageConfigManager.instance.getEliMutex()) return;
        this.beginPos = t.getLocation();
        this._touchID = t.getID();
        this._lastUpdatePos = t.getLocation();
        this.uiNode?.getComponent('StageUi')?.touchBegin(t.getLocation());
    }

    onTouchMove(t: cc.EventTouch) {
        if (StageConfigManager.instance.getEliMutex()) return;
        if (!this.beginPos || !this._lastUpdatePos) return;
        if (this._touchID !== t.getID()) return;
        const loc = t.getLocation();
        if (loc.sub(this._lastUpdatePos).mag() < 1) return;
        this._moveTouch = t;
        this.moveSelector();
    }

    moveSelector() {
        this._schedule = false;
        if (this._moveTouch) {
            this._lastUpdatePos = this._moveTouch;
            this.uiNode?.getComponent('StageUi')?.touchMove(this._moveTouch.getLocation());
        }
    }

    onTouchEnd(t: cc.EventTouch) {
        if (StageConfigManager.instance.getEliMutex()) return;
        if (this._touchID === t.getID()) {
            this._touchID = null;
            this.uiNode?.getComponent('StageUi')?.touchEnd(t.getLocation());
            this.beginPos = null;
        }
    }

    onTouchCancel(t: cc.EventTouch) {
        if (StageConfigManager.instance.getEliMutex()) return;
        if (this._touchID === t.getID()) {
            this._touchID = null;
            this.uiNode?.getComponent('StageUi')?.touchCancel(t.getLocation());
            this.beginPos = null;
        }
    }

    freshScore() {
        if (this.curScore) {
            this.curScore.string = '' + StageConfigManager.instance.getScore();
        }
    }

    freshStepNum() {
        const t = StageConfigManager.instance.getStep();
        if (this.stepLabel) {
            this.stepLabel.string = '' + t;
        }
        // Original had side effects: StageConfigManager.instance.getGameOver() || StageConfigManager.instance.getHasAddStep()
    }

    showGetPaoPaoIcon() {
        if (this.stageAddFiveStepBtn) this.stageAddFiveStepBtn.active = true;
        const ev = new cc.Event.EventCustom(Events.OPEN_ADD_BULLET_LAYER, true);
        cc.director.dispatchEvent(ev);
    }

    hideGetPaoPaoIcon() {
        if (this.stageAddFiveStepBtn) this.stageAddFiveStepBtn.active = false;
    }

    showLeftTips() { }

    fitScreen() {
        const winSize = cc.winSize;
        const design = cc.view.getDesignResolutionSize();
        // adjust title widget
        if (this.titleBg && this.titleBg.node) {
            const w = this.titleBg.node.getComponent(cc.Widget);
            if (w) {
                w.top = 0;
                w.enabled = true;
            }
        }
        const titleHeight = this.titleBg ? (this.titleBg.node.height + (this.titleBg.node.getComponent(cc.Widget)?.top || 0)) : 0;
        let o = 18;
        const child = this.paopaoLayer?.node.getChildByName('n');
        if (child) o = child.height;
        this.setPaoPaoLayerMinY(winSize.height / 2 - titleHeight - o);
        const a = Math.abs(-7.5 * StageConfigManager.instance.paopaoDiamete + 70) + StageConfigManager.instance.paopaoDiamete / 2;
        StageConfigManager.instance.setMinDistanceUiLayerAndPaoPaoLayer(this._paopaoLayerMinY - a - (this.uiNode ? this.uiNode.y : 0));
    }

    setPaoPaoLayerMinY(t: number) {
        this._paopaoLayerMinY = t;
        console.log('this._paopaoLayerMinY: ' + this._paopaoLayerMinY);
        StageConfigManager.instance.initEmitHeZiPaoPaoZone(t);
    }

    getPaoPaoLayerMinY() {
        return this._paopaoLayerMinY;
    }

    fitPaoPaoLayerAndUiLayerDistance() {
        let t = StageConfigManager.instance.getMinDistanceUiLayerAndPaoPaoLayer();
        const uiY = this.uiNode ? this.uiNode.y : 0;
        const paoHeight = this.paopaoLayer?.getComponent('StagePaoPaoLayer')?.getHeight() || 0;
        if (uiY + paoHeight + t < this.getPaoPaoLayerMinY()) {
            t = this.getPaoPaoLayerMinY() - (uiY + paoHeight);
        }
        console.log('游戏开始前泡泡层与ui间距 distance: ' + t);
        StageConfigManager.instance.setCurrDistanceUiLayerAndPaoPaoLayer(t);
    }

    getPaopaoEndY() {
        return (this.uiNode ? this.uiNode.y : 0) + (this.paopaoLayer?.getComponent('StagePaoPaoLayer')?.getHeight() || 0) + StageConfigManager.instance.getCurrDistanceUiLayerAndPaoPaoLayer();
    }

    runBeginAni() {
        const self = this;
        this.fitPaoPaoLayerAndUiLayerDistance();
        const e = this.getPaopaoEndY();
        console.log('offsetY: ' + e);
        if (this.paopaoLayer) this.paopaoLayer.node.y = 0;
        if (this.uiNode) this.uiNode.y -= e;
        if (this.rabbitNode) this.rabbitNode.y -= e;
        if (this.zhantaiNode) this.zhantaiNode.y -= e;
        console.log('this.uiNode.y: ' + (this.uiNode ? this.uiNode.y : 0));
        // Using runAction in original => still call runAction for compatibility, or use tween in v3.8.
        this.paopaoLayer?.node.runAction(cc.moveTo(e / 900, cc.v2(0, e)));
        this.uiNode?.getComponent('StageUi')?.setMotionStreakEnable(false);
        this.uiNode?.runAction(cc.sequence(cc.moveTo(e / 900, cc.v2(0, (this.uiNode ? this.uiNode.y + e : 0))), cc.callFunc(function () {
            StageConfigManager.instance.setEliMutex(false);
            self.uiNode?.getComponent('StageUi')?.setMotionStreakEnable(true);
        })));
        this.rabbitNode?.runAction(cc.moveTo(e / 900, cc.v2(this.rabbitNode.x, (this.rabbitNode ? this.rabbitNode.y + e : 0))));
        this.zhantaiNode?.runAction(cc.moveTo(e / 900, cc.v2(this.zhantaiNode.x, (this.zhantaiNode ? this.zhantaiNode.y + e : 0))));
        this.scheduleOnce(function () {
            self.runReadyAni();
            if (!PaoPaoManager.instance.isGuide(1)) self.showGuide(1);
        }, e / 900 + 0.3);
        this.fengmiFlag = 1;
        this.jimiAni?.play('jimyshouji00_loop_ef');
        this.PopyAni?.play('popy_sybs_loop');
        this.exchangeAni?.play();
        if (this.exchangeAni) this.exchangeAni.node.active = true;
        if (this.stepLabel) this.stepLabel.node.active = true;
        if (this.pasueBtn) this.pasueBtn.interactable = true;
    }

    runReadyAni() {
        const self = this;
        PrefabMgr.instance.loadPrefab('Effect/guanka_kaishi_ef', function (e: any) {
            if (e) {
                const node = cc.instantiate(e);
                node.zIndex = 1;
                node.parent = self.node;
                const n = node.getChildByName('kaishi');
                if (n) {
                    const a = n.getComponent(cc.Animation)!;
                    a.play();
                    n.active = true;
                    a.on('finished', function () {
                        a.targetOff(self);
                        node.destroy();
                        PaoPaoManager.instance.setEliMutex(true);
                    }, self);
                }
                AudioMgr.instance.playEffect('tsy_readygo.mp3');
            }
        });
    }

    initProgress() {
        if (!this.progress) return;
        const t = this.progress.node.width / 2 + this.progress.barSprite.node.x;
        const e = this.progress.totalLength;
        if (this.star3Sp) this.star3Sp.node.x = t + e - this.progress.node.width / 2;
        if (this.star2Sp) this.star2Sp.node.x = StageConfigManager.instance.getStar2Score() / StageConfigManager.instance.getStar3Score() * e + t - this.progress.node.width / 2;
        if (this.star1Sp) this.star1Sp.node.x = StageConfigManager.instance.getStar1Score() / StageConfigManager.instance.getStar3Score() * e + t - this.progress.node.width / 2;
        this.freshProgress();
    }

    freshProgress() {
        if (!this.progress) return;
        const t = this.progress.progress;
        const e = StageConfigManager.instance.getScore() / StageConfigManager.instance.getStar3Score();
        this.progress.progress = e > 1 ? 1 : e;
        const i = StageConfigManager.instance.getStar1Score() / StageConfigManager.instance.getStar3Score();
        const o = StageConfigManager.instance.getStar2Score() / StageConfigManager.instance.getStar3Score();
        let n = 0;
        if (t < i && this.progress.progress >= i) {
            this.addStar(1);
            n = 1;
        }
        if (t < o && this.progress.progress >= o) {
            this.addStar(2);
            n = 2;
        }
        if (t < 1 && this.progress.progress >= 1) {
            this.addStar(3);
            n = 3;
        }
        if (n) StageConfigManager.instance.setStarCount(StageConfigManager.instance.getLevel(), n);
        if (this.progress.progress < i) {
            const a = this.star1Sp?.node.getChildByName('star');
            if (a) a.active = false;
            const r = this.star2Sp?.node.getChildByName('star');
            if (r) r.active = false;
            const s = this.star3Sp?.node.getChildByName('star');
            if (s) s.active = false;
        }
    }

    addStar(idx: number) {
        const self = this;
        const o = 'xingxing_chuxian_ef';
        PrefabMgr.instance.loadPrefab('Effect/' + o, function (prefab: any) {
            if (prefab) {
                let n = 0;
                if (self.node.getChildByName(o)) n = 1;
                self.scheduleOnce(function () {
                    const nnode = cc.instantiate(prefab);
                    nnode.zIndex = 1;
                    nnode.name = o;
                    nnode.parent = self.node;
                    const a = nnode.getChildByName('xingxing');
                    if (a) {
                        a.getComponent('StageStar')?.setAniEnd(function (t: any) {
                            self.starAni(t, idx);
                        });
                    }
                }, n);
            }
        });
    }

    starAni(t: any, e: number) {
        let o: cc.Sprite | null = null;
        if (e === 1) o = this.star1Sp;
        else if (e === 2) o = this.star2Sp;
        else {
            if (e !== 3) {
                console.error('idx is error ! idx: ' + e);
                return;
            }
            o = this.star3Sp;
        }
        if (!o) return;
        const n = o.node.getChildByName('star');
        if (n) {
            const a = o.node.convertToWorldSpaceAR(n.position);
            const r = this.node.getChildByName('xingxing_chuxian_ef');
            if (r) {
                const s = r.getChildByName('xingxing');
                const c = s.getChildByName('star2');
                const l = s.convertToNodeSpaceAR(a);
                c.position = t.position;
                c.opacity = t.opacity;
                c.scale = t.scale;
                c.rotation = t.rotation;
                t.active = false;
                c.runAction(cc.sequence(cc.spawn(cc.moveTo(0.3, l), cc.rotateBy(0.3, 270), cc.scaleTo(0.3, 1)), cc.callFunc(function () {
                    r.destroy();
                    n.active = true;
                    n.runAction(cc.sequence(cc.scaleTo(0.1, 1.1), cc.scaleTo(0.08, 1), cc.callFunc(function () {
                        const tt = 'xingxing_ef';
                        PrefabMgr.instance.loadPrefab('Effect/' + tt, function (e2: any) {
                            if (e2) {
                                if (n.getChildByName(tt)) return;
                                const inst = cc.instantiate(e2);
                                inst.zIndex = 1;
                                inst.name = tt;
                                inst.parent = n;
                            }
                        });
                    })));
                })));
            }
        }
    }

    changePaopaoLayerPosition() {
        this.fitPaoPaoLayerAndUiLayerDistance();
        const t = this.getPaopaoEndY();
        const e = Math.abs(t - (this.paopaoLayer ? this.paopaoLayer.node.y : 0));
        this.paopaoLayer?.node.runAction(cc.sequence(cc.moveTo(e / 500, cc.v2(0, t)).easing(cc.easeIn(e / 500)), cc.callFunc(function () {
            StageConfigManager.instance.setEliMutex(false);
        })));
    }

    openFuHuoLayer() {
        const self = this;
        const e = 'recoverLifeLayer';
        PrefabMgr.instance.loadPrefab('prefab/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.name = e;
                o.zIndex = 1;
                o.parent = self.node;
            }
        });
    }

    openResultLayer() {
        const self = this;
        const e = 'resultLayer';
        PrefabMgr.instance.loadPrefab('prefab/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.name = e;
                o.zIndex = 1;
                o.parent = self.node;
            }
        });
    }

    openPauseLayer() {
        const self = this;
        const e = 'pauseLayer';
        PrefabMgr.instance.loadPrefab('prefab/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.getComponent('PauseLayer')?.setSceneType(1);
                o.name = e;
                o.zIndex = 1;
                o.parent = self.node;
            }
        });
    }

    openGiftLayer() {
        const self = this;
        const e = 'giftLayer';
        PrefabMgr.instance.loadPrefab('prefab/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.name = e;
                o.zIndex = 1;
                o.parent = self.node;
            }
        });
    }

    openDangerousLayer() {
        const self = this;
        const e = 'dangerousLayer';
        PrefabMgr.instance.loadPrefab('prefab/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.name = e;
                o.zIndex = 1;
                o.parent = self.node;
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, '打开关卡危险界面', '');
            }
        });
    }

    openComboRewardLayer() {
        const self = this;
        const e = 'comboRewardLayer';
        PrefabMgr.instance.loadPrefab('prefab/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.name = e;
                o.zIndex = 1;
                o.parent = self.node;
            }
        });
    }

    getProp(t?: cc.Vec2) {
        const self = this;
        PrefabMgr.instance.loadPrefab('prefab/prop', function (prefab: any) {
            if (prefab && !self.node.getChildByName('getProp')) {
                t = t || cc.v2(cc.winSize.width / 2, cc.winSize.height / 2);
                const pos = self.node.convertToNodeSpaceAR(t as cc.Vec2);
                const n = cc.instantiate(prefab);
                n.name = 'getProp';
                n.zIndex = 1;
                n.position = pos;
                n.opacity = 0;
                n.parent = self.node;
                const a = StageConfigManager.instance.randomOneProp();
                n.getComponent('Prop')?.setTex(self.paopaoAltas?.getSpriteFrame('paopao_' + a));
                const r: any = {};
                self.uiNode?.getComponent('Ui')?.propBtns.forEach(function (btn: any, i: number) {
                    const oid = StageConfigManager.instance.propId.BOMB + i;
                    r['' + oid] = self.node.convertToNodeSpaceAR(self.uiNode!.convertToWorldSpaceAR(btn.node.position));
                });
                n.runAction(cc.sequence(cc.spawn(cc.fadeIn(0.3), cc.moveBy(0.3, cc.v2(0, 250))), cc.delayTime(1), cc.moveTo(0.3, r[a]), cc.callFunc(function () {
                    n.destroy();
                    const tbtn = self.uiNode?.getComponent('Ui')?.propBtns[a - StageConfigManager.instance.propId.BOMB];
                    if (tbtn) tbtn.node.runAction(cc.sequence(cc.scaleTo(0.1, 1.1), cc.scaleTo(0.8, 1)));
                    StageConfigManager.instance.addProp(a, 1);
                })));
            }
        });
    }

    getTarget(t?: cc.Vec2) {
        const self = this;
        PrefabMgr.instance.loadPrefab('prefab/Stage/target', function (prefab: any) {
            t = t || cc.v2(cc.winSize.width / 2, cc.winSize.height / 2);
            const npos = self.node.convertToNodeSpaceAR(t as cc.Vec2);
            const a = cc.instantiate(prefab);
            a.position = npos;
            a.zIndex = 1;
            a.parent = self.node;
            const rWorld = self.targetNodePlace!.parent.convertToWorldSpaceAR(self.targetNodePlace!.position);
            const s = self.node.convertToNodeSpaceAR(rWorld);
            s.y += 30;
            console.log('offsetPoint ==== ', npos);
            let c: number;
            c = (npos.x <= 0) ? 150 : -150;
            const l = [cc.v2(c - 75, npos.y + 300), cc.v2(c, npos.y + 100), s];
            a.runAction(cc.sequence(cc.spawn(cc.bezierTo(1, l).easing(cc.easeOut(1)), cc.sequence(cc.scaleTo(0.3, 1.3), cc.scaleTo(0.7, 0.8))), cc.callFunc(function () {
                AudioMgr.instance.playEffect('audio_mission_baby.mp3');
                a.destroy();
                self.targetNodePlace?.runAction(cc.sequence(cc.scaleTo(0.3, 1.5), cc.scaleTo(0.2, 1)));
            })));
        });
        this.scheduleOnce(function () {
            StageConfigManager.instance.addCurrTargetNum();
        }, 1.03);
    }

    freshTargetNum() {
        const t = StageConfigManager.instance.getCurrTargetNum();
        const e = StageConfigManager.instance.getTargetTotal();
        if (this.tagetNum) {
            this.tagetNum.string = t + ':' + e;
            this.tagetNum.node.stopAllActions();
            const i = t / e;
            console.log('freshTargetNum precent : ' + i);
            if (i >= 0 && this.fengmiFlag === 1) {
                this.jimiAni?.play('jimyshouji01_shouji_ef');
                this.jimiAni?.on('finished', this.onJimiShouji01Finished, this);
                this.fengmiFlag = 2;
                this.tagetNum.node.runAction(cc.sequence(cc.delayTime(0.1), cc.callFunc(function () {
                    AudioMgr.instance.playEffect('yx_jimy.mp3');
                })));
            } else if (t / e >= 2 / 3 && this.fengmiFlag === 2) {
                this.jimiAni?.play('jimyshouji02_shouji_ef');
                this.jimiAni?.on('finished', this.onJimiShouji02Finished, this);
                this.fengmiFlag = 3;
                this.tagetNum.node.runAction(cc.sequence(cc.delayTime(0.8), cc.callFunc(function () {
                    AudioMgr.instance.playEffect('yx_jimy.mp3');
                })));
            } else if (t / e >= 1 && this.fengmiFlag === 3) {
                this.exchangeAni?.stop();
                if (this.exchangeAni) this.exchangeAni.node.active = false;
                this.stepLabel && (this.stepLabel.node.active = false);
                this.PopyAni?.play('popy_sybs_win');
                this.jimiAni?.play('jimyshouji03_shouji_ef');
                this.jimiAni?.on('finished', this.onJimiShouji03Finished, this);
                this.fengmiFlag = 4;
                this.tagetNum.node.runAction(cc.sequence(cc.delayTime(0.6), cc.callFunc(function () {
                    AudioMgr.instance.playEffect('yx_jimy.mp3');
                })));
                if (this.pasueBtn) this.pasueBtn.interactable = false;
            }
        }
    }

    onJimiShouji01Finished() {
        this.jimiAni?.play('jimyshouji01_loop_ef');
        this.jimiAni?.off('finished', this.onJimiShouji01Finished, this);
    }

    onJimiShouji02Finished() {
        this.jimiAni?.play('jimyshouji02_loop_ef');
        this.jimiAni?.off('finished', this.onJimiShouji02Finished, this);
    }

    onJimiShouji03Finished() {
        this.jimiAni?.play('jimyshouji04_done_loop_ef');
        this.jimiAni?.off('finished', this.onJimiShouji03Finished, this);
    }

    onPauseBtnCallfunc() {
        this.openPauseLayer();
        AudioMgr.instance.playEffect('btn.mp3');
    }

    showRewardTips(t: number) {
        console.log('showRewardTips sc :' + t);
        let e: cc.SpriteFrame | null = null;
        let i: string | null = null;
        const self = this;
        if (t >= StageConfigManager.instance.stageRewardScDis.EXCELLENT) {
            e = this.stageAltas?.getSpriteFrame('tsy_unbelievable') || null;
            i = 'tsy_unbelievable.mp3';
            this.PopyAni?.play('popy_sybs_funny');
            this.PopyAni?.on('finished', this.onPopyFunEnd, this);
        } else if (t >= StageConfigManager.instance.stageRewardScDis.GREAT) {
            e = this.stageAltas?.getSpriteFrame('tsy_amazing') || null;
            i = 'tsy_amazing.mp3';
            this.PopyAni?.play('popy_sybs_funny');
            this.PopyAni?.on('finished', this.onPopyFunEnd, this);
        } else {
            if (!(t >= StageConfigManager.instance.stageRewardScDis.GOOD)) return;
            e = this.stageAltas?.getSpriteFrame('tsy_excellent') || null;
            i = 'tsy_excellent.mp3';
            this.PopyAni?.play('popy_sybs_funny');
            this.PopyAni?.on('finished', this.onPopyFunEnd, this);
        }
        console.log('audioFile : ' + i);
        if (e && this.uiRewardTip) {
            this.uiRewardTip.spriteFrame = e;
            this.uiRewardTip.node.scale = 5;
            this.uiRewardTip.node.active = true;
            this.uiRewardTip.node.opacity = 0;
            this.uiRewardTip.node.stopAllActions();
            this.uiRewardTip.node.runAction(cc.sequence(cc.spawn(cc.scaleTo(0.2, 1), cc.fadeIn(0.2)), cc.blink(1, 2), cc.callFunc(function () {
                self.uiRewardTip && (self.uiRewardTip.node.active = false);
            })));
            AudioMgr.instance.playEffect(i!);
        }
    }

    onPopyFunEnd() {
        this.PopyAni?.play('popy_sybs_loop');
        this.PopyAni?.off('finished', this.onPopyFunEnd, this);
    }

    freshBanner() {
        PaoPaoUtil.instance.showBannerAdd();
    }

    fitUi() {
        cc.director.getWinSize();
        GameCfg.adNormalHeight > GameCfg.defaultHeight ? GameCfg.adNormalHeight : GameCfg.defaultHeight;
        this.uiNode?.getComponent(cc.Widget)?.bottom;
        GameCfg.shareState;
    }

    showComboTips() {
        if (StageConfigManager.instance.getComboCount() > 1 && this.comboTips) {
            this.comboTips.getChildByName('CombNo')?.getComponent(cc.Label)!.string = ':' + StageConfigManager.instance.getComboCount();
            const t = this.comboTips.getComponent(cc.Animation);
            t && t.play();
        }
    }

    freshEnergyNode() { }

    openFuBagLayer() {
        const self = this;
        const e = 'cardShopTip';
        PrefabMgr.instance.loadPrefab('prefab/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.name = e;
                o.zIndex = 1;
                o.parent = self.node;
            }
        });
    }

    openCardShop() {
        const self = this;
        const e = 'cardShop';
        PrefabMgr.instance.loadPrefab('prefab/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.name = e;
                o.zIndex = 1;
                o.parent = self.node;
            }
        });
    }

    openRecordLayer(t: any) {
        const self = this;
        const o = 'recordLayer';
        PrefabMgr.instance.loadPrefab('prefab/' + o, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(o)) return;
                const n = cc.instantiate(prefab);
                n.name = o;
                n.zIndex = 1;
                n.parent = self.node;
                n.getComponent('RecordLayer')?.setData(t);
            }
        });
    }

    showGuide(t?: any) { }

    closeGuide() { }

    addMiniNode() {
        const self = this;
        const e = 'addMiniNode';
        PrefabMgr.instance.loadPrefab('prefab/addMiniProgram/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.name = e;
                o.zIndex = 1;
                o.parent = self.node;
                const sys = PaoPaoUtil.instance.getSystemInfo();
                if (sys) {
                    const r = cc.winSize;
                    const s = PaoPaoUtil.instance.getMenuButtonInfo();
                    const c = r.height / sys.windowHeight;
                    const l = c * s.top;
                    const u = c * s.right;
                    const h = c * s.width;
                    const p = c * s.height;
                    const d = cc.v2(u - r.width / 2 - h / 2, r.height / 2 - l - p / 2);
                    o.position = d;
                }
            }
        });
    }

    removeMiniNode() {
        const t = this.node.getChildByName('addMiniNode');
        if (cc.isValid(t)) t.destroy();
    }

    openTurnTable() {
        const self = this;
        const e = 'circleNode';
        PrefabMgr.instance.loadPrefab('prefab/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.zIndex = 1;
                o.name = e;
                o.parent = self.node;
                o.getComponent('TurnPlateManager')?.initTurnPlateManager();
            }
        });
    }

    addWinEffect(callback?: Function) {
        const self = this;
        const n = 'guanka_WIN_ef';
        PrefabMgr.instance.loadPrefab('Effect/' + n, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(n)) return;
                const a = cc.instantiate(prefab);
                a.zIndex = 2;
                a.name = n;
                a.parent = self.node;
                const r = a.getChildByName('jieshu');
                if (r) {
                    const s = r.getComponent(cc.Animation)!;
                    s.on('finished', function () {
                        s.targetOff(self);
                        a.destroy();
                        self.scheduleOnce(function () {
                            callback && callback();
                        }, 0.8);
                    }, self);
                } else {
                    callback && callback();
                }
                AudioMgr.instance.playEffect('yx_win.mp3');
            } else {
                callback && callback();
            }
        });
    }

    openGameWinLayer() {
        const self = this;
        const e = 'stageGameWinResult';
        PrefabMgr.instance.loadPrefab('prefab/Stage/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.zIndex = 1;
                o.name = e;
                o.parent = self.node;
            }
        });
    }

    openGameFailLayer() {
        const self = this;
        const e = 'stageGameRevive';
        PrefabMgr.instance.loadPrefab('prefab/Stage/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.zIndex = 1;
                o.name = e;
                o.parent = self.node;
            }
        });
    }

    openAddBulletLayer() {
        const self = this;
        const e = 'stageAddFiveStepBtnLayer';
        PrefabMgr.instance.loadPrefab('prefab/Stage/' + e, function (prefab: any) {
            if (prefab) {
                if (self.node.getChildByName(e)) return;
                const o = cc.instantiate(prefab);
                o.zIndex = 1;
                o.name = e;
                o.parent = self.node;
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, '打开关卡增加泡泡界面', '');
            }
        });
    }

    closeAddBulletLayer() {
        const t = this.node.getChildByName('stageAddFiveStepBtnLayer');
        if (t) t.getComponent('StageAddFiveStepBtnLayer')?.closeLayer();
    }

    preloadPrefab(callback?: Function) {
        const arr = ['prefab/Stage/target', 'Effect/guanka_kaishi_ef', 'Effect/xingxing_chuxian_ef', 'Effect/xingxing_ef', 'Effect/guanka_WIN_ef'];
        let o = 0;
        arr.forEach((n) => {
            PrefabMgr.instance.loadPrefab(n, function () {
                ++o === arr.length && callback && callback();
            });
        });
    }

    // placeholder for removeMiniLayer used in events (was invoked in addEvents)
    removeMiniLayer() { }
}