import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { Events } from './Events';
import { PaoPaoManager } from './PaoPaoManager';
import { Platform } from './Platform';
import GameLogic from './GameLogic';
import * as _ from "lodash";

const { ccclass, property } = cc._decorator;

@ccclass
export default class PaoPaoLayer extends cc.Component {
    @property(cc.Node)
    public eli1Source: cc.Node | null = null;

    @property(cc.Node)
    public eli2Source: cc.Node | null = null;

    @property(cc.Node)
    public eli3Source: cc.Node | null = null;

    @property(cc.Node)
    public dropSource: cc.Node | null = null;

    @property(cc.Node)
    public closeSource: cc.Node | null = null;

    @property(cc.Animation)
    public lifeLineAni: cc.Animation | null = null;

    @property(cc.Node)
    public zhantaiNode: cc.Node | null = null;

    // internal fields
    private _paopaoAltas: any = null;
    private _shakePaoPaos: cc.Node[] = [];
    private _paopaoPos: { [key: string]: cc.Vec2 } = {};
    private dis: number = 10;
    private lifeLineFlag: boolean = false;
    private _popBox: any = false;
    private _popBoxTarget: cc.Vec2 | null = null;
    private _zoneIcons: cc.Node[] | null = null;

    // handlers for director events so they can be removed
    private _onFuHuoHandler: () => void;
    private _onRestartHandler: () => void;

    onLoad() {
        console.log("Paopao Y "+ this.node.position.y);
        // bind handlers so we can remove them on destroy
        this._onFuHuoHandler = () => { this.fuHuo(); };
        this._onRestartHandler = () => { this.restart(); };
        cc.director.on(Events.FU_HUO_SUCCESS, this._onFuHuoHandler, this);
        cc.director.on(Events.RESTART, this._onRestartHandler, this);
    }

    start() {
        console.log("Paopao Y "+ this.node.position.y);

        this.lifeLineFlag = false;
        if (PaoPaoManager.instance.judeDangerous() && !this.lifeLineFlag) {
            this.lifeLineAni && this.lifeLineAni.play && this.lifeLineAni.play("dh_fenggexian_01_ef");
            this.lifeLineFlag = true;
        }
    }

    onDestroy() {
        cc.director.off(Events.FU_HUO_SUCCESS, this._onFuHuoHandler, this);
        cc.director.off(Events.RESTART, this._onRestartHandler, this);
    }

    setPaoPaoAltas(atlas: any) {
        this._paopaoAltas = atlas;
        this.initPaoPao();
    }

    initPaoPao(t?: any) {
        PaoPaoManager.instance.setEliMutex(false);
        PaoPaoManager.instance.setGameSave(true);
        this._shakePaoPaos = [];
        this._paopaoPos = {};
        this.dis = 10;
        const map = PaoPaoManager.instance.getMap();
        const col = PaoPaoManager.instance.getCol();
        const row = PaoPaoManager.instance.getRow();
        for (let n = 0; n < row; n++) {
            for (let a = 0; a < col; a++) {
                const r = "" + (100 * n + a);
                this._paopaoPos[r] = cc.v2((a - (map[n].length - 1) / 2) * PaoPaoManager.instance.paopaoDiamete, (-n - 0.5) * PaoPaoManager.instance.paopaoDiamete + n * this.dis);
                if (n < map.length && a < map[n].length && map[n][a] > 0) {
                    this.createPaoPao(n, a, map, t);
                }
            }
        }
    }

    createPaoPao(t: number, e: number, map: any, o?: any) {
        const id = 100 * t + e;
        const a = PaoPaoManager.instance.getPaoPao();
        if (this.node.getChildByName("" + id)) {
            console.error("该位置已经有泡泡");
            this.node.getChildByName("" + id).destroy();
        }
        a.name = "" + id;
        a.position = this._paopaoPos[a.name];
        a.getComponent("PaoPao").setCoord(t, e);
        a.getComponent("PaoPao").setId(map[t][e]);
        a.getComponent("PaoPao").reset();
        a.getComponent("PaoPao").setTex(this._paopaoAltas.getSpriteFrame("paopao_" + map[t][e]));
        a.parent = this.node;
        if (o) a.getComponent("PaoPao").ef();
        return a;
    }

    getPos(t: string) {
        return this._paopaoPos[t];
    }

    getPosByCoord(t: number, e: number) {
        const i = 100 * t + e;
        return this._paopaoPos["" + i];
    }

    getPaoPaoInstance(t: number, e: number) {
        const i = 100 * t + e;
        return this.node.getChildByName("" + i);
    }

    pos2Coord(pt: cc.Vec2) {
        const res = { x: 255, y: 255 };
        const map = PaoPaoManager.instance.getMap();
        const col = PaoPaoManager.instance.getCol();
        const row = PaoPaoManager.instance.getRow();
        outer: for (let a = 0; a < row; a++) {
            for (let r = -1; r < col; r++) {
                const s = cc.v2((r - (map[a].length - 1) / 2) * PaoPaoManager.instance.paopaoDiamete, (-a - 0.5) * PaoPaoManager.instance.paopaoDiamete + a * this.dis);
                const rect = { x: s.x - PaoPaoManager.instance.paopaoDiamete / 2, y: s.y - PaoPaoManager.instance.paopaoDiamete / 2, width: PaoPaoManager.instance.paopaoDiamete, height: PaoPaoManager.instance.paopaoDiamete };
                if (pt.x >= rect.x && pt.x <= rect.x + rect.width && pt.y >= rect.y && pt.y <= rect.y + rect.height) {
                    res.x = a;
                    res.y = r;
                    break outer;
                }
            }
        }
        return res;
    }

    isNoValidPos(pt: cc.Vec2) {
        const e = this.pos2Coord(pt);
        const map = PaoPaoManager.instance.getMap();
        return e.y < 0 || (map[e.x] && e.y >= map[e.x].length) ? e : null;
    }

    isNoAcross(pt: cc.Vec2) {
        const e = this.isNoValidPos(pt);
        const map = PaoPaoManager.instance.getMap();
        const col = PaoPaoManager.instance.getCol();
        if (e) {
            if (e.y === -1 && 0 !== map[e.x][0]) {
                const n = 100 * e.x;
                const a = this.node.getChildByName("" + n);
                if (a) return a.getComponent("PaoPao").getCfg().leftBottom;
            } else if (e.y === col - 1 && 0 !== map[e.x][col - 2]) {
                const r = 100 * e.x + col - 2;
                const s = this.node.getChildByName("" + r);
                if (s) return s.getComponent("PaoPao").getCfg().rightBottom;
            }
        }
        return null;
    }

    createEmitPaoPao(t: any) {
        if (!t) return;
        PaoPaoManager.instance.useLongLineCount();
        PaoPaoManager.instance.setEliMutex(true);
        this._popBox = 0;
        this._popBoxTarget = null;

        if (t.paopaoId === PaoPaoManager.instance.propId.ARROW) {
            //firebaseSdkManager && firebaseSdkManager.event && firebaseSdkManager.event("Verticalrocket_use", 1);
            GameLogic.checkEliminatePropArrow((r: any) => {
                this.doArrowEli(r);
                this.judeAddCombo(r);
                this.culEliPaoPaoNum(r);
            });
        } else {
            const i = Math.floor(t.tag / 100);
            const n = t.tag % 100;
            PaoPaoManager.instance.insertMap(i, n, t.paopaoId);
            this.createPaoPao(i, n, PaoPaoManager.instance.getMap());
            if (t.paopaoId == PaoPaoManager.instance.propId.BOMB) {
                //firebaseSdkManager && firebaseSdkManager.event && firebaseSdkManager.event("Bomb_use", 1);
                GameLogic.checkEliminatePropBomb(cc.v2(i, n), (r: any) => {
                    this.doBombEli(r, cc.v2(i, n));
                    this.judeAddCombo(r);
                    this.culEliPaoPaoNum(r);
                });
            } else if (t.paopaoId == PaoPaoManager.instance.propId.ROWELI) {
                //firebaseSdkManager && firebaseSdkManager.event && firebaseSdkManager.event("Crossboardrocket_use", 1);
                const a = GameLogic.checkCoordUpRowHasGift(i, n);
                if (a) {
                    const r = this.getPaoPaoInstance(a.x, a.y);
                    if (r) {
                        this._popBox = r.getComponent("PaoPao").getId();
                        this._popBoxTarget = cc.v2(r.x, r.y);
                        r.getComponent("PaoPao").hide();
                    }
                }
                GameLogic.checkEliminatePropEliRow(cc.v2(i, n), (r: any) => {
                    this.doRowEli(r, cc.v2(i, n));
                    this.judeAddCombo(r);
                    this.culEliPaoPaoNum(r);
                });
            } else if (t.paopaoId == PaoPaoManager.instance.propId.COLOR) {
                //firebaseSdkManager && firebaseSdkManager.event && firebaseSdkManager.event("Rainball_use", 1);
                GameLogic.checkEliminatePropSameColor(cc.v2(i, n), (r: any) => {
                    this.doSameColorEli(r);
                    this.judeAddCombo(r);
                    this.culEliPaoPaoNum(r);
                });
            } else {
                GameLogic.checkEliminate(i, n, (o: any) => {
                    this.judeAddCombo(o);
                    if (o) {
                        this.doPaoPaoEliminate(o);
                        if (GameLogic.isUseStep()) {
                            PaoPaoManager.instance.useStep();
                            console.log("=========消除，消耗步数>>>>步数：", PaoPaoManager.instance.getStep());
                        } else {
                            console.log("=========消除，没有消耗步数>>>>步数：", PaoPaoManager.instance.getStep());
                        }
                        this.paopaoShake(i, n, t.from, o);
                        this.culEliPaoPaoNum(o);
                    } else {
                        PaoPaoManager.instance.useStep();
                        console.log("==========没有消除,消耗步数>>>>步数：", PaoPaoManager.instance.getStep());
                        GameLogic.checkCoordRoundHasGift(i, n, (o2: any) => {
                            if (o2) {
                                this.doPaoPaoEliminate(o2);
                                this.paopaoShake(i, n, t.from, o2);
                                this.culEliPaoPaoNum(o2);
                            } else {
                                GameLogic.checkCoordRoundHasWolfToothBullet(i, n, (o3: any) => {
                                    this.paopaoShake(i, n, t.from, o3);
                                    if (o3) {
                                        this.doPaoPaoEliminate(o3);
                                        this.culEliPaoPaoNum(o3);
                                    } else {
                                        this.judeIsDropNewUnits();
                                    }
                                });
                            }
                        });
                    }
                });
            }
        }
        AudioMgr.instance.playEffect("yx_paopaopengzhuang.mp3");
    }

    doPaoPaoEliminate(t: any) {
        const Audio = AudioMgr;
        let i = 0;
        let n = 0;
        let a = 0.5;
        let r = 1;
        t.eliList.forEach((s: any) => {
            const c = 100 * s.x + s.y;
            const l = this.node.getChildByName("" + c);
            if (l) {
                this.doEliAni(l, i, c, () => {
                    ++n === t.eliList.length && (Audio.instance.setVolume && Audio.instance.setVolume(1), this.doPaoPaoDrop(t), PaoPaoManager.instance.add_sc_audio_limit);
                }, a, r, t, s);
                i += 3 / 34;
                a += 0.5 / t.eliList.length;
                if (r < 3) r++;
            } else {
                ++n === t.eliList.length && this.doPaoPaoDrop(t);
                console.error("tag : " + c);
                this.logError(t);
            }
        });
    }

    doEliAni(t: cc.Node, e: number, i: any, n: (() => void) | null, a: number, r: number, s: any, c: any) {
        const Audio = AudioMgr;
        t.getComponent("PaoPao").scheduleOnce(() => {
            this.doRemoveIce(s, c);
            if (t.getComponent("PaoPao").isGift()) {
                this._popBox = t.getComponent("PaoPao").getId();
                this._popBoxTarget = cc.v2(t.x, t.y);
                t.getComponent("PaoPao").hide();
                n && n();
            } else {
                t.getComponent("PaoPao").eliminate(() => {
                    n && n();
                    this.culEliPaoPaoSc(i);
                });
            }
            if (1000 * cc.director.getDeltaTime() < 100) Audio.instance.playEffect && Audio.instance.playEffect("tx_xiaochu.mp3", false, 1);
        }, e);
    }

    doBombEli(t: any, e: cc.Vec2) {
        const Audio = AudioMgr;
        Platform.instance.logEvent && Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽消耗炸弹道具", "");
        const a: number[] = [];
        let rcount = 0;
        t.eliList.forEach((et: any) => {
            const o = 100 * et.x + et.y;
            const s = this.node.getChildByName("" + o);
            if (s) {
                if (s.getComponent("PaoPao").isGift()) {
                    this._popBox = s.getComponent("PaoPao").getId();
                    this._popBoxTarget = cc.v2(s.x, s.y);
                } else a.push(o);

                PrefabMgr.instance.loadPrefab("Effect/zhandan_ball_ef", (pref: any) => {
                    if (pref) {
                        const inst = cc.instantiate(pref);
                        inst.parent = s;
                        const ball = inst.getChildByName("ball");
                        if (ball) {
                            const ani = ball.getComponent(cc.Animation);
                            if (ani) {
                                ani.on("finished", () => {
                                    inst.destroy();
                                    ++rcount === t.eliList.length && cc.Prefab.unloadPrefab("Effect/zhandan_ball_ef");
                                    s.getComponent("PaoPao").hide();
                                }, this);
                            }
                        }
                    }
                });
            } else {
                console.error("doBombEli tag:" + o);
                this.logError(t);
            }
        });

        PrefabMgr.instance.loadPrefab("Effect/zhandan_ef", (pref: any) => {
            if (pref) {
                const rnode = cc.instantiate(pref);
                rnode.position = this.getPosByCoord(e.x, e.y);
                rnode.parent = this.node;
                const zhandan = rnode.getChildByName("zhandan");
                if (!zhandan) {
                    this.doPaoPaoDrop(t);
                    return;
                }
                const anim = zhandan.getComponent(cc.Animation);
                if (anim) {
                    anim.on("finished", () => {
                        rnode.destroy();
                        PrefabMgr.instance.unloadPrefab("Effect/zhandan_ef");
                        a.forEach((tt) => {
                            setTimeout(() => {
                                this.culEliPaoPaoSc(tt);
                            }, 250 * Math.random());
                        });
                        this.doPaoPaoDrop(t);
                    }, this);
                } else {
                    this.doPaoPaoDrop(t);
                    console.error("doBombEli ani is null");
                    this.logError(t);
                }
            } else {
                this.doPaoPaoDrop(t);
                console.error("doBombEli effectPre is null");
                this.logError(t);
            }
        });

        const bg = this.getBackground();
        if (bg) {
            const anim = bg.getComponent(cc.Animation);
            anim && anim.play();
        }
        Audio.instance.playEffect && Audio.instance.playEffect("daoju_zhadan.mp3");
    }

    doRowEli(t: any, e: cc.Vec2) {
        const Audio = AudioMgr;
        Platform.instance.logEvent && Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽消耗横消道具", "");
        const a: number[] = [];
        t.eliList.forEach((tt: any) => {
            const idx = 100 * tt.x + tt.y;
            const node = this.node.getChildByName("" + idx);
            if (node) {
                if (node.getComponent("PaoPao").isGift()) {
                    this._popBox = node.getComponent("PaoPao").getId();
                    this._popBoxTarget = cc.v2(node.x, node.y);
                } else a.push(idx);
                node.getComponent("PaoPao").scaleRm();
            }
        });

        PrefabMgr.instance.loadPrefab("Effect/xiaoyihang_ef", (pref: any) => {
            if (pref) {
                const inst = cc.instantiate(pref);
                inst.position = this.getPosByCoord(e.x, e.y);
                inst.parent = this.node;
                const effect = inst.getChildByName("xiaoyihang");
                if (!effect) {
                    this.doPaoPaoDrop(t);
                    return;
                }
                const anim = effect.getComponent(cc.Animation);
                if (anim) {
                    anim.on("finished", () => {
                        inst.destroy();
                        PrefabMgr.instance.unloadPrefab("Effect/xiaoyihang_ef");
                        a.forEach((p) => {
                            setTimeout(() => {
                                this.culEliPaoPaoSc(p);
                            }, 250 * Math.random());
                        });
                        this.doPaoPaoDrop(t);
                    }, this);
                } else {
                    this.doPaoPaoDrop(t);
                    console.error("doRowEli ani is null");
                    this.logError(t);
                }
            } else {
                this.doPaoPaoDrop(t);
                console.error("doRowEli effectpre load failed!");
                this.logError(t);
            }
        });

        Audio.instance.playEffect("daoju_henshuxiao.mp3");
    }

    doSameColorEli(t: any) {
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽消耗魔力球道具", "");
        let o = 0, n = 0;
        PrefabMgr.instance.loadPrefab("Effect/moliqiu_ef", (a: any) => {
            if (a) {
                t.eliList.forEach((r: any) => {
                    const s = 100 * r.x + r.y;
                    const c = this.node.getChildByName("" + s);
                    if (c) {
                        this.doPropSameColorEliAni(c, o, s, () => {
                            ++n === t.eliList.length && (cc.Prefab.unloadPrefab("Effect/moliqiu_ef"), this.doPaoPaoDrop(t));
                        }, a, t, r);
                        o += 0.08;
                    } else {
                        ++n === t.eliList.length && this.doPaoPaoDrop(t);
                        console.error("doSameColorEli tag:" + s);
                        this.logError(t);
                    }
                });
            }
        });
    }

    doPropSameColorEliAni(t: cc.Node, e: number, i: any, n: (() => void) | null, a: any, r: any, s: any) {
        const Audio = AudioMgr;
        t.getComponent("PaoPao").scheduleOnce(() => {
            this.doRemoveIce(r, s);
            const inst = cc.instantiate(a);
            inst.parent = t;
            t.getComponent("PaoPao").scaleMin();
            const l = inst.getChildByName("moliqiu");
            if (l) {
                const ani = l.getComponent(cc.Animation);
                ani && ani.on("finished", () => {
                    inst.destroy();
                    if (t.getComponent("PaoPao").isGift()) {
                        this._popBox = t.getComponent("PaoPao").getId();
                        this._popBoxTarget = cc.v2(t.x, t.y);
                    } else {
                        this.culEliPaoPaoSc(i);
                    }
                    t.getComponent("PaoPao").hide();
                    n && n();
                }, this);
            }
            if (1000 * cc.director.getDeltaTime() < 70) Audio.instance.playEffect && Audio.instance.playEffect("daoju_tongsexiao.mp3");
        }, e);
    }

    doArrowEli(t: any) {
        const Audio = AudioMgr;
        Platform.instance.logEvent && Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽消耗激光道具", "");
        const arr: number[] = [];
        t.eliList.forEach((it: any) => {
            const o = 100 * it.x + it.y;
            const n = this.node.getChildByName("" + o);
            if (n) {
                if (n.getComponent("PaoPao").isGift()) {
                    this._popBox = n.getComponent("PaoPao").getId();
                    this._popBoxTarget = cc.v2(n.x, n.y);
                } else arr.push(o);
                n.getComponent("PaoPao").scaleRm();
            }
        });
        const paota = this.getPaoTa();
        if (paota) {
            paota.getComponent("PaoTa").emitJiGuang(() => {
                arr.forEach((tidx) => {
                    setTimeout(() => {
                        this.culEliPaoPaoSc(tidx);
                    }, 250 * Math.random());
                });
                this.doPaoPaoDrop(t);
            });
        } else {
            console.error("未获得炮塔实例");
            this.doPaoPaoDrop(t);
        }
        Audio.instance.playEffect("daoju_henshuxiao.mp3");
    }

    getPaoTa() {
        const canvas = cc.find("Canvas");
        if (!canvas) return null;
        const gameLayer = canvas.getChildByName("gameLayer");
        if (!gameLayer) return null;
        const ui = gameLayer.getChildByName("ui");
        return (ui && ui.getChildByName("paoTa")) || null;
    }

    getBackground() {
        const p = this.node.parent;
        return p ? p.getChildByName("bg") : null;
    }

    culEliPaoPaoSc(t: any) {
        PrefabMgr.instance.loadPrefab("prefab/bombScore", (pref: any) => {
            if (pref) {
                const o = cc.instantiate(pref);
                o.getComponent("BombScore").setText("" + PaoPaoManager.instance.getEliPaoPaoScore());
                o.position = this.getPos("" + t);
                o.parent = this.node;
                cc.tween(o).delay(0.5).parallel(cc.tween().to(0.1, { opacity: 0 }), cc.tween().by(0.1, { position: cc.v2(0, 15) })).call(() => {
                    o.destroy();
                }).start();
            }
        });
        PaoPaoManager.instance.addScore(PaoPaoManager.instance.getEliPaoPaoScore());
    }

    doRemoveIce(t: any, e: any) {
        PrefabMgr.instance.loadPrefab("Effect/bingqiu_ef", (pref: any) => {
            if (pref && t && t.deicingList) {
                t.deicingList.forEach((it: any) => {
                    if (it.closeUnit.x === e.x && it.closeUnit.y === e.y) {
                        const a = 100 * it.x + it.y;
                        const r = this.node.getChildByName("" + a);
                        if (r && r.getComponent("PaoPao").isIceBullet()) {
                            const inst = cc.instantiate(pref);
                            inst.parent = r;
                            r.getComponent("PaoPao").setId(it.change);
                            r.getComponent("PaoPao").reset();
                            r.getComponent("PaoPao").setTex(this._paopaoAltas.getSpriteFrame("paopao_" + it.change));
                            const c = inst.getChildByName("bingqiu");
                            if (c) {
                                const anim = c.getComponent(cc.Animation);
                                anim && anim.on("finished", () => {
                                    inst.destroy();
                                }, this);
                            }
                            AudioMgr.instance.playEffect && AudioMgr.instance.playEffect("audio_removeIce.mp3");
                        }
                    }
                });
            }
        });
    }

    doPaoPaoDrop(t: any, e?: any) {
        let o = 0;
        t.dropList.forEach((nItem: any) => {
            const a = 100 * nItem.x + nItem.y;
            const r = this.node.getChildByName("" + a);
            if (r) {
                // add collider placeholder (v3 uses Physics system, here keep as marker)
                // r.addComponent(cc.CircleCollider);
                if (r.getComponent("PaoPao").isGift()) {
                    this._popBox = r.getComponent("PaoPao").getId();
                    this._popBoxTarget = cc.v2(r.x, r.y);
                    r.getComponent("PaoPao").hide();
                    ++o === t.dropList.length && this.judeIsDropNewUnits();
                } else {
                    let s = -50, c = 50;
                    // using cc.winSize for compatibility
                    if (r.x - s <= - (cc as any).winSize.width / 2) {
                        s = 30; c = 100;
                    } else if (r.x + c >= (cc as any).winSize.width / 2) {
                        s = -100; c = -30;
                    }
                    const l = PaoPaoManager.instance.random(s, c);
                    const u = 40 * Math.random() - 20;
                    const h = this.zhantaiNode!.parent.convertToWorldSpaceAR(this.zhantaiNode!.position);
                    const p = this.node.convertToNodeSpaceAR(h);
                    const d = cc.v2(r.x + l * PaoPaoManager.instance.random(1, 3), p.y + 60 + u);
                    const f = [cc.v2(r.x + l, r.y + PaoPaoManager.instance.random(50, 120)), cc.v2(r.x + 1.5 * l, r.y - PaoPaoManager.instance.random(10, 30)), d];
                    this.doDropAni(r, f, d, () => {
                        ++o === t.dropList.length && this.judeIsDropNewUnits();
                    }, e);
                }
            } else {
                ++o === t.dropList.length && this.judeIsDropNewUnits();
            }
        });
        if (0 === t.dropList.length) this.judeIsDropNewUnits();
        if (!e) this.culTotalScore(t);
    }

    doDropAni(t: cc.Node, bezierPoints: cc.Vec2[], target: cc.Vec2, callback?: () => void, a?: any) {
        const Audio = AudioMgr;
        // approximate bezier by moving to target
        const duration = 0.1 * PaoPaoManager.instance.random(5, 9);
        cc.tween(t).to(duration, { position: target }).call(() => {
            t.getComponent("PaoPao").eliminate(() => {
                callback && callback();
            });
            if (!a) this.culCulPaoPaoSc(target);
            if (1000 * cc.director.getDeltaTime() < 70) Audio.instance.playEffect && Audio.instance.playEffect("audio_paopao_luodi.mp3");
        }).start();
    }

    culCulPaoPaoSc(t: cc.Vec2) {
        PrefabMgr.instance.loadPrefab("prefab/bombScore", (pref: any) => {
            if (pref) {
                const o = cc.instantiate(pref);
                o.getComponent("BombScore").setText("" + PaoPaoManager.instance.getDropPaoPaoScore());
                o.position = t;
                o.parent = this.node;
                cc.tween(o).delay(0.5).parallel(cc.tween().to(0.1, { opacity: 0 }), cc.tween().by(0.1, { position: cc.v2(0, 15) })).call(() => {
                    o.destroy();
                }).start();
            }
        });
        PaoPaoManager.instance.addScore(PaoPaoManager.instance.getDropPaoPaoScore());
    }

    culTotalScore(t: any) {
        let e = 0;
        if (t.eliList && t.eliList.length > 0) {
            let i = t.eliList.length;
            for (let o = 0; o < t.eliList.length; o++) {
                if (GameLogic.isGift(t.eliList[o].unitId)) i--;
            }
            e += i * PaoPaoManager.instance.getEliPaoPaoScore();
        }
        if (t.dropList && t.dropList.length > 0) {
            let n = t.dropList.length;
            for (let a = 0; a < t.dropList.length; a++) {
                if (GameLogic.isGift(t.dropList[a].unitId)) n--;
            }
            e += n * PaoPaoManager.instance.getDropPaoPaoScore();
        }
        console.log("culTotalScore totalEli: " + e);
        if (e >= PaoPaoManager.instance.rewardScDis.GOOD) {
            const evt = new cc.Event.EventCustom(Events.SHOW_REWARD_TIPS);
            evt.setUserData(e);
            cc.director.dispatchEvent(evt);
        }
    }

    judeIsDropNewUnits() {
        const e = PaoPaoManager.instance.judeIsDrop();
        if (e > 0) {
            this.stopPaoPaoShake();
            this.scheduleOnce(() => {
                this.doDropNewUnitsAni(e);
            }, 0.1);
        } else {
            this.judeGameEnd();
        }
    }

    doDropNewUnitsAni(t: number) {
        const oNodes: cc.Node[] = [];
        const map = PaoPaoManager.instance.getMap();
        for (let n = PaoPaoManager.instance.getRow() - 1; n >= 0; n--) {
            const count = PaoPaoManager.instance.getPaoPaoCount(n);
            /*const result = map[n].filter(num => num !== 0);
            if(result.length == 1) {
                debugger
            }*/
            for (let r = 0; r < count; r++) {
                //if(map[n][r] > 0){
                const s = this.getPaoPaoInstance(n, r);
                if (s) {
                    const newName = 100 * (n + t) + r;
                    s.name = "" + newName;
                    s.getComponent("PaoPao").setCoord(n + t, r);
                    oNodes.push(s);
                }
               // }
            }
        }

        const l = this.getPos("0").y - this.getPos("" + 100 * t).y;
        for (let u = 0; u < t; u++) {
            const h = PaoPaoManager.instance.getPaoPaoCount(u);
            for (let p = 0; p < h; p++) {
                const d = this.createPaoPao(u, p, map);
                d.y += l;
                d.opacity = 0;
                oNodes.push(d);
            }
        }

        let f = 0;
        let self = this;
        oNodes.forEach(function(nNode) {
            nNode.stopAllActions();
            nNode.runAction(cc.sequence(cc.spawn(cc.fadeIn(.3), cc.moveTo(.3, self.getPos(nNode.name)).easing(cc.easeIn(.3))), cc.callFunc(function() {
                ++f === oNodes.length && self.judeGameEnd()
            })))
        })
    }

    judeGameEnd() {
        if (PaoPaoManager.instance.judeDead()) {
            console.log("judeGameEnd");
            PaoPaoManager.instance.setEliMutex(true);
            PaoPaoManager.instance.setGameSave(false);
            if (PaoPaoManager.instance.getCurrRelifeNum() > 0) {
                const evt = new cc.Event.EventCustom(Events.OPEN_FUHUO_LAYER);
                cc.director.dispatchEvent(evt);
            } else {
                const evt = new cc.Event.EventCustom(Events.OPEN_RESULT_LAYER);
                cc.director.dispatchEvent(evt);
            }
        } else {
            if (this._popBox) {
                this.popBox();
            } else if (PaoPaoManager.instance.judeDangerous()) {
                if (!this.lifeLineFlag) {
                    this.lifeLineAni && this.lifeLineAni.play && this.lifeLineAni.play("dh_fenggexian_01_ef");
                    this.lifeLineFlag = true;
                }
            } else {
                if (this.lifeLineFlag) {
                    this.lifeLineAni && this.lifeLineAni.play && this.lifeLineAni.play("dh_fenggexian_02_ef");
                    this.lifeLineFlag = false;
                }
                if (PaoPaoManager.instance.getComboCount() >= PaoPaoManager.instance.getMaxComboCount()) {
                    const ev = new cc.Event.EventCustom(Events.OPEN_GET_LONG_LINE_LAYER);
                    cc.director.dispatchEvent(ev);
                }
            }
            PaoPaoManager.instance.setEliMutex(false);
        }
    }

    stopPaoPaoShake() {
        this._shakePaoPaos.forEach((e) => {
            if (cc.isValid(e)) {
                // stop actions: kill tweens if needed, but set position directly
                // attempt to reset
                const pos = this.getPos(e.name);
                if (pos) e.position = pos;
                else console.error("paopao.name : " + e.name);
            }
        });
    }

    paopaoShake(t: number, e: number, i: any, o: any) {
        this._shakePaoPaos = [];
        GameLogic.getShakePaoPaoes(t, e).forEach((a: any) => {
            let r = false, s = false;
            if (o) {
                r = _.find(o.eliList, (x: any) => x.x === a.x && x.y === a.y);
                s = _.find(o.dropList, (x: any) => x.x === a.x && x.y === a.y);
            }
            if (!r && !s) {
                const c = this.getPosByCoord(a.x, a.y);
                const l = (a.x === t && a.y === e) ? i : this.getPosByCoord(t, e);
                if (c && l) {
                    const u = this.getOffsetPos(c, l, 5);
                    const h = this.getPaoPaoInstance(a.x, a.y);
                    this._shakePaoPaos.push(h);
                    this.doAction(h, 0.08, u, 5, c, l, 1);
                }
            }
        });
    }

    doAction(t: cc.Node, e: number, i: cc.Vec2, o: number, n: cc.Vec2, a: cc.Vec2, r: number) {
        if (!t) return;
        // emulate sequence: moveBy(e, i), moveBy(e, cc.v2(1.2 * -i.x,1.2 * -i.y)), callFunc -> recursion or moveTo final
        const firstTarget = cc.v2(t.position.x + i.x, t.position.y + i.y);
        const secondTarget = cc.v2(t.position.x + 1.2 * -i.x, t.position.y + 1.2 * -i.y);
        cc.tween(t).to(e, { position: firstTarget }).to(e, { position: secondTarget }).call(() => {
            o += 3;
            e += 0.05;
            i = this.getOffsetPos(n, a, o);
            ++r <= 2 ? this.doAction(t, e, i, o, n, a, r) : cc.tween(t).to(e, { position: n }).start();
        }).start();
    }

    getOffsetPos(t: cc.Vec2, e: cc.Vec2, i?: number) {
        i = i || 5;
        const o = t.x - e.x;
        const n = t.y - e.y;
        const a = cc.v2(t.x - e.x, t.y - e.y).mag();
        const r = a > 2 * PaoPaoManager.instance.paopaoDiamete ? 0.8 * PaoPaoManager.instance.paopaoDiamete : a;
        const s = a / (a + PaoPaoManager.instance.paopaoDiamete / i * (PaoPaoManager.instance.paopaoDiamete / r));
        const c = (1 - s) * o / s;
        const l = (1 - s) * n / s;
        return cc.v2(c, l);
    }

    fuHuo() {
        PaoPaoManager.instance.reLife();
        PaoPaoManager.instance.setGameSave(true);
        let t = PaoPaoManager.instance.getRow() - 1;
        outer: for (let e = PaoPaoManager.instance.getRow() - 1; e >= PaoPaoManager.instance.relife_row; e--) {
            for (let i = 0; i < PaoPaoManager.instance.getPaoPaoCount(e); i++) {
                if (this.getPaoPaoInstance(e, i)) {
                    t = e;
                    break outer;
                }
            }
        }
        for (let n = t; n >= PaoPaoManager.instance.relife_row; n--) {
            this.removeRow(n, t - n);
        }
    }

    removeRow(t: number, e: number) {
        const Audio = AudioMgr;
        this.scheduleOnce(() => {
            const count = PaoPaoManager.instance.getPaoPaoCount(t);
            for (let n = 0; n < count; n++) {
                const a = this.getPaoPaoInstance(t, n);
                if (a) {
                    a.getComponent("PaoPao").eliminate(() => {
                        if (t === PaoPaoManager.instance.relife_row) {
                            PaoPaoManager.instance.setEliMutex(false);
                            GameLogic.checkDrop((res: any) => {
                                if (res && res.dropList.length > 0) this.doPaoPaoDrop(res, true);
                            });
                        }
                    });
                }
            }
            Audio.instance.playEffect && Audio.instance.playEffect("yx_paopaopengzhuang.mp3");
        }, 0.18 * e);
    }

    restart() {
        let e = 0;
        const nodes: cc.Node[] = [];
        for (let o = PaoPaoManager.instance.getRow() - 1; o >= 0; o--) {
            const cnt = PaoPaoManager.instance.getPaoPaoCount(o);
            for (let a = 0; a < cnt; a++) {
                const r = this.getPaoPaoInstance(o, a);
                if (r) nodes.push(r);
            }
        }
        nodes.forEach((oNode) => {
            oNode.getComponent("PaoPao").rm(() => {
                if (++e === nodes.length) {
                    PaoPaoManager.instance.reset();
                    this.initPaoPao(true);
                    const ev = new cc.Event.EventCustom(Events.INIT_PAOTA);
                    cc.director.dispatchEvent(ev);
                }
            });
        });
    }

    showPropValidZone(t: any, e?: cc.Vec2) {
        this.removeZoneIcons();
        let coord;
        if (e) coord = this.pos2Coord(e);
        if (PaoPaoManager.instance.propId.BOMB === t) {
            PrefabMgr.instance.loadPrefab("Effect/zhandan_ef");
            PrefabMgr.instance.loadPrefab("Effect/zhandan_ball_ef");
            const n = GameLogic.getPropBombZone(coord);
            this.addRings(n);
        } else if (PaoPaoManager.instance.propId.COLOR === t) {
            PrefabMgr.instance.loadPrefab("Effect/moliqiu_ef");
            GameLogic.getPropSameColorZone(coord, (res: any) => {
                this.addRings(res);
            });
        } else if (PaoPaoManager.instance.propId.ARROW === t) {
            PrefabMgr.instance.loadPrefab("Effect/jiguangpao_ef");
            const n = GameLogic.getPropArrowZone();
            this.addRings(n);
        } else if (PaoPaoManager.instance.propId.ROWELI === t) {
            PrefabMgr.instance.loadPrefab("Effect/xiaoyihang_ef");
            const n = GameLogic.getPropEliRowZone(coord);
            this.addRings(n);
        }
    }

    addRings(t: any[]) {
        if (!this._zoneIcons) this._zoneIcons = [];
        t.forEach((tt) => {
            const i = PaoPaoManager.instance.getRing();
            i.position = this.getPosByCoord(tt.x, tt.y);
            i.parent = this.node;
            this._zoneIcons!.push(i);
        });
    }

    removeZoneIcons() {
        if (this._zoneIcons) {
            this._zoneIcons.forEach((t) => {
                PaoPaoManager.instance.destroyRing(t);
            });
            if (this._zoneIcons.length > 0) this._zoneIcons = new Array();
        } else this._zoneIcons = new Array();
    }

    popBox() {
        if (201 === this._popBox) {
            const t = new cc.Event.EventCustom(Events.OPEN_GIFT_LAYER);
            if (this._popBoxTarget) {
                const e = this.node.convertToWorldSpaceAR(this._popBoxTarget);
                t.setUserData(e);
            }
            cc.director.dispatchEvent(t);
            this._popBoxTarget;
        } else {
            this._popBox;
        }
        this._popBox = false;
    }

    judeAddCombo(t: any) {
        let e = 0;
        if (t && t.eliList) e += t.eliList.length;
        if (t && t.dropList) e += t.dropList.length;
        if (e >= 3) PaoPaoManager.instance.addComboCount(); else PaoPaoManager.instance.resetComboCount();
    }

    // stub methods for effects
    playEli1Effect() {}
    playEli2Effect() {}
    playEli3Effect() {}
    playDropEffect() {}
    playCloseEffect() {}

    culEliPaoPaoNum(t: any) {
        if (!PaoPaoManager.instance.taskHasFinished(1)) {
            const e = t.eliList.length + t.dropList.length;
            PaoPaoManager.instance.changeTaskProgress(1, e);
        }
    }

    logError(t: any) {
        console.error("==>lastMap: " + JSON.stringify(PaoPaoManager.instance.getLastMap()));
        console.error("###now map: " + JSON.stringify(PaoPaoManager.instance.getMap()));
        console.error("$$$errorData:", t);
    }
}