import { AudioMgr } from './AudioMgr';
import { PrefabMgr } from './PrefabMgr';
import { StageConfigManager } from './StageConfigManager';
import StageGameLogic from './StageGameLogic';
import { PaoPaoManager } from './PaoPaoManager';
import { Events } from './Events';
import * as _ from "lodash";
const { ccclass, property } = cc._decorator;

@ccclass
export class StagePaoTa extends cc.Component {
    @property({ type: cc.Node })
    paoNode: cc.Node | null = null;

    @property({ type: cc.Node })
    inner: cc.Node | null = null;

    @property({ type: cc.Node })
    rotateOffsetNode: cc.Node | null = null;

    @property({ type: cc.Node })
    heziPaoPaoNode: cc.Node | null = null;

    @property({ type: cc.Node })
    heziPaoPao: cc.Node | null = null;

    @property({ type: cc.Node })
    paopaoNode: cc.Node | null = null;

    @property({ type: cc.Node })
    paoTaPaoPao: cc.Node | null = null;

    @property({ type: cc.Node })
    pathPointBase: cc.Node | null = null;

    @property({ type: cc.Label })
    stepLabel: cc.Label | null = null;

    @property({ type: cc.Sprite })
    change_guide_sp: cc.Sprite | null = null;

    @property({ type: cc.Node })
    motionStreakNode: cc.Node | null = null;

    @property({ type: cc.Button })
    changeLockBtn: cc.Button | null = null;

    private paopaoRadius: number = 0;
    private pointRadius: number = 0;
    private paopaoSpeed: number = 0;
    private shortMaxPoint: number = 0;
    private curShortPointNum: number = 0;
    private spPathPoint: cc.Node[] = [];
    private arrowPathPoint: cc.Vec2[] = [];
    private _status: string = "normal";
    private _pathPointCount: number = 200;
    private spPathPointPosArr: cc.Vec2[] = [];
    private _schedule: any = null;
    private _moveTime: number = 0.35;
    private _fps: number = 60;
    private _idx: number = 0;
    private _emitValid: boolean = false;
    private offsetV2: cc.Vec2 = new cc.Vec2();
    private offsetPathBase: cc.Vec2 = new cc.Vec2();
    private distance: number = 0;
    private offsetLeftTop: cc.Vec2 | null = null;
    private offsetRightTop: cc.Vec2 | null = null;
    private _paopaoAltas: any = null;
    private _paopaoPath: any[] = [];
    private _savePropPaoPao: number | null = null;
    private _emitCfg: any = {};

    onLoad() {        
        cc.director.on('INIT_PAOTA', this.init, this);
        cc.director.on('OPEN_CHANGE_GUIDE', this.showChangeGuide, this);
        cc.director.on('CLOSE_CHANGE_GUIDE', this.hideChangeGuide, this);
        cc.director.on('UPDATE_PAOPAOLAYER_POS', this.resetTop, this);
        cc.director.on('FRESH_STEP', this.stepChange, this);
        cc.director.on('UNLOCK_CHANGE', this.success, this);
    }

    onDestroy() {
        cc.director.targetOff(this);
    }

    start() {
        this.paopaoRadius = StageConfigManager.instance.paopaoDiamete / 2;
        this.pointRadius = 10;
        this.paopaoSpeed = 3000;
        this.shortMaxPoint = 3;
        this.curShortPointNum = 0;
        this.spPathPoint = [];
        this.arrowPathPoint = [];
        this._status = "normal";
        this._pathPointCount = 200;
        this.createPahtPoints();
        this._schedule = null;
        this._moveTime = 0.35;
        this._fps = 60;
        
        if (StageConfigManager.instance.changeHasUnLock()) {
            this.unLockChange();
        }
    }

    touchBegin(event: any) {
        if (this._status === "normal") {
            this.rotate(event);
        }
    }

    touchMove(event: any) {
        if (this._status === "normal") {
            this.rotate(event);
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

    rotate(touchPos: any) {
        if (!this.rotateOffsetNode) return;
        
        const e = this.rotateOffsetNode.convertToNodeSpaceAR(touchPos);
        let i = Math.acos(Math.abs(e.y) / e.mag())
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
            
            if (this.pathPointBase) {
                const basePos = this.pathPointBase.position;
                this.offsetPathBase = new cc.Vec2(
                    basePos.x * Math.cos(i) - basePos.y * Math.sin(i),
                    basePos.x * Math.sin(i) + basePos.y * Math.cos(i)
                );
            }
            this.changePath(o);
        }
    }

    setRotation(t: number) {
        if (this.paoNode) this.paoNode.setRotation(t);
        if (this.inner) this.inner.setRotation(t);
        if (this.pathPointBase) this.pathPointBase.setRotation(-t);
        if (this.paopaoNode) this.paopaoNode.setRotation(-t);
    }

    resetTop() {
        this.offsetLeftTop = null;
        this.offsetRightTop = null;
    }

    changePath(t: number) {
        this.clearPoint();
        this.stopSchedule();
        this._emitValid = true;
        this.clearPaoPaoPath();
        
        if (!this.offsetLeftTop) {
            let e = cc.director.getWinSize().height;
            const i = this.getPaoPaoLayer();
            if (i) {
                e = cc.director.getWinSize().height / 2 + i.position.y;
            }
            
            if (this.rotateOffsetNode) {
                this.offsetLeftTop = this.rotateOffsetNode.convertToNodeSpaceAR(new cc.Vec2(0, e));
                this.offsetRightTop = this.rotateOffsetNode.convertToNodeSpaceAR(new cc.Vec2(cc.director.getWinSize().width, e));
            }
        }
        
        const o = this.offsetPathBase;
        this.distance = 40;
        let n = this.distance * Math.sin(this.angelToRadians(t));
        const a = this.distance * Math.cos(this.angelToRadians(t));
        
        this.offsetV2 = new cc.Vec2(0, 0);
        
        if (this.spPathPoint[0] && this.spPathPointPosArr.length > 0) {
            const r = this.spPathPoint[0].position.sub(this.spPathPointPosArr[0]).mag();
            this.offsetV2 = new cc.Vec2(
                r * Math.sin(this.angelToRadians(t)),
                r * Math.cos(this.angelToRadians(t))
            );
        }
        
        let s = 0;
        let c = 0;
        let l = s;
        let u = c;
        
        this.drawPoint(s, c);
        
        for (let h = 1; h < this._pathPointCount; h++) {
            s += n;
            c += a;
            
            if (this.isCanCrossPaoPao()) {
                this.pushPropCheckPoint(l + n / 2, u + a / 2);
                this.pushPropCheckPoint(s, c);
                
                if (!(c + o.y < this.offsetLeftTop!.y && 
                      s + o.x >= this.offsetLeftTop!.x + 0.8 * this.distance && 
                      s + o.x <= this.offsetRightTop!.x - 0.8 * this.distance)) {
                    this.signPropZone();
                    break;
                }
                this.drawPoint(s, c);
            } else {
                const p = this.checkPaoPaoAndPathPoint(s, c);
                const d = this.isNoAcross(new cc.Vec2(s, c));
                
                if (c + o.y >= this.offsetLeftTop!.y || p) {
                    if (c + o.y >= this.offsetLeftTop!.y) {
                        const f = this.seekPosLayPaoPao(new cc.Vec2(l, u));
                        if (f) {
                            this.pushPaoPaoPath(new cc.Vec2(l, u));
                            this.pushPaoPaoPath(f);
                            this.signPropZone(f);
                        }
                    } else {
                        const g = this.getEndPos(p!, new cc.Vec2(l, u));
                        if (g) {
                            this.pushPaoPaoPath(new cc.Vec2(l, u));
                            this.pushPaoPaoPath(g);
                            this.signPropZone(g);
                        }
                    }
                    break;
                }
                
                if (d) {
                    this.pushPaoPaoPath(new cc.Vec2(l, u));
                    this.pushPaoPaoPath(d);
                    this.signPropZone(d);
                    break;
                } else {
                    if (s + o.x >= this.offsetLeftTop!.x + 0.8 * this.distance && 
                        s + o.x <= this.offsetRightTop!.x - 0.8 * this.distance) {
                        if (this.curShortPointNum > 0) this.curShortPointNum++;
                        if (this.curShortPointNum <= this.shortMaxPoint) this.drawPoint(s, c);
                    } else {
                        this.offsetV2 = new cc.Vec2(-1 * this.offsetV2.x, this.offsetV2.y);
                        
                        const pathStyle = StageConfigManager.instance.getPointPathStyle()
                        if (pathStyle !== StageConfigManager.instance.PathPointStyle.SHORT || !this._savePropPaoPao) {
                            this.curShortPointNum++;
                        }
                        
                        if (this.curShortPointNum <= this.shortMaxPoint) this.drawPoint(s, c);
                        n *= -1;
                        this.pushPaoPaoPath(new cc.Vec2(l, u));
                    }
                }
            }
            
            l = s;
            u = c;
        }
        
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
            const pathPoint = StageConfigManager.instance.getPathPoint();
            pathPoint.active = false;
            if (this.pathPointBase) {
                pathPoint.parent = this.pathPointBase;
            }
            this.spPathPoint[t] = pathPoint;
        }
        this.spPathPointPosArr = [];
    }

    drawPoint(t: number, e: number) {
        if (this._idx >= this.spPathPoint.length) return;
        
        this.getAltas();
        const i = this.getPreEmitPaoPaoIdx();
        let o = "point_";
        let n = "";
        
        const pathStyle = StageConfigManager.instance.getPointPathStyle()
        if (pathStyle !== StageConfigManager.instance.PathPointStyle.SHORT) {
            n = "blod_";
        }
        
        let a = i;
        
        if (i >= StageConfigManager.instance.propId.BOMB) {
            n = "blod_";
            a = (this._idx + 1) % 6 === 0 ? 6 : (this._idx + 1) % 6;
        }
        
        o += n;
        o += a;
        
        if (this.spPathPoint[this._idx]) {
            const r = this.spPathPoint[this._idx];
            r.opacity = 255;
            r.active = true;
            r.position = new cc.Vec2(t, e).add(this.offsetV2);
            r.getComponent("Path").setTex(this._paopaoAltas.getSpriteFrame(o));
        } else {
            const s = StageConfigManager.instance.getPathPoint()
            s.position = new cc.Vec2(t, e).add(this.offsetV2);
            s.opacity = 255;
            if (this.pathPointBase) {
                s.parent = this.pathPointBase;
            }
            s.getComponent("Path").setTex(this._paopaoAltas.getSpriteFrame(o));
            this.spPathPoint[this._idx] = s;
        }
        
        this.spPathPointPosArr[this._idx] = new cc.Vec2(t, e);
        this._idx++;
    }

   movePoint() {
        const self = this;
        let completedCount = 0;

        for (let i = 0; i < this._idx; i++) {
            const point = this.spPathPoint[i];
            if (!point) continue;

            point.stopAllActions();

            const onActionComplete = () => {
                completedCount++;
                if (completedCount === self._idx) {
                    self.reSortPoint();
                }
            };

            if (i === this._idx - 1) {
                point.runAction(
                    cc.sequence(
                        cc.fadeOut(0.4),
                        cc.callFunc(() => {
                            point.position = cc.v2(0, 0);
                            onActionComplete();
                        })
                    )
                );
            } else {
                const nextPos = this.spPathPointPosArr[i + 1];
                point.runAction(
                    cc.sequence(
                        cc.moveTo(0.4, nextPos),
                        cc.callFunc(onActionComplete, self, i + 1)
                    )
                );
            }
        }
    }


    reSortPoint() {
        if (this._idx <= 0) return;

        const lastPoint = this.spPathPoint[this._idx - 1];
        lastPoint.opacity = 255;

        for (let i = this._idx - 1; i >= 0; i--) {
            this.spPathPoint[i] = i === 0 ? lastPoint : this.spPathPoint[i - 1];
        }
    }

    updatePoint() {
        let shouldResort = true;

        for (let i = 0; i < this._idx; i++) {
            const point = this.spPathPoint[i];
            if (!point) continue;

            if (i !== this._idx - 1) {
                const delta = this.spPathPointPosArr[i + 1].sub(this.spPathPointPosArr[i]);
                const dx = delta.x / (this._moveTime * this._fps);
                const dy = delta.y / (this._moveTime * this._fps);

                point.x += dx;
                point.y += dy;

                if (shouldResort && point.y < this.spPathPointPosArr[i + 1].y) {
                    shouldResort = false;
                }
            } else {
                const fadeStep = 255 / (this._moveTime * this._fps);
                point.opacity = Math.max(point.opacity - fadeStep, 0);
                point.position = cc.v2(0, 0);
            }
        }

        if (shouldResort) {
            this.reSortPoint();
        }
    }

    hideNoValidPathPoint() {
        if (this._idx >= this.spPathPoint.length) return;

        for (let i = this._idx; i < this.spPathPoint.length; i++) {
            const point = this.spPathPoint[i];
            if (point.active) {
                point.active = false;
                point.stopAllActions();
            }
        }

        if (this.offsetV2 && !this.offsetV2.equals(cc.v2(0, 0)) && this._idx - 1 >= 0) {
            this.spPathPoint[this._idx - 1].opacity = 0;
        }

        if (this._idx === 0) {
            this.spPathPointPosArr = [];
        }
    }

    clearPoint() {
        this.spPathPoint.forEach(point => {
            point.active = false;
        });

        this.arrowPathPoint = [];
        this._emitValid = false;
        this._idx = 0;
        this.curShortPointNum = 0;

        const paoPaoLayer = this.getPaoPaoLayer();
        if (paoPaoLayer) {
            paoPaoLayer.getComponent("StagePaoPaoLayer").removeZoneIcons();
        }
    }

    clearPaoPaoPath() {
        this._paopaoPath = [];
    }

    pushPaoPaoPath(point) {
        if (!this._paopaoPath) {
            this.clearPaoPaoPath();
        }

        const from = this._paopaoPath.length === 0
            ? cc.v2(0, 0)
            : this._paopaoPath[this._paopaoPath.length - 1].to;

        const worldPos = this.pathPointBase.convertToWorldSpaceAR(point);
        const to = this.paopaoNode.convertToNodeSpaceAR(worldPos);

        this._paopaoPath.push({ from, to });
    }

    cancel() {
        this.clearPoint();
        this.hideNoValidPathPoint();
    }

    angelToRadians(t) {
        return t * Math.PI / 180
    }
    radiansToAngel(t) {
        return 180 * t / Math.PI
    }
    
    checkPaoPaoAndPathPoint(x, y) {
        const paoPaoLayer = this.getPaoPaoLayer();
        if (!paoPaoLayer) return null;

        const paoPaoPos = this.pathPoint2PaoPaoPos(cc.v2(x, y));
        const map = StageConfigManager.instance.getMap();
        const cols = StageConfigManager.instance.getCol();
        const rows = StageConfigManager.instance.getRow();

        let found = null;
        const coordY = paoPaoLayer.getComponent("StagePaoPaoLayer").posToCoordY(paoPaoPos);
        const startRow = coordY - 1 >= 0 ? coordY - 1 : 0;

        for (let row = startRow; row < startRow + 4; row++) {
            for (let col = 0; col < cols; col++) {
                if (row < rows && col < map[row].length && map[row][col] > 0) {
                    const id = 100 * row + col;
                    const paoPao = paoPaoLayer.getChildByName(String(id));
                    if (paoPao && paoPaoPos.sub(paoPao.position).mag() <= this.paopaoRadius + this.pointRadius) {
                        found = paoPao;
                        break;
                    }
                }
            }
            if (found) break;
        }

        return found;
    }
    
    getAllAcrossPaoPao() {
        const result = [];
        const paoPaoLayer = this.getPaoPaoLayer();
        if (!paoPaoLayer) return null;

        const map = StageConfigManager.instance.getMap();
        const stageLayer = paoPaoLayer.getComponent("StagePaoPaoLayer");

        this.arrowPathPoint.forEach(point => {
            const paoPaoPos = this.pathPoint2PaoPaoPos(point);
            const coord = stageLayer.pos2Coord(paoPaoPos);

            if (coord && coord.x >= 0 && coord.x < map.length && coord.y >= 0 && coord.y < map[coord.x].length) {
                this.pushUnit(result, coord, map);

                const paoPaoCount = StageConfigManager.instance.getPaoPaoCount(coord.x);

                if (coord.y - 1 >= 0) {
                    const posUp = stageLayer.getPosByCoord(coord.x, coord.y - 1);
                    if (paoPaoPos.sub(posUp).mag() <= this.paopaoRadius + this.pointRadius) {
                        this.pushUnit(result, cc.v2(coord.x, coord.y - 1), map);
                    }
                }

                if (coord.y + 1 < paoPaoCount) {
                    const posDown = stageLayer.getPosByCoord(coord.x, coord.y + 1);
                    if (paoPaoPos.sub(posDown).mag() <= this.paopaoRadius + this.pointRadius) {
                        this.pushUnit(result, cc.v2(coord.x, coord.y + 1), map);
                    }
                }
            }
        });

        return result;
    }

    pushUnit(list, coord, map) {
        const exists = _.find(list, item => item.x === coord.x && item.y === coord.y);
        const value = map[coord.x][coord.y];

        if (!exists && value > 0 && !StageGameLogic.isNotCanEli(value)) {
            list.push({
                x: coord.x,
                y: coord.y,
                unitId: value
            });
        }
    }

    isNoAcross(point) {
        const paoPaoLayer = this.getPaoPaoLayer();
        if (!paoPaoLayer) return false;

        const paoPaoPos = this.pathPoint2PaoPaoPos(point);
        const stageLayer = paoPaoLayer.getComponent("StagePaoPaoLayer");
        const noAcross = stageLayer.isNoAcross(paoPaoPos);

        if (noAcross) {
            const tag = 100 * noAcross.x + noAcross.y;
            this.setEmitPaoPaoCfg({ tag });

            const pos = stageLayer.getPos(String(tag));
            return this.paopaoPos2PathPoint(pos);
        }

        return null;
    }


    seekPosLayPaoPao(targetPos) {
        const map = StageConfigManager.instance.getMap();
        if (map.length <= 0) {
            console.error("map is error: map => " + JSON.stringify(map));
        }

        let closestPos = null;
        let closestIndex = 0;
        let minDistance = 200;

        for (let i = 0; i < map[0].length; i++) {
            const paoPaoLayer = this.getPaoPaoLayer();
            if (!paoPaoLayer) continue;

            const stageLayer = paoPaoLayer.getComponent("StagePaoPaoLayer");
            const paoPaoWorldPos = stageLayer.getPos(String(i));
            const pathPoint = this.paopaoPos2PathPoint(paoPaoWorldPos);

            const distance = pathPoint.sub(targetPos).mag();
            if (distance < minDistance && map[0][i] === 0) {
                minDistance = distance;
                closestIndex = i;
                closestPos = pathPoint;
            }
        }

        this.setEmitPaoPaoCfg({ tag: closestIndex });
        return closestPos;
    }

    getEndPos(paoPaoNode, targetPoint) {
        const paoPaoPos = this.pathPoint2PaoPaoPos(targetPoint);
        const direction = paoPaoPos.sub(paoPaoNode.position);
        const angle = this.getAngle(cc.v2(0, 1), direction);
        const config = paoPaoNode.getComponent("PaoPao").getCfg();

        if (angle >= 0 && angle < 60) {
            return this.isValidCfg(config, "leftTop");
        } else if (angle >= 60 && angle < 120) {
            return this.isValidCfg(config, "left");
        } else if (angle >= 120 && angle < 180) {
            return this.isValidCfg(config, "leftBottom");
        } else if (angle < 0 && angle >= -60) {
            return this.isValidCfg(config, "rightTop");
        } else if (angle < -60 && angle >= -120) {
            return this.isValidCfg(config, "right");
        } else {
            return this.isValidCfg(config, "rightBottom");
        }
    }

    isValidCfg(cfg, dir) {
        const directions = ["right", "rightBottom", "leftBottom", "left", "leftTop", "rightTop"];
        const map = StageConfigManager.instance.getMap();

        let target = cfg[dir];

        if (!target || (target.x < map.length && map[target.x][target.y] !== 0)) {
            for (let i = 0; i < directions.length; i++) {
                if (directions[i] === dir) {
                    const nextIndex = i + 1 >= directions.length ? i + 1 - directions.length : i + 1;
                    const next = cfg[directions[nextIndex]];

                    if (
                        (next && next.x < map.length && map[next.x][next.y] === 0) ||
                        (next && next.x >= map.length)
                    ) {
                        target = next;
                    }

                    if (!target) {
                        const prevIndex = i - 1 < 0 ? i - 1 + directions.length : i - 1;
                        const prev = cfg[directions[prevIndex]];
                        if (
                            (prev && prev.x < map.length && map[prev.x][prev.y] === 0) ||
                            (prev && prev.x >= map.length)
                        ) {
                            target = prev;
                        }
                    }

                    break;
                }
            }
        }

        const paoPaoLayer = this.getPaoPaoLayer();
        if (!paoPaoLayer) return null;

        if (!target) {
            target = { x: cfg.coord.x + 2, y: cfg.coord.y };
            console.error(
                `cfg: ${JSON.stringify(cfg)}, place: ${dir}, 找不到有效点`
            );
        }

        const tag = 100 * target.x + target.y;
        this.setEmitPaoPaoCfg({ tag });

        const pos = paoPaoLayer.getComponent("StagePaoPaoLayer").getPos(String(tag));
        return this.paopaoPos2PathPoint(pos);
    }

    
    getAngle(v1, v2) {
        const cross = v1.x * v2.y - v2.x * v1.y;
        const dot = v1.x * v2.x + v1.y * v2.y;
        return this.radiansToAngel(Math.atan2(cross, dot));
    }

    getPaoPaoLayer() {
        const canvas = cc.find("Canvas");
        if (!canvas) return null;

        const stageLayer = canvas.getChildByName("stageGameLayer");
        return stageLayer ? stageLayer.getChildByName("paopaoLayer") : null;
    }

    getUiLayer() {
        const canvas = cc.find("Canvas");
        if (!canvas) return null;

        const stageLayer = canvas.getChildByName("stageGameLayer");
        return stageLayer ? stageLayer.getChildByName("ui") : null;
    }

    pathPoint2PaoPaoPos(point) {
        const worldPos = this.pathPointBase.convertToWorldSpaceAR(point);
        const paoPaoLayer = this.getPaoPaoLayer();
        return paoPaoLayer ? paoPaoLayer.convertToNodeSpaceAR(worldPos) : null;
    }

    paopaoPos2PathPoint(pos) {
        const paoPaoLayer = this.getPaoPaoLayer();
        if (!paoPaoLayer) return null;

        const worldPos = paoPaoLayer.convertToWorldSpaceAR(pos);
        return this.pathPointBase.convertToNodeSpaceAR(worldPos);
    }

    paoTaPaoPaoPos2PaopaoPos(pos) {
        const worldPos = this.paopaoNode.convertToWorldSpaceAR(pos);
        const paoPaoLayer = this.getPaoPaoLayer();
        return paoPaoLayer ? paoPaoLayer.convertToNodeSpaceAR(worldPos) : null;
    }

    setPaoPaoAltas(atlas) {
        this._paopaoAltas = atlas;
        this.init();
    }

    getAltas() {
        if (this._paopaoAltas) return;

        const canvas = cc.find("Canvas");
        if (!canvas) return;

        const stageLayer = canvas.getChildByName("stageGameLayer");
        if (!stageLayer) return;

        this._paopaoAltas = stageLayer.getComponent("StageGameLayer").paopaoAltas;
    }

    init() {
        this._savePropPaoPao = null;
        this.setRotation(0);
        this.initPaoTaPaoPaoes(true);
    }


    stepChange() {
        const cfgMgr = StageConfigManager.instance;

        const hasHezi = cfgMgr.getHeziPaoPao();
        const step = cfgMgr.getStep();

        if (!hasHezi && step > 1) {
            const preEmitId = StageGameLogic.getPreEmitPaoPao(
                cfgMgr.getTotalStep() - step + 1
            );
            cfgMgr.setHeziPaoPao(preEmitId);
            this.initPaoTaPaoPaoes(true);
        }
    }

    initPaoTaPaoPaoes(immediate = false) {
        this._status = "normal";
        this.changeEmitPaoPao();

        const cfgMgr = StageConfigManager.instance;
        const heziId = cfgMgr.getHeziPaoPao();

        if (heziId) {
            if (immediate) {
                this.heziPaoPao.position = cc.v2(0, 0);
            } else {
                this.heziPaoPao.position = cc.v2(0, -20);
                this.heziPaoPao.stopAllActions();
                this.heziPaoPao.runAction(cc.moveTo(0.1, cc.v2(0, 0)));
            }

            this.heziPaoPao.rotation = 0;
            this.heziPaoPao.active = true;

            const paoPaoComp = this.heziPaoPao.getComponent("PaoPao");
            paoPaoComp.setTex(this._paopaoAltas.getSpriteFrame(`paopao_${heziId}`));
        } else {
            this.heziPaoPao.active = false;
        }
    }

    changeEmitPaoPao() {
        const paoPaoId = this.getPreEmitPaoPaoIdx();
        const cfgMgr = StageConfigManager.instance;

        if (!paoPaoId) {
            this.paoTaPaoPao.active = false;
            this._status = "finished";
            return;
        }

        this.setEmitPaoPaoCfg({ paopaoId :  paoPaoId});

        const propNode = this.paoTaPaoPao.getChildByName("propPrefab");
        if (propNode) {
            if (propNode.prefabFileName) {
                PrefabMgr.instance.unloadPrefab(propNode.prefabFileName);
            }
            propNode.destroy();
        }

        const paoPaoNode = this.paoTaPaoPao;
        paoPaoNode.stopAllActions();
        paoPaoNode.position = cc.v2(0, 0);
        paoPaoNode.scale = 1;
        paoPaoNode.rotation = 0;
        paoPaoNode.active = true;

        const paoPaoComp = paoPaoNode.getComponent("PaoPao");
        paoPaoComp.reset();
        paoPaoComp.setTex(this._paopaoAltas.getSpriteFrame(`paopao_${paoPaoId}`));

        const propId = cfgMgr.propId;
        if (
            paoPaoId === propId.BOMB ||
            paoPaoId === propId.ARROW ||
            paoPaoId === propId.ROWELI ||
            (paoPaoId === propId.COLOR)
        ) {
            paoPaoNode.runAction(cc.repeatForever(cc.rotateBy(2, 360)));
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
        const nextPath = this._paopaoPath.shift();
        if (!nextPath) return;

        const moveAction = cc.moveTo(nextPath.to.sub(nextPath.from).mag() / this.paopaoSpeed, nextPath.to);
        this._status = "emit";

        this.paoTaPaoPao.runAction(
            cc.sequence(
                moveAction,
                cc.scaleTo(0.02, 0.8, 1),
                cc.scaleTo(0.01, 1, 1),
                cc.callFunc(() => {
                    if (this._paopaoPath.length > 0) {
                        if (this._paopaoPath.length === 1) {
                            const cfg = { from: this.paoTaPaoPaoPos2PaopaoPos(nextPath.from) };
                            this.setEmitPaoPaoCfg(cfg);
                        }
                        this.paopaoMove();
                    } else {
                        this.paopaoMoveEnd();
                    }
                })
            )
        );
    }

    emitJiGuang(callback) {
        PrefabMgr.instance.loadPrefab("Effect/jiguangpao_ef", prefab => {
            if (!prefab) {
                callback && callback();
                return;
            }

            const effectNode = cc.instantiate(prefab);
            effectNode.parent = this.paopaoNode;
            effectNode.rotation = this.paoNode.rotation;

            const beam = effectNode.getChildByName("jiguang");
            if (beam) {
                const anim = beam.getComponent(cc.Animation);
                if (anim) {
                    anim.on("finished", () => {
                        effectNode.destroy();
                        PrefabMgr.instance.unloadPrefab("Effect/jiguangpao_ef");
                        callback && callback();
                    }, this);
                } else {
                    callback && callback();
                }
            } else {
                callback && callback();
            }
        });
    }

    paopaoMoveEnd() {
        const layer = this.getPaoPaoLayer();
        if (!layer) return null;

        layer.getComponent("StagePaoPaoLayer").createEmitPaoPao(this.getEmitPaoPaoCfg(), () => {
            const anim = this.heziPaoPao.getComponent(cc.Animation);
            if (anim) {
                anim.play();
                anim.targetOff(this);
                anim.on("finished", this.onUsePaoPao, this);
            }
        });

        this.clearEmitPaoPaoCfg();
        this.paoTaPaoPao.active = false;

        if (this._savePropPaoPao) {
            StageConfigManager.instance.useProp(this._savePropPaoPao, 1, () => {
                PaoPaoManager.instance.checkTask_4();
            });

            const uiLayer = this.getUiLayer();
            if (uiLayer) {
                uiLayer.getComponent("StageUi").setSelected(this._savePropPaoPao, false);
            }
        }

        this._savePropPaoPao = null;
    }

    eliFinished() {
        console.log("eliFinished~~~~~~~~~~");
        this.initPaoTaPaoPaoes();
    }

    setEmitPaoPaoCfg(cfg) {
        if (!this._emitCfg) this._emitCfg = {};
        for (const key in cfg) {
            this._emitCfg[key] = cfg[key];
        }
    }

    getEmitPaoPaoCfg() {
        return this._emitCfg
    }

    clearEmitPaoPaoCfg() {
        this._emitCfg = {}
    }

    onChangeBtnCallfunc() {
        if (StageConfigManager.instance.getHeziPaoPao() && this._status === "normal") {
            this.paoTaPaoPao.runAction(cc.scaleTo(0.2, 0));

            const anim = this.heziPaoPao.getComponent(cc.Animation);
            if (anim) {
                anim.play();
                anim.targetOff(this);
                anim.on("finished", this.onChangePaoPao, this);
            }

            this.heziPaoPao.stopAllActions();
            this.heziPaoPao.runAction(
                cc.sequence(
                    cc.delayTime(0.2),
                    cc.callFunc(() => {
                        AudioMgr.instance.playEffect("yx_popy.mp3");
                    })
                )
            );

            const event = new cc.Event.EventCustom(Events.CLOSE_CHANGE_GUIDE);
            cc.director.dispatchEvent(event);
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    onUsePaoPao() {
        console.log("onUsePaoPao~~~~~~~~~~");
        StageConfigManager.instance.usePaoPao();
        this.eliFinished();
    }

    onChangePaoPao() {
        if (StageConfigManager.instance.getHeziPaoPao()) {
            StageConfigManager.instance.changePaoPao();
            this.initPaoTaPaoPaoes();
        }
    }

    switchProps(propId, enable) {
        this._savePropPaoPao = enable ? propId : null;
        this.changeEmitPaoPao();
    }

    getPreEmitPaoPaoIdx() {
        return this._savePropPaoPao || StageConfigManager.instance.getPaoTaPaoPao()
    }

    signPropZone(t = null) {
        if (!this._savePropPaoPao) return;

        const paopaoLayer = this.getPaoPaoLayer();
        if (!paopaoLayer) return null;

        if (this.isCanCrossPaoPao()) {
            const acrossPaoPaoList = this.getAllAcrossPaoPao();
            StageGameLogic.setPropArrowZone(acrossPaoPaoList);
            paopaoLayer.getComponent("StagePaoPaoLayer").showPropValidZone(this._savePropPaoPao);
        } else {
            console.log("endPos:", JSON.stringify(t));
            const paopaoPos = this.pathPoint2PaoPaoPos(t);
            console.log("paopaoPos:", JSON.stringify(paopaoPos));
            paopaoLayer.getComponent("StagePaoPaoLayer").showPropValidZone(this._savePropPaoPao, paopaoPos);
        }
    }

    isCanCrossPaoPao() {
        return this._savePropPaoPao === StageConfigManager.instance.propId.ARROW
    }

    pushPropCheckPoint(t, e) {
        this.arrowPathPoint.push(cc.v2(t, e))
    }

    getStatus() {
        return this._status
    }

    showChangeGuide() {
        if (!StageConfigManager.instance.isGuide(2)) {
            this.change_guide_sp.node.active = true;
            this.change_guide_sp.node.runAction(
                cc.repeatForever(
                    cc.sequence(
                        cc.moveBy(1.3, cc.v2(0, 8)),
                        cc.moveBy(1.2, cc.v2(0, -8))
                    )
                )
            );
        }
    }

    hideChangeGuide() {
        if (this.change_guide_sp && this.change_guide_sp.node.active) {
            this.change_guide_sp.node.stopAllActions();
            this.change_guide_sp.node.active = false;
            StageConfigManager.instance.finishGuide(2);
        }
    }

    setMotionStreakEnable(t: boolean) {
        const e = this.motionStreakNode.getComponent(cc.MotionStreak);
        if (e) e.enabled = t;
    }

    emitHeZiLeftPaoPao(t?: Function) {
        const e = this;
        let o = StageConfigManager.instance.getHeziPaoPao();

        if (o) {
            const n = StageConfigManager.instance.getEmitHeZiPaoPaoZone();
            const a = cc.v2(n.x, n.y);
            const r = cc.v2(n.x + n.width, n.y + n.height);
            const s = this.heziPaoPaoNode.convertToNodeSpaceAR(a);
            const c = this.heziPaoPaoNode.convertToNodeSpaceAR(r);
            const l = this.heziPaoPaoNode.convertToWorldSpaceAR(this.heziPaoPao.position);

            console.log("worldPoint: " + JSON.stringify(l));
            console.log("offsetLeftBottom: " + JSON.stringify(s));
            console.log("offsetRightTop: " + JSON.stringify(c));

            this.heziPaoPao.active = false;

            const u = StageConfigManager.instance.getStep();
            let h = 0;

            this.node.runAction(
                cc.repeat(
                    cc.sequence(
                        cc.delayTime(0.1),
                        cc.callFunc(() => {
                            const n = cc.v2(
                                StageConfigManager.instance.random(parseInt(s.x), parseInt(c.x)),
                                StageConfigManager.instance.random(parseInt(s.y), parseInt(c.y))
                            );
                            const a = StageConfigManager.instance.getPaoPao();
                            a.position = cc.v2(0, -20);
                            a.getComponent("PaoPao").reset();

                            const r = o || StageConfigManager.instance.random(1, 5);
                            o = null;

                            a.getComponent("PaoPao").setTex(e._paopaoAltas.getSpriteFrame("paopao_" + r));
                            a.parent = e.heziPaoPaoNode;

                            const l = n.sub(a.position).mag();

                            a.runAction(
                                cc.sequence(
                                    cc.moveTo(l / 1000, n),
                                    cc.callFunc(() => {
                                        a.getComponent("PaoPao").eliminate(() => {
                                            ++h === u && e.scheduleOnce(() => {
                                                if (t) t();
                                            }, 0.8);
                                            e.culEliPaoPaoSc(n);
                                        });
                                        AudioMgr.instance.playEffect("yx_paopaopengzhuang.mp3", false, 1);
                                    })
                                )
                            );

                            StageConfigManager.instance.useStep();
                        })
                    ),
                    u
                )
            );

            AudioMgr.instance.playEffect("audio_emit_leftBullet.mp3");
        } else {
            if (t) t();
        }
    }

    culEliPaoPaoSc(pos: cc.Vec2) {
        const scoreNode = StageConfigManager.instance.getScNode();
        const bombScore = scoreNode.getComponent("BombScore");

        bombScore.setText("500");
        scoreNode.position = pos;
        scoreNode.parent = this.heziPaoPaoNode;
        scoreNode.opacity = 255;
        scoreNode.scale = 0.8;

        scoreNode.runAction(
            cc.sequence(
                cc.scaleTo(1 / 15, 1.3),
                cc.scaleTo(0.3, 1),
                cc.spawn(
                    cc.fadeOut(4 / 15),
                    cc.moveBy(4 / 15, cc.v2(0, 15))
                ),
                cc.callFunc(() => {
                    StageConfigManager.instance.destroyScNode(scoreNode);
                    StageConfigManager.instance.addScore(500);
                })
            )
        );
    }

    onChangeUnLockBtnClicked() {

    }
    share() {

    }
    success() {
        StageConfigManager.instance.setUnLockChange(true);
        this.unLockChange();
    }

    unLockChange() {
        this.changeLockBtn.node.active = false;
        this.changeLockBtn.interactable = false;
    }
}