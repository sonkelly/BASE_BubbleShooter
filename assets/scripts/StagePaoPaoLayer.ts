import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { StageConfigManager } from './StageConfigManager';
import StageGameLogic from './StageGameLogic';
import { PaoPaoManager } from './PaoPaoManager';
import { Events } from './Events';
import { Platform } from './Platform';
import * as _ from "lodash";

const { ccclass, property } = cc._decorator;

@ccclass
export class StagePaoPaoLayer extends cc.Component {
    @property(cc.Node)
    zhantaiNode: cc.Node = null;

    private _paopaoAltas: any = null;
    private _isWin: boolean = false;
    private _shakePaoPaos: cc.Node[] = [];
    private _paopaoPos: { [key: string]: cc.Vec2 } = {};
    private _popBox: number | boolean = false;
    private _zoneIcons: cc.Node[] = [];
    private dis: number = 10;

    start() {        
        cc.director.on(Events.FU_HUO_SUCCESS, this.fuHuo, this);
        cc.director.on(Events.RESTART, this.restart, this);
        cc.director.on(Events.GAME_WIN, this.gameWin, this);
    }

    onDestroy() {
        cc.director.targetOff(this);
    }

    setPaoPaoAltas(altas: any) {
        this._paopaoAltas = altas;
        this.initPaoPao();
    }

    initPaoPao(t?: any) {
        StageConfigManager.instance.setEliMutex(true);
        StageConfigManager.instance.setGameSave(true);
        
        this._isWin = false;
        this._shakePaoPaos = [];
        this._paopaoPos = {};
        this.dis = 10;

        const map = StageConfigManager.instance.getMap();
        const col = StageConfigManager.instance.getCol();
        const row = StageConfigManager.instance.getRow();
        for (let n = 0; n < row; n++) {
            for (let a = 0; a < col; a++) {
                if (n < map.length && a < map[n].length && map[n][a] > 0) {
                    this.createPaoPao(n, a, map, t);
                }
            }
        }
        this.resetHeight();
    }

    createPaoPao(t: number, e: number, i: number[][], o?: any): cc.Node {
        const n = 100 * t + e;
        const a = StageConfigManager.instance.getPaoPao();

        const existingNode = this.node.getChildByName("" + n);
        if (existingNode) {
            console.error("该位置已经有泡泡");
            existingNode.destroy();
        }

        a.name = "" + n;
        a.position = this.getPos(a.name)!;
        a.getComponent("PaoPao")!.setCoord(t, e);
        a.getComponent("PaoPao")!.setId(i[t][e]);
        a.getComponent("PaoPao")!.reset();

        let r = i[t][e];
        if (r > 500 && r <= 506) {
            r -= 500;
            console.log("===================" + r);
        }

        a.getComponent("PaoPao")!.setTex(this._paopaoAltas.getSpriteFrame("paopao_" + r));
        a.parent = this.node;
        
        if (o) {
            a.getComponent("PaoPao")!.ef();
        }

        return a;
    }

    getPos(t: string): cc.Vec2 | null {
        if (t === "-1") return null;
        
        if (this._paopaoPos[t]) {
            return this._paopaoPos[t];
        }

        const e = parseInt(parseInt(t) / 100);
        const i = parseInt(t) % 100;
        const o = StageConfigManager.instance.getPaoPaoCount(e);

        this._paopaoPos[t] = new cc.Vec2(
            (i - (o - 1) / 2) * StageConfigManager.instance.paopaoDiamete,
            (-e - 0.5) * StageConfigManager.instance.paopaoDiamete + e * this.dis
        );
        
        return this._paopaoPos[t];
    }

    getPosByCoord(t: number, e: number): cc.Vec2 {
        const i = "" + (100 * t + e);
        return this.getPos(i)!;
    }

    getPaoPaoInstance(t: number, e: number): cc.Node | null {
        const i = 100 * t + e;
        return this.node.getChildByName("" + i);
    }

    pos2Coord(t: cc.Vec2): { x: number; y: number } {
        const e = { x: 255, y: 255 };
        const i = StageConfigManager.instance.getCol();
        const o = this.posToCoordY(t);

        outer: for (let n = o; n <= o + 1; n++) {
            for (let a = -1; a < i; a++) {
                const r = StageConfigManager.instance.getPaoPaoCount(n);
                const s = new cc.Vec2(
                    (a - (r - 1) / 2) * PaoPaoManager.instance.paopaoDiamete,
                    (-n - 0.5) * PaoPaoManager.instance.paopaoDiamete + n * this.dis
                );

                const rect = new cc.Rect(
                    s.x - StageConfigManager.instance.paopaoDiamete / 2,
                    s.y - StageConfigManager.instance.paopaoDiamete / 2,
                    StageConfigManager.instance.paopaoDiamete,
                    StageConfigManager.instance.paopaoDiamete
                );

                if (rect.contains(t)) {
                    e.x = n;
                    e.y = a;
                    break outer;
                }
            }
        }

        if (e.x === 255) {
            console.log("pos: " + JSON.stringify(t) + " is no valid coord");
        }

        return e;
    }

    posToCoordY(t: cc.Vec2): number {
        return Math.floor((t.y + StageConfigManager.instance.paopaoDiamete / 2) / (this.dis - StageConfigManager.instance.paopaoDiamete));
    }

    isNoValidPos(t: cc.Vec2): { x: number; y: number } | null {
        const e = this.pos2Coord(t);
        const i = StageConfigManager.instance.getMap();
        
        if (e.y < 0 || (i[e.x] && e.y >= i[e.x].length)) {
            return e;
        }
        return null;
    }

    isNoAcross(t: cc.Vec2): any {
        const e = this.isNoValidPos(t);
        const i = StageConfigManager.instance.getMap();
        const o = StageConfigManager.instance.getCol();

        if (e && e.x >= 0) {
            if (e.y === -1 && e.x < i.length && i[e.x].length > 0 && i[e.x][0] !== 0) {
                const n = 100 * e.x;
                const a = this.node.getChildByName("" + n);
                if (a) {
                    return a.getComponent("PaoPao")!.getCfg().leftBottom;
                }
            } else if (e.y === o - 1 && e.x < i.length && i[e.x].length > o - 2 && i[e.x][o - 2] !== 0) {
                const r = 100 * e.x + o - 2;
                const s = this.node.getChildByName("" + r);
                if (s) {
                    return s.getComponent("PaoPao")!.getCfg().rightBottom;
                }
            }
        }
        return null;
    }
    
    createEmitPaoPao(paopaoData, callback) {
        const self = this;

        // Setup stage configuration
        StageConfigManager.instance.useLongLineCount();
        StageConfigManager.instance.setEliMutex(true);
        StageConfigManager.instance.useStep();
        this._popBox = 0;

        // Helper function to handle elimination results
        function handleEliminateResult(eliminateList, logNum) {
            self.judeAddCombo(eliminateList);
            const num = self.culEliPaoPaoNum(eliminateList);
            console.log(`num ${logNum}: ${num}`);
            console.log(StageConfigManager.instance.judeWin(num) ? "not win" : "win");

            if (StageConfigManager.instance.judeWin(num)) {
                self._isWin = true;
            } else if (callback) {
                callback();
            }
        }

        // --- Prop: Arrow ---
        if (paopaoData.paopaoId === StageConfigManager.instance.propId.ARROW) {
            //window.firebaseSdkManager.event("Verticalrocket_use", 1);

            StageGameLogic.checkEliminatePropArrow(result => {
                self.doArrowEli(result);
                handleEliminateResult(result, 1);
            });
            AudioMgr.instance.playEffect("yx_paopaopengzhuang.mp3");
            return;
        }

        // Calculate grid position
        const row = Math.floor(paopaoData.tag / 100);
        const col = paopaoData.tag % 100;

        // Insert into map and create instance
        StageConfigManager.instance.insertMap(row, col, paopaoData.paopaoId);
        this.createPaoPao(row, col, StageConfigManager.instance.getMap());

        const id = paopaoData.paopaoId;

        // --- Prop: Bomb ---
        if (id === StageConfigManager.instance.propId.BOMB) {
            //window.firebaseSdkManager.event("Bomb_use", 1);

            StageGameLogic.checkEliminatePropBomb(cc.v2(row, col), result => {
                self.doBombEli(result, cc.v2(row, col));
                handleEliminateResult(result, 2);
            });
        }

        // --- Prop: Row Eliminator ---
        else if (id === StageConfigManager.instance.propId.ROWELI) {
           // window.firebaseSdkManager.event("Crossboardrocket_use", 1);

            const giftCoord = StageGameLogic.checkCoordUpRowHasGift(row, col);
            if (giftCoord) {
                const gift = this.getPaoPaoInstance(giftCoord.x, giftCoord.y);
                if (gift) {
                    this._popBox = gift.getComponent("PaoPao").getId();
                    gift.getComponent("PaoPao").hide();
                }
            }

            StageGameLogic.checkEliminatePropEliRow(cc.v2(row, col), result => {
                self.doRowEli(result, cc.v2(row, col));
                handleEliminateResult(result, 3);
            });
        }

        // --- Prop: Color Eliminator ---
        else if (id === StageConfigManager.instance.propId.COLOR) {
            //window.firebaseSdkManager.event("Rainball_use", 1);

            StageGameLogic.checkEliminatePropSameColor(cc.v2(row, col), result => {
                self.doSameColorEli(result);
                handleEliminateResult(result, 4);
            });
        }

        // --- Normal bubble logic ---
        else {
            console.log("Normal logic ~~~~~~~~~~~~~~");

            StageGameLogic.checkEliminate(row, col, result => {
                if (result) {
                    self.doPaoPaoEliminate(result);
                    self.paopaoShake(row, col, paopaoData.from, result);
                    handleEliminateResult(result, 5);
                } else {
                    // Try check wolf tooth bullet around
                    StageGameLogic.checkCoordRoundHasWolfToothBullet(row, col, result2 => {
                        self.paopaoShake(row, col, paopaoData.from, result2);

                        if (result2) {
                            self.doPaoPaoEliminate(result2);
                            handleEliminateResult(result2, 6);
                        } else {
                            self.judeIsDropNewUnits();
                            callback && callback();
                        }
                    });
                }
            });
        }

        AudioMgr.instance.playEffect("yx_paopaopengzhuang.mp3");
    }
    
    doPaoPaoEliminate(t) {
        const self = this;
        let delay = 0;
        let completed = 0;
        let count = 1;

        t.eliList.forEach(item => {
            console.log("doPaoPaoEliminate obj", item);

            if (Array.isArray(item)) {
                self.doEliAni(t, item, delay, count, () => {
                    completed++;
                    if (completed === t.eliList.length) {
                        self.doPaoPaoDrop(t);
                        StageConfigManager.instance.add_sc_audio_limit;
                    }
                });

                delay += 3 / 34;
                if (count < 3) count++;
            } else {
                completed++;
                if (completed === t.eliList.length) self.doPaoPaoDrop(t);
                console.error("tag : " + tag);
                self.logError(t);
            }
        });
    }

    doEliAni(t, list, delay, count, callback) {
        const self = this;

        this.scheduleOnce(() => {
            let done = 0;

            list.forEach(pos => {
                const id = 100 * pos.x + pos.y;
                const node = self.node.getChildByName(String(id));

                if (node) {
                    self.checkTarget(node);
                    self.doRemoveIce(t, pos);

                    const paopao = node.getComponent("PaoPao");

                    if (paopao.isGift()) {
                        self._popBox = paopao.getId();
                        paopao.hide();
                        done++;
                        if (done === list.length && callback) callback();
                    } else {
                        paopao.eliminate(score => {
                            done++;
                            if (done === list.length && callback) callback();
                            self.culEliPaoPaoSc(count, score);
                        });
                    }
                } else {
                    done++;
                    if (done === list.length && callback) callback();
                }
            });

            if (1000 * cc.director.getDeltaTime() < 100) {
                AudioMgr.instance.playEffect("tx_xiaochu.mp3", false, 1);
            }
        }, delay);
    }

    doBombEli(t, e) {
        const self = this;

        Platform.instance.logEvent(
            Platform.instance.LogEventType.SelectContent,
            "关卡消耗炸弹道具",
            String(StageConfigManager.instance.getLevel())
        );

        const scoreList = [];
        let finished = 0;

        t.eliList.forEach(group => {
            group.forEach(pos => {
                const tag = 100 * pos.x + pos.y;
                const node = self.node.getChildByName(String(tag));

                if (node) {
                    self.checkTarget(node);
                    const paopao = node.getComponent("PaoPao");

                    if (paopao.isGift()) {
                        self._popBox = paopao.getId();
                    } else {
                        scoreList.push({ tag, uid: pos.unitId });
                    }

                    PrefabMgr.instance.loadPrefab("Effect/zhandan_ball_ef", prefab => {
                        if (!prefab) return;

                        const effect = cc.instantiate(prefab);
                        effect.parent = node;

                        const ball = effect.getChildByName("ball");
                        if (!ball) return;

                        const anim = ball.getComponent(cc.Animation);
                        if (anim) {
                            anim.on("finished", () => {
                                effect.destroy();
                                finished++;
                                if (finished === t.eliList.length) {
                                    PrefabMgr.instance.unloadPrefab("Effect/zhandan_ball_ef");
                                }
                                paopao.hide();
                            }, self);
                        }
                    });
                } else {
                    console.error("doBombEli tag:", tag);
                    self.logError(t);
                }
            });
        });

        PrefabMgr.instance.loadPrefab("Effect/zhandan_ef", prefab => {
            if (prefab) {
                const effect = cc.instantiate(prefab);
                effect.position = self.getPosByCoord(e.x, e.y);
                effect.parent = self.node;

                const bomb = effect.getChildByName("zhandan");
                if (!bomb) return;

                const anim = bomb.getComponent(cc.Animation);
                if (anim) {
                    anim.on("finished", () => {
                        effect.destroy();
                        PrefabMgr.instance.unloadPrefab("Effect/zhandan_ef");

                        scoreList.forEach(item => {
                            self.culEliPaoPaoSc(item.tag, item.uid);
                        });

                        self.doPaoPaoDrop(t);
                    }, self);
                } else {
                    self.doPaoPaoDrop(t);
                    console.error("doBombEli ani is null");
                    self.logError(t);
                }
            } else {
                self.doPaoPaoDrop(t);
                console.error("doBombEli effectPre is null");
                self.logError(t);
            }
        });

        const bg = this.getBackground();
        if (bg) {
            const anim = bg.getComponent(cc.Animation);
            if (anim) anim.play();
        }

        AudioMgr.instance.playEffect("daoju_zhadan.mp3");
    }

    doRowEli(t, e) {
        const self = this;

        Platform.instance.logEvent(
            Platform.instance.LogEventType.SelectContent,
            "关卡消耗横消道具",
            String(StageConfigManager.instance.getLevel())
        );

        const scoreList = [];

        t.eliList.forEach(group => {
            group.forEach(pos => {
                const tag = 100 * pos.x + pos.y;
                const node = self.node.getChildByName(String(tag));

                if (node) {
                    self.checkTarget(node);
                    const paopao = node.getComponent("PaoPao");

                    if (paopao.isGift()) {
                        self._popBox = paopao.getId();
                    } else {
                        scoreList.push({ tag, uid: pos.unitId });
                    }

                    paopao.scaleRm();
                }
            });
        });

        PrefabMgr.instance.loadPrefab("Effect/xiaoyihang_ef", prefab => {
            if (prefab) {
                const effect = cc.instantiate(prefab);
                effect.position = self.getPosByCoord(e.x, e.y);
                effect.parent = self.node;

                const animNode = effect.getChildByName("xiaoyihang");
                if (!animNode) return;

                const anim = animNode.getComponent(cc.Animation);
                if (anim) {
                    anim.on("finished", () => {
                        effect.destroy();
                        PrefabMgr.instance.unloadPrefab("Effect/xiaoyihang_ef");

                        scoreList.forEach(item => {
                            self.culEliPaoPaoSc(item.tag, item.uid);
                        });

                        self.doPaoPaoDrop(t);
                    }, self);
                } else {
                    self.doPaoPaoDrop(t);
                    console.error("doRowEli ani is null");
                    self.logError(t);
                }
            } else {
                self.doPaoPaoDrop(t);
                console.error("doRowEli effectpre load failed!");
                self.logError(t);
            }
        });

        AudioMgr.instance.playEffect("daoju_henshuxiao.mp3");
    }
    
    doSameColorEli(t) {
        const self = this;

        Platform.instance.logEvent(
            Platform.instance.LogEventType.SelectContent,
            "关卡消耗魔力球道具",
            String(StageConfigManager.instance.getLevel())
        );

        let delay = 0;
        let finished = 0;

        PrefabMgr.instance.loadPrefab("Effect/moliqiu_ef", prefab => {
            if (!prefab) return;

            t.eliList.forEach(group => {
                if (Array.isArray(group)) {
                    self.doPropSameColorEliAni(t, group, delay, prefab, () => {
                        finished++;
                        if (finished === t.eliList.length) {
                            PrefabMgr.instance.unloadPrefab("Effect/moliqiu_ef");
                            self.doPaoPaoDrop(t);
                        }
                    });
                    delay += 0.1;
                } else {
                    finished++;
                    if (finished === t.eliList.length) self.doPaoPaoDrop(t);
                    console.error("doSameColorEli tag:", tag);
                    self.logError(t);
                }
            });
        });
    }

    doPropSameColorEliAni(t, list, delay, prefab, callback) {
        const self = this;

        this.scheduleOnce(() => {
            let done = 0;

            list.forEach(pos => {
                const tag = 100 * pos.x + pos.y;
                console.log("tag:", tag);

                const node = self.node.getChildByName(String(tag));
                if (node) {
                    self.checkTarget(node);
                    self.doRemoveIce(t, pos);

                    const effect = cc.instantiate(prefab);
                    effect.parent = node;

                    const paopao = node.getComponent("PaoPao");
                    paopao.scaleMin();

                    const moliqiu = effect.getChildByName("moliqiu");
                    if (moliqiu) {
                        const anim = moliqiu.getComponent(cc.Animation);
                        if (anim) {
                            anim.on("finished", () => {
                                effect.destroy();

                                if (paopao.isGift()) {
                                    self._popBox = paopao.getId();
                                } else {
                                    self.culEliPaoPaoSc(tag, pos.unitId);
                                }

                                paopao.hide();
                                done++;
                                if (done === list.length && callback) callback();
                            }, self);
                        }
                    }
                } else {
                    done++;
                    if (done === list.length && callback) callback();
                }
            });

            if (1000 * cc.director.getDeltaTime() < 70) {
                AudioMgr.instance.playEffect("daoju_tongsexiao.mp3");
            }
        }, delay);
    }


    doArrowEli(t) {
        const self = this;

        Platform.instance.logEvent(
            Platform.instance.LogEventType.SelectContent,
            "关卡消耗激光道具",
            String(StageConfigManager.instance.getLevel())
        );

        const scoreList = [];

        t.eliList.forEach(group => {
            group.forEach(pos => {
                const tag = 100 * pos.x + pos.y;
                const node = self.node.getChildByName(String(tag));

                if (node) {
                    self.checkTarget(node);
                    const paopao = node.getComponent("PaoPao");

                    if (paopao.isGift()) {
                        self._popBox = paopao.getId();
                    } else {
                        scoreList.push({ tag, uid: pos.unitId });
                    }

                    paopao.scaleRm();
                }
            });
        });

        const paoTa = this.getPaoTa();
        if (paoTa) {
            paoTa.getComponent("StagePaoTa").emitJiGuang(() => {
                scoreList.forEach(item => {
                    self.culEliPaoPaoSc(item.tag, item.unitId);
                });
                self.doPaoPaoDrop(t);
            });
        } else {
            console.error("未获得炮塔实例");
            this.doPaoPaoDrop(t);
        }

        AudioMgr.instance.playEffect("daoju_henshuxiao.mp3");
    }

    getPaoTa() {
        const canvas = cc.find("Canvas");
        if (!canvas) return null;

        const stageLayer = canvas.getChildByName("stageGameLayer");
        if (!stageLayer) return null;

        const uiNode = stageLayer.getChildByName("ui");
        if (!uiNode) return null;

        return uiNode.getChildByName("paoTa") || null;
    }

    getBackground() {
        const t = this.node.parent;
        return t ? t.getChildByName("bg") : null
    }

    doRemoveIce(t, e) {
        const self = this;

        PrefabMgr.instance.loadPrefab("Effect/bingqiu_ef", prefab => {
            if (!prefab || !t || !t.deicingList) return;

            t.deicingList.forEach(item => {
                if (item.closeUnit.x === e.x && item.closeUnit.y === e.y) {
                    const tag = 100 * item.x + item.y;
                    const node = self.node.getChildByName(String(tag));

                    if (node && node.getComponent("PaoPao").isIceBullet()) {
                        const effect = cc.instantiate(prefab);
                        effect.parent = node;

                        const paopao = node.getComponent("PaoPao");
                        paopao.setId(item.change);
                        paopao.reset();
                        paopao.setTex(self._paopaoAltas.getSpriteFrame("paopao_" + item.change));

                        const iceNode = effect.getChildByName("bingqiu");
                        if (iceNode) {
                            const anim = iceNode.getComponent(cc.Animation);
                            if (anim) {
                                anim.on("finished", () => {
                                    effect.destroy();
                                }, self);
                            }
                        }

                        AudioMgr.instance.playEffect("audio_removeIce.mp3");
                    }
                }
            });
        });
    }

    doPaoPaoDrop(t, e = null) {
        const self = this;
        let finished = 0;

        t.dropList.forEach(pos => {
            const tag = 100 * pos.x + pos.y;
            const node = self.node.getChildByName(String(tag));

            if (node) {
                self.checkTarget(node);
                const paopao = node.getComponent("PaoPao");

                if (paopao.isGift()) {
                    self._popBox = paopao.getId();
                    paopao.hide();

                    finished++;
                    if (finished === t.dropList.length) {
                        self.judeIsDropNewUnits(t);
                    }
                } else {
                    self.doDropAni(node, () => {
                        finished++;
                        if (finished === t.dropList.length) {
                            self.judeIsDropNewUnits(t);
                        }
                    }, e);
                }
            } else {
                finished++;
                if (finished === t.dropList.length) {
                    self.judeIsDropNewUnits(t);
                }
            }
        });

        if (t.dropList.length === 0) {
            self.judeIsDropNewUnits(t);
        }

        if (!e) {
            self.culTotalScore(t);
        }

        console.timeEnd("代码段执行间隔时间");
    }


    doDropAni(node, callback, skipScore) {
        const self = this;
        let offsetLeft = -50;
        let offsetRight = 50;

        if (node.x - offsetLeft <= -cc.winSize.width / 2) {
            offsetLeft = 30;
            offsetRight = 100;
        } else if (node.x + offsetRight >= cc.winSize.width / 2) {
            offsetLeft = -100;
            offsetRight = -30;
        }

        const offset = StageConfigManager.instance.random(offsetLeft, offsetRight);
        const worldPos = this.zhantaiNode.parent.convertToWorldSpaceAR(this.zhantaiNode.position);
        const localPos = this.node.convertToNodeSpaceAR(worldPos);

        const randomY = 40 * Math.random() - 20;
        const targetPos = cc.v2(
            node.x + offset * StageConfigManager.instance.random(1, 3),
            localPos.y + 60 + randomY
        );

        const path = [
            cc.v2(node.x + offset, node.y + StageConfigManager.instance.random(50, 120)),
            cc.v2(node.x + 1.5 * offset, node.y - StageConfigManager.instance.random(10, 30)),
            targetPos
        ];

        node.runAction(
            cc.sequence(
                cc.bezierTo(0.1 * StageConfigManager.instance.random(5, 8), path),
                cc.callFunc(() => {
                    node.getComponent("PaoPao").eliminate(score => {
                        if (!skipScore) self.culCulPaoPaoSc(targetPos, score);
                        if (callback) callback();
                    });

                    if (1000 * cc.director.getDeltaTime() < 70) {
                        AudioMgr.instance.playEffect("audio_paopao_luodi.mp3");
                    }
                })
            )
        );
    }


    culEliPaoPaoSc(t, e) {
        const scNode = StageConfigManager.instance.getScNode();
        let score = StageConfigManager.instance.getNormalBulletEliSc();
        if (StageGameLogic.isSpecialBullet(e)) {
            score = StageConfigManager.instance.getSpecialBullectEliSc();
        }
        scNode.getComponent("BombScore").setText(String(score));
        scNode.position = this.getPos(String(t));
        scNode.parent = this.node;
        scNode.opacity = 255;
        scNode.scale = 0.8;
        scNode.runAction(
            cc.sequence(
                cc.scaleTo(1 / 15, 1.3),
                cc.scaleTo(0.3, 1),
                cc.spawn(
                    cc.fadeOut(4 / 15),
                    cc.moveBy(4 / 15, cc.v2(0, 15))
                ),
                cc.callFunc(() => {
                    StageConfigManager.instance.destroyScNode(scNode);
                })
            )
        );
    }

    culCulPaoPaoSc(t, e) {
        const pos = this.node.position.add(t);
        const scNode = StageConfigManager.instance.getScNode();
        let score = StageConfigManager.instance.getNormalBulletDropSc();
        if (StageGameLogic.isSpecialBullet(e)) {
            score = StageConfigManager.instance.getSpecailBulletDropSc();
        }
        scNode.getComponent("BombScore").setText(String(score));
        scNode.position = pos;
        scNode.parent = this.node.parent;
        scNode.opacity = 255;
        scNode.scale = 0.8;
        scNode.runAction(
            cc.sequence(
                cc.scaleTo(1 / 15, 1.3),
                cc.scaleTo(0.3, 1),
                cc.spawn(
                    cc.fadeOut(4 / 15),
                    cc.moveBy(4 / 15, cc.v2(0, 15))
                ),
                cc.callFunc(() => {
                    StageConfigManager.instance.destroyScNode(scNode);
                })
            )
        );
    }

    culTotalScore(t) {
        let totalScore = 0;

        if (t.eliList && t.eliList.length > 0) {
            for (let i = 0; i < t.eliList.length; i++) {
                for (let j = 0; j < t.eliList[i].length; j++) {
                    const unitId = t.eliList[i][j].unitId;
                    totalScore += StageGameLogic.isSpecialBullet(unitId)
                        ? StageConfigManager.instance.getSpecialBullectEliSc()
                        : StageConfigManager.instance.getNormalBulletEliSc();
                }
            }
        }

        if (t.dropList && t.dropList.length > 0) {
            for (let i = 0; i < t.dropList.length; i++) {
                const unitId = t.dropList[i].unitId;
                totalScore += StageGameLogic.isSpecialBullet(unitId)
                    ? StageConfigManager.instance.getSpecailBulletDropSc()
                    : StageConfigManager.instance.getNormalBulletDropSc();
            }
        }

        console.log("culTotalScore totalEli: " + totalScore);

        if (totalScore >= StageConfigManager.instance.stageRewardScDis.GOOD) {
            const event = new cc.Event.EventCustom(Events.SHOW_REWARD_TIPS);
            event.setUserData(totalScore);
            cc.director.dispatchEvent(event);
        }

        StageConfigManager.instance.addScore(totalScore);
    }
    
    judeIsDropNewUnits(t = null) {
        if (t) {
            this.culEliPaoPaoNum(t);
            this._isWin ? this.gameWin() : this.checkGameFailed();
        } else {
            this.checkGameFailed();
        }
    }

    checkGameFailed() {
        if (StageConfigManager.instance.judeFail()) {
            console.log("游戏失败！");
            StageConfigManager.instance.setGameOver(true);

            const event = new cc.Event.EventCustom(Events.OPEN_STAGE_GAME_FAILED);
            cc.director.dispatchEvent(event);
        } else {
            this.resetHeight(true);
        }
    }

    gameWin() {
        StageConfigManager.instance.setGameOver(true);
        this.stopPaoPaoShake();

        const map = StageConfigManager.instance.getMap();
        for (let row = StageConfigManager.instance.getRow() - 1; row >= 0; row--) {
            const count = StageConfigManager.instance.getPaoPaoCount(row);
            for (let col = 0; col < count; col++) {
                if (map[row][col] > 0) {
                    const bubble = this.getPaoPaoInstance(row, col);
                    this.doDropAni(bubble, () => {});
                }
            }
        }

        this.doHeziPaoPaoAni();
    }

    doHeziPaoPaoAni() {
        const closeEvent = new cc.Event.EventCustom(Events.CLOSE_BULLET_LAYER);
        cc.director.dispatchEvent(closeEvent);

        const paoTa = this.getPaoTa();
        if (paoTa) {
            paoTa.getComponent("StagePaoTa").emitHeZiLeftPaoPao(() => {
                console.log("doHeziPaoPaoAni");

                const winEffectEvent = new cc.Event.EventCustom(Events.PLAY_GAME_WIN_EFFECT);
                winEffectEvent.setUserData(() => {
                    console.log("胜利结算!");
                    const winEvent = new cc.Event.EventCustom(Events.OPEN_STAGE_GAME_WIN);
                    cc.director.dispatchEvent(winEvent);
                });

                cc.director.dispatchEvent(winEffectEvent);
            });
        } else {
            console.error("未获得炮塔实例");
        }
    }

    paopaoShake(x, y, fromPos, data) {
        console.log("执行泡泡晃动");
        this._shakePaoPaos = [];

        const shakeList = StageGameLogic.getShakePaoPaoes(x, y);
        console.log("data:", JSON.stringify(data));

        shakeList.forEach(unit => {
            let isEliminated = false;
            let isDropped = false;

            if (data) {
                for (let i = 0; i < data.eliList.length && !isEliminated; i++) {
                    isEliminated = _.find(data.eliList[i], t => t.x === unit.x && t.y === unit.y);
                }
                isDropped = _.find(data.dropList, t => t.x === unit.x && t.y === unit.y);
            }

            if (!isEliminated && !isDropped) {
                const unitPos = this.getPosByCoord(unit.x, unit.y);
                const originPos = (unit.x === x && unit.y === y) ? fromPos : this.getPosByCoord(x, y);

                if (unitPos && originPos) {
                    const offsetPos = this.getOffsetPos(unitPos, originPos, 5);
                    const paopao = this.getPaoPaoInstance(unit.x, unit.y);
                    if (paopao) {
                        this._shakePaoPaos.push(paopao);
                        this.doAction(paopao, 0.08, offsetPos, 5, unitPos, originPos, 1);
                    }
                } else {
                    console.error("paopaoShake unitPos:", JSON.stringify(unitPos));
                    console.error("paopaoShake originPos:", JSON.stringify(originPos));
                    console.error("unit:", JSON.stringify(unit));
                    console.error("from:", JSON.stringify(fromPos));
                }
            }
        });
    }

    doAction(node, duration, offset, radius, targetPos, originPos, count) {
        const self = this;
        const action = cc.sequence(
            cc.moveBy(duration, offset),
            cc.moveBy(duration, cc.v2(-1.2 * offset.x, -1.2 * offset.y)),
            cc.callFunc(function () {
                radius += 3;
                duration += 0.05;
                offset = self.getOffsetPos(targetPos, originPos, radius);
                if (++count <= 2)
                    self.doAction(node, duration, offset, radius, targetPos, originPos, count);
                else
                    node.runAction(cc.moveTo(duration, targetPos));
            })
        );

        if (node) {
            node.stopAllActions();
            node.runAction(action);
        }
    }

    getOffsetPos(targetPos, originPos, radius = 5) {
        const dx = targetPos.x - originPos.x;
        const dy = targetPos.y - originPos.y;
        const distance = targetPos.sub(originPos).mag();

        const paopaoDiameter = StageConfigManager.instance.paopaoDiamete;
        const r = distance > 2 * paopaoDiameter ? 0.8 * paopaoDiameter : distance;

        const s = distance / (distance + (paopaoDiameter / radius) * (paopaoDiameter / r));
        const offsetX = ((1 - s) * dx) / s;
        const offsetY = ((1 - s) * dy) / s;

        return cc.v2(offsetX, offsetY);
    }

    fuHuo() {
        StageConfigManager.instance.reLife();
        StageConfigManager.instance.setGameSave(true);

        let lastRow = StageConfigManager.instance.getRow() - 1;

        outer: for (let row = lastRow; row >= StageConfigManager.instance.relife_row; row--) {
            const count = StageConfigManager.instance.getPaoPaoCount(row);
            for (let col = 0; col < count; col++) {
                if (this.getPaoPaoInstance(row, col)) {
                    lastRow = row;
                    break outer;
                }
            }
        }

        for (let row = lastRow; row >= StageConfigManager.instance.relife_row; row--) {
            this.removeRow(row, lastRow - row);
        }
    }

    removeRow(row, delayIndex) {
        const self = this;
        this.scheduleOnce(() => {
            const count = StageConfigManager.instance.getPaoPaoCount(row);
            for (let i = 0; i < count; i++) {
                const paopao = self.getPaoPaoInstance(row, i);
                if (paopao) {
                    paopao.getComponent("PaoPao").eliminate(() => {
                        if (row === StageConfigManager.instance.relife_row) {
                            StageConfigManager.instance.setEliMutex(false);
                            StageGameLogic.checkDrop(result => {
                                if (result && result.dropList.length > 0) {
                                    self.doPaoPaoDrop(result, true);
                                }
                            });
                        }
                    });
                }
            }
            AudioMgr.instance.playEffect("yx_paopaopengzhuang.mp3");
        }, 0.18 * delayIndex);
    }

    restart() {
        const paoPaos = [];
        const rows = StageConfigManager.instance.getRow();

        for (let r = rows - 1; r >= 0; r--) {
            const count = StageConfigManager.instance.getPaoPaoCount(r);
            for (let i = 0; i < count; i++) {
                const node = this.getPaoPaoInstance(r, i);
                if (node) paoPaos.push(node);
            }
        }

        let done = 0;
        if (paoPaos.length > 0) {
            paoPaos.forEach(node => {
                node.getComponent("PaoPao").hide(() => {
                    if (++done === paoPaos.length) this.gameReset();
                });
            });
        } else {
            this.gameReset();
        }
    }

    gameReset() {
        StageConfigManager.instance.reset();
        this.initPaoPao();
        const evt = new cc.Event.EventCustom(Events.INIT_PAOTA);
        cc.director.dispatchEvent(evt);
    }

    showPropValidZone(propId, pos) {
        this.removeZoneIcons();
        console.log("showPropValidZone pos:", JSON.stringify(pos));

        if (!pos) return;
        const coord = this.pos2Coord(pos);
        console.log("showPropValidZone coord:", JSON.stringify(coord));

        const propTypes = StageConfigManager.instance.propId;
        let zone = null;

        switch (propId) {
            case propTypes.BOMB:
                PrefabMgr.instance.loadPrefab("Effect/zhandan_ef");
                PrefabMgr.instance.loadPrefab("Effect/zhandan_ball_ef");
                zone = StageGameLogic.getPropBombZone(coord);
                this.addRings(zone);
                break;

            case propTypes.COLOR:
                PrefabMgr.instance.loadPrefab("Effect/moliqiu_ef");
                StageGameLogic.getPropSameColorZone(coord, zones => this.addRings(zones));
                break;

            case propTypes.ARROW:
                PrefabMgr.instance.loadPrefab("Effect/jiguangpao_ef");
                zone = StageGameLogic.getPropArrowZone();
                this.addRings(zone);
                break;

            case propTypes.ROWELI:
                PrefabMgr.instance.loadPrefab("Effect/xiaoyihang_ef");
                zone = StageGameLogic.getPropEliRowZone(coord);
                this.addRings(zone);
                break;
        }
    }

    addRings(zones) {
        zones.forEach(zone => {
            const ring = StageConfigManager.instance.getRing();
            ring.position = this.getPosByCoord(zone.x, zone.y);
            ring.parent = this.node;
            this._zoneIcons.push(ring);
        });
    }

    removeZoneIcons() {
        if (!this._zoneIcons) {
            this._zoneIcons = [];
            return;
        }

        this._zoneIcons.forEach(icon => StageConfigManager.instance.destroyRing(icon));
        this._zoneIcons = [];
    }

    popBox() {
        if (this._popBox === 201) {
            const event = new cc.Event.EventCustom(Events.OPEN_GIFT_LAYER);
            cc.director.dispatchEvent(event);
        } else if (this._popBox === 202) {
            const event = new cc.Event.EventCustom(Events.OPEN_FU_BAG_LAYER);
            cc.director.dispatchEvent(event);
        }
        this._popBox = false;
    }

    judeAddCombo(data) {
        let total = 0;

        if (data?.eliList) {
            data.eliList.forEach(list => total += list.length);
        }

        if (data?.dropList) {
            total += data.dropList.length;
        }

        if (total >= 3) {
            StageConfigManager.instance.addComboCount();
        } else {
            StageConfigManager.instance.resetComboCount();
        }
    }

    playEli1Effect() {}
    playEli2Effect() {}
    playEli3Effect() {}
    playDropEffect() {}
    playCloseEffect() {}
    culEliPaoPaoNum(t) {
        if (!PaoPaoManager.instance.taskHasFinished(1)) {
            const e = t.eliList.length + t.dropList.length;
            PaoPaoManager.instance.changeTaskProgress(1, e)
        }
        let i = 0;

        t.eliList.forEach(function(t) {
            t.forEach(function(t) {
                if(StageGameLogic.isTargetBullet(t.unitId)) i++;
            })
        })

        t.dropList.forEach(function(t) {
            if(StageGameLogic.isTargetBullet(t.unitId)) i++;
        })

        return i;
    }

    resetHeight(t?: boolean) {
        const e = StageConfigManager.instance.getRow();
        const i = this.getPos(100 * (e - 1))!.y;
        const o = Math.abs(i) + StageConfigManager.instance.paopaoDiamete / 2;

        if (this.node.height !== o) {
            this.node.height = o;
            if (t) {
                const event = new cc.Event.EventCustom(Events.UPDATE_PAOPAOLAYER_POS);
                cc.director.dispatchEvent(event);
            }
        } else if (t) {
            StageConfigManager.instance.setEliMutex(false);
        }
    }

    stopPaoPaoShake() {
        this._shakePaoPaos.forEach(paopao => {
            if (!cc.isValid(paopao)) return;

            paopao.stopAllActions();
            const pos = this.getPos(paopao.name);

            if (pos) {
                paopao.position = pos;
            } else {
                console.error(`paopao.name: ${paopao.name}`);
            }
        });
    }

    getHeight(): number {
        return this.node.height;
    }

    checkTarget(t: cc.Node) {
        if (t) {
            const e = t.getComponent("PaoPao")!;
            if (e && e.isTargetBullet()) {
                const i = this.node.convertToWorldSpaceAR(t.position);
                const event = new cc.Event.EventCustom(Events.GET_TARGET);
                (event as any).setUserData(i);
                cc.director.dispatchEvent(event);
                e.removeTarget();
            }
        }
    }

    logError(t: any) {
        console.error("==>lastMap: " + JSON.stringify(StageConfigManager.instance.getLastMap()));
        console.error("###now map: " + JSON.stringify(StageConfigManager.instance.getMap()));
        console.error("$$$errorData:", t);
    }
}