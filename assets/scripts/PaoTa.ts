
const { ccclass, property } = cc._decorator;
import { AudioMgr } from "./AudioMgr";
import { PaoPaoManager } from "./PaoPaoManager";
import { PrefabMgr } from "./PrefabMgr";
import GameLogic from "./GameLogic";
import { Events } from "./Events";
@ccclass
export class PaoTa extends cc.Component {
    @property(cc.Node)
    paoNode: cc.Node = null;

    @property(cc.Node)
    inner: cc.Node = null;

    @property(cc.Node)
    rotateOffsetNode: cc.Node = null;

    @property(cc.Node)
    heziPaoPaoNode: cc.Node = null;

    @property(cc.Node)
    heziPaoPao: cc.Node = null;

    @property(cc.Node)
    paopaoNode: cc.Node = null;

    @property(cc.Node)
    paoTaPaoPao: cc.Node = null;

    @property(cc.Node)
    pathPointBase: cc.Node = null;

    @property(cc.Label)
    stepLabel: cc.Label = null;

    @property(cc.Sprite)
    change_guide_sp: cc.Sprite = null;

    @property(cc.Node)
    motionStreakNode: cc.Node = null;

    @property(cc.Button)
    changeLockBtn: cc.Button = null;

    private _paopaoAltas: cc.SpriteAtlas = null;
    private _status: string = "normal";
    private _pathPointCount: number = 200;
    private _schedule: any = null;
    private _moveTime: number = 0.35;
    private _fps: number = 60;
    private _emitValid: boolean = false;
    private _idx: number = 0;
    private _emitCfg: any = null;
    private _savePropPaoPao: number = null;

    private paopaoRadius: number = 0;
    private pointRadius: number = 0;
    private paopaoSpeed: number = 0;
    private shortMaxPoint: number = 0;
    private curShortPointNum: number = 0;
    private spPathPoint: cc.Node[] = [];
    private arrowPathPoint: cc.Vec2[] = [];
    private spPathPointPosArr: cc.Vec2[] = [];
    private offsetLeftTop: cc.Vec2 = null;
    private offsetRightTop: cc.Vec2 = null;
    private offsetPathBase: cc.Vec2 = null;
    private distance: number = 0;
    private offsetV2: cc.Vec2 = null;
    private _paopaoPath: any[] = [];

    onLoad() {
        const t = this;
        cc.director.on(Events.INIT_PAOTA, () => {
            t.init();
        }, this);
        cc.director.on(Events.OPEN_CHANGE_GUIDE, () => {
            t.showChangeGuide();
        }, this);
        cc.director.on(Events.CLOSE_CHANGE_GUIDE, () => {
            t.hideChangeGuide();
        }, this);
        cc.director.on(Events.UNLOCK_CHANGE, () => {
            t.success();
        }, this);
    }

    onDestroy() {
        cc.director.targetOff(this);
    }

    start() {
        this.paopaoRadius = PaoPaoManager.instance.paopaoDiamete / 2;
        this.pointRadius = 10;
        this.paopaoSpeed = 3000;
        this.shortMaxPoint = 3;
        this.curShortPointNum = 0;
        this.spPathPoint = new Array();
        this.arrowPathPoint = new Array();
        this._status = "normal";
        this._pathPointCount = 200;
        this.createPahtPoints();
        this._schedule = null;
        this._moveTime = 0.35;
        this._fps = 60;
        PaoPaoManager.instance.changeHasUnLock() && this.unLockChange();
    }

    touchBegin(t: cc.Event.EventTouch) {
        if (this._status === "normal") {
            this.rotate(t);
        }
    }

    touchMove(t: cc.Event.EventTouch) {
        if (this._status === "normal") {
            this.rotate(t);
        }
    }

    touchEnd() {
        this.stopSchedule();
        if (this._emitValid) {
            this.clearPoint();
            this.hideNoValidPathPoint();
            this.emitPaoPao();
        } else {
            this.cancel();
        }
    }

    touchCancel() {
        this.stopSchedule();
        if (this._emitValid) {
            this.clearPoint();
            this.hideNoValidPathPoint();
            this.emitPaoPao();
        } else {
            this.cancel();
        }
    }

    rotate(t: cc.Vec2) {
        
        const e = this.rotateOffsetNode.convertToNodeSpaceAR(t);
        let i = Math.acos(Math.abs(e.y) / e.mag());
        let o = this.radiansToAngel(i);
        
        if (e.x < 0) {
            o *= -1;
        }
        
        if (Math.abs(o) > 70 || e.y < 0) {
            this.cancel();
        } else {
            this.setRotation(o);
            if (e.x > 0) {
                i *= -1;
            }
            this.offsetPathBase = this.pathPointBase.position.rotate(i);
            this.changePath(o);
        }
    }

    setRotation(t: number) {
        this.paoNode && this.paoNode.setRotation(t);
        this.inner && this.inner.setRotation(t);
        this.pathPointBase && this.pathPointBase.setRotation(-t);
        this.paopaoNode && this.paopaoNode.setRotation(-t);
    }

    changePath(angle: number) {
        // --- 1. Initialization ---
        this.clearPoint();
        this.stopSchedule();
        this._emitValid = true;
        this.clearPaoPaoPath();

        // --- 2. Determine top-left and top-right positions ---
        if (!this.offsetLeftTop) {
            let topY = cc.winSize.height;
            const paoPaoLayer = this.getPaoPaoLayer();

            if (paoPaoLayer) {
                // Calculate real Y position (center of screen + layer offset)
                topY = cc.winSize.height / 2 + paoPaoLayer.y;
            }

            // Convert screen coordinates to local node space
            this.offsetLeftTop = this.rotateOffsetNode.convertToNodeSpaceAR(cc.v2(0, topY));
            this.offsetRightTop = this.rotateOffsetNode.convertToNodeSpaceAR(cc.v2(cc.winSize.width, topY));
        }

        // --- 3. Calculate movement direction and step vector ---
        const baseOffset = this.offsetPathBase;
        this.distance = 40;

        const radians = this.angelToRadians(angle);
        let stepX = this.distance * Math.sin(radians);
        let stepY = this.distance * Math.cos(radians);

        // --- 4. Initialize offset vector ---
        this.offsetV2 = cc.v2(0, 0);
        if (this.spPathPoint[0] && this.spPathPointPosArr.length > 0) {
            const dist = this.spPathPoint[0].position.sub(this.spPathPointPosArr[0]).mag();
            this.offsetV2 = cc.v2(dist * Math.sin(radians), dist * Math.cos(radians));
        }

        // --- 5. Start drawing the path ---
        let curX = 0;
        let curY = 0;
        let lastX = curX;
        let lastY = curY;

        this.drawPoint(curX, curY);

        // --- 6. Iterate through each path point ---
        for (let i = 1; i < this._pathPointCount; i++) {
            curX += stepX;
            curY += stepY;
            if (this.isCanCrossPaoPao()) {
                // Can pass through bubbles
                this.pushPropCheckPoint(cc.v2(lastX + stepX / 2, lastY + stepY / 2));
                this.pushPropCheckPoint(cc.v2(curX, curY));

                const withinTopZone =
                    curY + baseOffset.y < this.offsetLeftTop.y &&
                    curX + baseOffset.x >= this.offsetLeftTop.x + 0.8 * this.distance &&
                    curX + baseOffset.x <= this.offsetRightTop.x - 0.8 * this.distance;

                if (!withinTopZone) {
                    this.signPropZone();
                    break;
                }

                this.drawPoint(curX, curY);
            } else {
                // --- Handle collision with bubbles or boundaries ---
                const hitBubble = this.checkPaoPaoAndPathPoint(curX, curY);
                const noAcrossPoint = this.isNoAcross(cc.v2(curX, curY));

                // If hit the top edge or a bubble
                if (curY + baseOffset.y >= this.offsetLeftTop.y || hitBubble) {
                    if (curY + baseOffset.y >= this.offsetLeftTop.y) {
                        const layPos = this.seekPosLayPaoPao(cc.v2(lastX, lastY));
                        if (layPos) {
                            this.pushPaoPaoPath(cc.v2(lastX, lastY));
                            this.pushPaoPaoPath(layPos);
                            this.signPropZone(layPos);
                        }
                    } else {
                        const endPos = this.getEndPos(hitBubble, cc.v2(lastX, lastY));
                        if (endPos) {
                            this.pushPaoPaoPath(cc.v2(lastX, lastY));
                            this.pushPaoPaoPath(endPos);
                            this.signPropZone(endPos);
                        }
                    }
                    break;
                }

                // If hit a no-cross zone
                if (noAcrossPoint) {
                    this.pushPaoPaoPath(cc.v2(lastX, lastY));
                    this.pushPaoPaoPath(noAcrossPoint);
                    this.signPropZone(noAcrossPoint);
                    break;
                }

                // --- Handle wall bounce (reflect when hitting side boundaries) ---
                const withinBounds =
                    curX + baseOffset.x >= this.offsetLeftTop.x + 0.8 * this.distance &&
                    curX + baseOffset.x <= this.offsetRightTop.x - 0.8 * this.distance;

                if (withinBounds) {
                    // Safe area
                    if (this.curShortPointNum > 0) this.curShortPointNum++;
                    if (this.curShortPointNum <= this.shortMaxPoint) {
                        this.drawPoint(curX, curY);
                    }
                } else {
                    // Out of bounds → reflect horizontally
                    this.offsetV2 = cc.v2(-this.offsetV2.x, this.offsetV2.y);
                    if (
                        PaoPaoManager.instance.getPointPathStyle() !== PaoPaoManager.instance.PathPointStyle.SHORT ||
                        !this._savePropPaoPao
                    ) {
                        this.curShortPointNum++;
                    }
                    if (this.curShortPointNum <= this.shortMaxPoint) {
                        this.drawPoint(curX, curY);
                    }

                    stepX *= -1;
                    this.pushPaoPaoPath(cc.v2(lastX, lastY));
                }
            }

            lastX = curX;
            lastY = curY;
        }

        // --- 7. Finish up ---
        this.hideNoValidPathPoint();
        this._schedule = this.schedule(this.updatePoint, 1 / this._fps);
    }


    stopSchedule() {
        if (this._schedule) {
            this.unschedule(this.updatePoint);
            this._schedule = null;
        }
    }

    createPahtPoints() {
        for (let t = 0; t < this._pathPointCount; t++) {
            this.spPathPoint[t] = PaoPaoManager.instance.getPathPoint();
            this.spPathPoint[t].active = false;
            this.spPathPoint[t].parent = this.pathPointBase;
        }
        this.spPathPointPosArr = new Array();
    }

    drawPoint(t: number, e: number) {
        this.getAltas();
        let i = this.getPreEmitPaoPaoIdx();
        let o = "point_";
        let n = PaoPaoManager.instance.getPointPathStyle() === PaoPaoManager.instance.PathPointStyle.SHORT ? "" : "blod_";
        let a = i;
        
        if (i >= PaoPaoManager.instance.propId.BOMB) {
            n = "blod_";
            a = (this._idx + 1) % 6 === 0 ? 6 : (this._idx + 1) % 6;
        }
        
        o += n;
        o += a;
        
        if (this.spPathPoint[this._idx]) {
            const r = this.spPathPoint[this._idx];
            r.opacity = 255;
            r.active = true;
            r.position = cc.v2(t, e).add(this.offsetV2);
            r.getComponent("Path").setTex(this._paopaoAltas.getSpriteFrame(o));
        } else {
            const s = PaoPaoManager.instance.getPathPoint();
            s.position = cc.v2(t, e).add(this.offsetV2);
            s.opacity = 255;
            s.parent = this.pathPointBase;
            s.getComponent("Path").setTex(this._paopaoAltas.getSpriteFrame(o));
            this.spPathPoint[this._idx] = s;
        }
        
        this.spPathPointPosArr[this._idx] = cc.v2(t, e);
        this._idx++;
    }

    movePoint() {
        const t = this;
        let e = 0;
        
        for (let i = 0; i < this._idx; i++) {
            const o = this.spPathPoint[i];
            if (o) {
                o.stopAllActions();
                if (i === this._idx - 1) {
                    o.runAction(cc.sequence(
                        cc.fadeOut(0.4),
                        cc.callFunc(() => {
                            o.position = cc.v2(0, 0);
                            if (++e === this._idx) {
                                this.reSortPoint();
                            }
                        })
                    ));
                } else {
                    o.runAction(cc.sequence(
                        cc.moveTo(0.4, this.spPathPointPosArr[i + 1]),
                        cc.callFunc(() => {
                            if (++e === this._idx) {
                                this.reSortPoint();
                            }
                        }, this, i + 1)
                    ));
                }
            }
        }
    }

    reSortPoint() {
        if (this._idx > 0) {
            const t = this.spPathPoint[this._idx - 1];
            t.opacity = 255;
            
            for (let e = this._idx - 1; e >= 0; e--) {
                this.spPathPoint[e] = e === 0 ? t : this.spPathPoint[e - 1];
            }
        }
    }

    updatePoint() {
        let t = true;
        
        for (let e = 0; e < this._idx; e++) {
            const i = this.spPathPoint[e];
            if (i) {
                if (e !== this._idx - 1) {
                    const o = this.spPathPointPosArr[e + 1].sub(this.spPathPointPosArr[e]);
                    const n = o.x / (this._moveTime * this._fps);
                    const a = o.y / (this._moveTime * this._fps);
                    
                    i.x += n;
                    i.y += a;
                    
                    if (t && i.y < this.spPathPointPosArr[e + 1].y) {
                        t = false;
                    }
                } else {
                    i.opacity = i.opacity - 255 / (this._moveTime * this._fps) > 0 ? i.opacity - 255 / (this._moveTime * this._fps) : 0;
                    i.position = cc.v2(0, 0);
                }
            }
        }
        
        if (t) {
            this.reSortPoint();
        }
    }

    hideNoValidPathPoint() {
        if (this._idx < this.spPathPoint.length) {
            for (let t = this._idx; t < this.spPathPoint.length; t++) {
                if (this.spPathPoint[t].active) {
                    this.spPathPoint[t].active = false;
                    this.spPathPoint[t].stopAllActions();
                }
            }
            
            if (this.offsetV2 && !this.offsetV2.equals(cc.v2(0, 0)) && this._idx - 1 >= 0) {
                this.spPathPoint[this._idx - 1].opacity = 0;
            }
            
            if (this._idx === 0) {
                this.spPathPointPosArr = new Array();
            }
        }
    }

    clearPoint() {
        this.spPathPoint.forEach(t => {
            t.active = false;
        });
        
        this.arrowPathPoint = new Array();
        this._emitValid = false;
        this._idx = 0;
        this.curShortPointNum = 0;
        
        const t = this.getPaoPaoLayer();
        if (t) {
            t.getComponent("PaoPaoLayer").removeZoneIcons();
        }
    }

    clearPaoPaoPath() {
        this._paopaoPath = new Array();
    }

    pushPaoPaoPath(t: cc.Vec2) {
        if (!this._paopaoPath) {
            this.clearPaoPaoPath();
        }
        
        let e: cc.Vec2;
        e = this._paopaoPath.length === 0 ? cc.v2(0, 0) : this._paopaoPath[this._paopaoPath.length - 1].to;
        
        const i = this.pathPointBase.convertToWorldSpaceAR(t);
        const o = {
            from: e,
            to: this.paopaoNode.convertToNodeSpaceAR(i)
        };
        
        this._paopaoPath.push(o);
    }

    cancel() {
        this.clearPoint();
        this.hideNoValidPathPoint();
    }

    angelToRadians(t: number): number {
        return t * Math.PI / 180;
    }

    radiansToAngel(t: number): number {
        return 180 * t / Math.PI;
    }

    checkPaoPaoAndPathPoint(t: number, e: number): cc.Node {
        const i = this.getPaoPaoLayer();
        if (!i) return null;
        
        const o = this.pathPoint2PaoPaoPos(cc.v2(t, e));
        const n = PaoPaoManager.instance.getMap();
        const a = PaoPaoManager.instance.getCol();
        const r = PaoPaoManager.instance.getRow();
        let s: cc.Node = null;
        
        outer: for (let c = 0; c < r; c++) {
            for (let l = 0; l < a; l++) {
                if (c < n.length && l < n[c].length && n[c][l] > 0) {
                    const u = "" + (100 * c + l);
                    const h = i.getChildByName(u);
                    if (h && o.sub(h.position).mag() <= this.paopaoRadius + this.pointRadius) {
                        s = h;
                        break outer;
                    }
                }
            }
        }
        
        return s;
    }

    getAllAcrossPaoPao(): any[] {
        const t = this;
        const e: any[] = [];
        const i = this.getPaoPaoLayer();
        if (!i) return null;
        
        const o = PaoPaoManager.instance.getMap();
        
        this.arrowPathPoint.forEach(n => {
            const a = t.pathPoint2PaoPaoPos(n);
            const r = i.getComponent("PaoPaoLayer").pos2Coord(a);
            
            if (r && r.x < PaoPaoManager.instance.getRow()) {
                t.pushUnit(e, r, o);
                const s = PaoPaoManager.instance.getPaoPaoCount(r.x);
                
                if (r.y - 1 >= 0) {
                    const c = i.getComponent("PaoPaoLayer").getPosByCoord(r.x, r.y - 1);
                    if (a.sub(c).mag() <= t.paopaoRadius + t.pointRadius) {
                        t.pushUnit(e, cc.v2(r.x, r.y - 1), o);
                    }
                }
                
                if (r.y + 1 < s) {
                    const l = i.getComponent("PaoPaoLayer").getPosByCoord(r.x, r.y + 1);
                    if (a.sub(l).mag() <= t.paopaoRadius + t.pointRadius) {
                        t.pushUnit(e, cc.v2(r.x, r.y + 1), o);
                    }
                }
            }
        });
        
        return e;
    }

    pushUnit(t: any[], e: cc.Vec2, i: number[][]) {
        const found = t.find(unit => unit.x === e.x && unit.y === e.y);
        if (!found && i[e.x][e.y] > 0 && !GameLogic.isWolfToothBullet(i[e.x][e.y])) {
            t.push({
                x: e.x,
                y: e.y,
                unitId: i[e.x][e.y]
            });
        }
    }

    isNoAcross(t: cc.Vec2): cc.Vec2 {
        const e = this.getPaoPaoLayer();
        if (!e) return null;
        
        const i = this.pathPoint2PaoPaoPos(t);
        const o = e.getComponent("PaoPaoLayer").isNoAcross(i);
        
        if (o) {
            const n = 100 * o.x + o.y;
            this.setEmitPaoPaoCfg({ tag: n });
            const a = e.getComponent("PaoPaoLayer").getPos("" + n);
            return this.paopaoPos2PathPoint(a);
        }
        
        return null;
    }

    seekPosLayPaoPao(t: cc.Vec2): cc.Vec2 {
        const e = PaoPaoManager.instance.getMap();
        if (e.length <= 0) {
            console.error("map is error: map =>" + JSON.stringify(e));
        }
        
        let i: cc.Vec2 = null;
        let o = 0;
        let n = 200;
        
        for (let a = 0; a < e[0].length; a++) {
            const r = this.getPaoPaoLayer();
            if (r) {
                const s = r.getComponent("PaoPaoLayer").getPos("" + a);
                const c = this.paopaoPos2PathPoint(s);
                
                if (c.sub(t).mag() < n && e[0][a] === 0) {
                    n = c.sub(t).mag();
                    o = a;
                    i = c;
                }
            }
        }
        
        this.setEmitPaoPaoCfg({ tag: o });
        return i;
    }

    getEndPos(t: cc.Node, e: cc.Vec2): cc.Vec2 {
        const worldE = this.pathPoint2PaoPaoPos(e);
        const i = worldE.sub(t.position);
        const o = this.getAngle(cc.v2(0, 1), i);
        const n = t.getComponent("PaoPao").getCfg();
        
        if (o >= 0 && o < 60) {
            return this.isValidCfg(n, "leftTop");
        } else if (o >= 60 && o < 120) {
            return this.isValidCfg(n, "left");
        } else if (o >= 120 && o < 180) {
            return this.isValidCfg(n, "leftBottom");
        } else if (o < 0 && o >= -60) {
            return this.isValidCfg(n, "rightTop");
        } else if (o < -60 && o >= -120) {
            return this.isValidCfg(n, "right");
        } else {
            return this.isValidCfg(n, "rightBottom");
        }
    }

    isValidCfg(t: any, e: string): cc.Vec2 {
        const i = ["right", "rightBottom", "leftBottom", "left", "leftTop", "rightTop"];
        let o = t[e];
        const n = PaoPaoManager.instance.getMap();
        
        if (!o || n[o.x][o.y] !== 0) {
            for (let a = 0; a < i.length; a++) {
                if (i[a] === e) {
                    let r = a + 1 >= i.length ? a + 1 - i.length : a + 1;
                    let s = t[i[r]];
                    if (s && n[s.x][s.y] === 0) {
                        o = s;
                    }
                    if (!o) {
                        s = t[i[r = a - 1 < 0 ? a - 1 + i.length : a - 1]];
                        if (s && n[s.x][s.y] === 0) {
                            o = s;
                        }
                    }
                    break;
                }
            }
        }
        
        const c = this.getPaoPaoLayer();
        if (!c) return null;
        
        if (!o) {
            o = { x: t.coord.x + 2, y: t.coord.y };
            console.error("cfg : " + JSON.stringify(t) + " ,place: " + e + " ,找不到有效点");
        }
        
        const l = 100 * o.x + o.y;
        this.setEmitPaoPaoCfg({ tag: l });
        const u = c.getComponent("PaoPaoLayer").getPos("" + l);
        return this.paopaoPos2PathPoint(u);
    }

    getAngle(t: cc.Vec2, e: cc.Vec2): number {
        const i = t.x * e.y - e.x * t.y;
        const o = t.x * e.x + t.y * e.y;
        return this.radiansToAngel(Math.atan2(i, o));
    }

    getPaoPaoLayer(): cc.Node {
        const t = cc.find("Canvas");
        if (!t) return null;
        const e = t.getChildByName("gameLayer");
        return e && e.getChildByName("paopaoLayer") || null;
    }

    getUiLayer(): cc.Node {
        const t = cc.find("Canvas");
        if (!t) return null;
        const e = t.getChildByName("gameLayer");
        return e && e.getChildByName("ui") || null;
    }

    pathPoint2PaoPaoPos(t: cc.Vec2): cc.Vec2 {
        const e = this.pathPointBase.convertToWorldSpaceAR(t);
        const i = this.getPaoPaoLayer();
        return i ? i.convertToNodeSpaceAR(e) : null;
    }

    paopaoPos2PathPoint(t: cc.Vec2): cc.Vec2 {
        const e = this.getPaoPaoLayer();
        if (!e) return null;
        const i = e.convertToWorldSpaceAR(t);
        return this.pathPointBase.convertToNodeSpaceAR(i);
    }

    paoTaPaoPaoPos2PaopaoPos(t: cc.Vec2): cc.Vec2 {
        const e = this.paopaoNode.convertToWorldSpaceAR(t);
        const i = this.getPaoPaoLayer();
        return i ? i.convertToNodeSpaceAR(e) : null;
    }

    setPaoPaoAltas(t: cc.SpriteAtlas) {
        this._paopaoAltas = t;
        this.init();
    }

    getAltas() {
        if (!this._paopaoAltas) {
            const t = cc.find("Canvas");
            if (!t) return;
            const e = t.getChildByName("gameLayer");
            if (!e) return;
            this._paopaoAltas = e.getComponent("GameLayer").paopaoAltas;
        }
    }

    init() {
        this._savePropPaoPao = null;
        this.setRotation(0);
        this.initPaoTaPaoPaoes();
    }

    initPaoTaPaoPaoes() {
        this.changeEmitPaoPao();
        const t = PaoPaoManager.instance.getHeziPaoPao();
        
        this.heziPaoPao.position = cc.v2(0, -20);
        this.heziPaoPao.stopAllActions();
        this.heziPaoPao.runAction(cc.moveTo(0.1, cc.v2(0, 0)));
        this.heziPaoPao.rotation = 0;
        this.heziPaoPao.active = true;
        this.heziPaoPao.getComponent("PaoPao").setTex(this._paopaoAltas.getSpriteFrame("paopao_" + t));
        this._status = "normal";
    }

    changeEmitPaoPao() {
        const t = this.getPreEmitPaoPaoIdx();
        this.setEmitPaoPaoCfg({ paopaoId: t });
        
        const e = this.paoTaPaoPao.getChildByName("propPrefab");
        if (e) {
            if (e.prefabFileName) {
                PrefabMgr.instance.unloadPrefab(e.prefabFileName);
            }
            e.destroy();
        }
        
        this.paoTaPaoPao.stopAllActions();
        this.paoTaPaoPao.position = cc.v3(0, 0);
        this.paoTaPaoPao.scale = 1;
        this.paoTaPaoPao.rotation = 0;
        this.paoTaPaoPao.active = true;
        this.paoTaPaoPao.getComponent("PaoPao").reset();
        this.paoTaPaoPao.getComponent("PaoPao").setTex(this._paopaoAltas.getSpriteFrame("paopao_" + t));
        
        if (t === PaoPaoManager.instance.propId.BOMB || t === PaoPaoManager.instance.propId.ARROW || t === PaoPaoManager.instance.propId.ROWELI || t === PaoPaoManager.instance.propId.COLOR) {
            this.paoTaPaoPao.runAction(cc.repeatForever(cc.rotateBy(2, 360)));
        }
    }

    emitPaoPao() {
        this.paoNode.runAction(cc.sequence(cc.scaleTo(0.1, 0.95), cc.scaleTo(0.08, 1)));
        this.inner.runAction(cc.sequence(cc.scaleTo(0.1, 0.95), cc.scaleTo(0.08, 1)));
        if (this.isCanCrossPaoPao()) {
            this._status = "emit";
            this.paopaoMoveEnd();
        } else {
            this.paopaoMove();
            AudioMgr.instance.playEffect("yx_fashe.mp3");
        }
    }

    paopaoMove() {
        const t = this;
        const e = this._paopaoPath.shift();
        if (e) {
            const i = cc.moveTo(e.to.sub(e.from).mag() / this.paopaoSpeed, e.to);
            this._status = "emit";
            
            this.paoTaPaoPao.runAction(cc.sequence(
                i,
                cc.scaleTo(0.02, 0.8, 1),
                cc.scaleTo(0.01, 1, 1),
                cc.callFunc(() => {
                    if (t._paopaoPath.length > 0) {
                        if (t._paopaoPath.length === 1) {
                            const i = {
                                from: t.paoTaPaoPaoPos2PaopaoPos(e.from)
                            };
                            t.setEmitPaoPaoCfg(i);
                        }
                        t.paopaoMove();
                    } else {
                        t.paopaoMoveEnd();
                    }
                })
            ));
        }
    }

    emitJiGuang(t: Function) {
        const e = this;
        PrefabMgr.instance.loadPrefab("Effect/jiguangpao_ef", (i: cc.Prefab) => {
            if (i) {
                const n = cc.instantiate(i);
                n.parent = e.paopaoNode;
                n.rotation = e.paoNode.rotation;
                
                const a = n.getChildByName("jiguang");
                if (a) {
                    const r = a.getComponent(cc.Animation);
                    if (r) {
                        r.on("finished", () => {
                            n.destroy();
                            PrefabMgr.instance.unloadPrefab("Effect/jiguangpao_ef");
                            t && t();
                        });
                    } else {
                        t && t();
                    }
                } else {
                    t && t();
                }
            } else {
                t && t();
            }
        });
    }

    paopaoMoveEnd() {
        const t = this.getPaoPaoLayer();
        if (!t) return;
        
        t.getComponent("PaoPaoLayer").createEmitPaoPao(this.getEmitPaoPaoCfg());
        this.clearEmitPaoPaoCfg();
        this.paoTaPaoPao.active = false;
        
        if (this._savePropPaoPao) {
            PaoPaoManager.instance.useProp(this._savePropPaoPao);
            const e = this.getUiLayer();
            if (e) {
                e.getComponent("Ui").setSelected(this._savePropPaoPao, false);
            }
        }
        
        this._savePropPaoPao = null;
        const i = this.heziPaoPao.getComponent(cc.Animation);
        if (i) {
            i.play();
            i.targetOff(this);
            i.on("finished", this.onUsePaoPao, this);
        }
    }

    eliFinished() {
        this.initPaoTaPaoPaoes();
    }

    setEmitPaoPaoCfg(t: any) {
        if (!this._emitCfg) {
            this._emitCfg = {};
        }
        
        for (const e in t) {
            this._emitCfg[e] = t[e];
        }
    }

    getEmitPaoPaoCfg(): any {
        return this._emitCfg;
    }

    clearEmitPaoPaoCfg() {
        this._emitCfg = {};
    }

    onChangeBtnCallfunc() {
        if (this._status === "normal") {
            this.paoTaPaoPao.runAction(cc.scaleTo(0.2, 0));
            
            const t = this.heziPaoPao.getComponent(cc.Animation);
            if (t) {
                t.play();
                t.targetOff(this);
                t.on("finished", this.onChangePaoPao, this);
            }
            
            this.heziPaoPao.stopAllActions();
            this.heziPaoPao.runAction(cc.sequence(
                cc.delayTime(0.2),
                cc.callFunc(() => {
                    AudioMgr.instance.playEffect("yx_popy.mp3");
                })
            ));
            
            const e = new cc.Event.EventCustom(Events.CLOSE_CHANGE_GUIDE);
            cc.director.dispatchEvent(e);
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    onUsePaoPao() {
        PaoPaoManager.instance.usePaoPao();
        this.eliFinished();
    }

    onChangePaoPao() {
        PaoPaoManager.instance.changePaoPao();
        this.initPaoTaPaoPaoes();
    }

    switchProps(t: number, e: boolean) {
        this._savePropPaoPao = e ? t : null;
        this.changeEmitPaoPao();
    }

    getPreEmitPaoPaoIdx(): number {
        return this._savePropPaoPao || PaoPaoManager.instance.getPaoTaPaoPao();
    }

    signPropZone(t?: cc.Vec2) {
        if (this._savePropPaoPao) {
            const e = this.getPaoPaoLayer();
            if (!e) return;
            
            if (this.isCanCrossPaoPao()) {
                const i = this.getAllAcrossPaoPao();
                GameLogic.setPropArrowZone(i);
                e.getComponent("PaoPaoLayer").showPropValidZone(this._savePropPaoPao);
            } else {
                const o = this.pathPoint2PaoPaoPos(t);
                e.getComponent("PaoPaoLayer").showPropValidZone(this._savePropPaoPao, o);
            }
        }
    }

    isCanCrossPaoPao(): boolean {
        return this._savePropPaoPao === PaoPaoManager.instance.propId.ARROW;
    }

    pushPropCheckPoint(t: cc.Vec2, e?: cc.Vec2) {
        if (e) {
            this.arrowPathPoint.push(cc.v2(t.x, t.y));
        } else {
            this.arrowPathPoint.push(t);
        }
    }

    getStatus(): string {
        return this._status;
    }

    showChangeGuide() {
        if (!PaoPaoManager.instance.isGuide(2)) {
            this.change_guide_sp.node.active = true;
            this.change_guide_sp.node.runAction(cc.repeatForever(cc.sequence(
                cc.moveBy(1.3, cc.v2(0, 8)),
                cc.moveBy(1.2, cc.v2(0, -8))
            )));
        }
    }

    hideChangeGuide() {
        this.change_guide_sp && this.change_guide_sp.node.active && (this.change_guide_sp.node.stopAllActions(),
        this.change_guide_sp.node.active = !1,
        PaoPaoManager.instance.finishGuide(2))
    }
    onChangeUnLockBtnClicked() {}
    share() {}
    success() {
        PaoPaoManager.instance.setUnLockChange(!0),
        this.unLockChange()
    }
    unLockChange() {
        this.changeLockBtn.node.active = !1,
        this.changeLockBtn.interactable = !1
    }
}