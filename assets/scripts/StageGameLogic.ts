declare global {
    interface Array<T> {
        shuffle?(): Array<T>;
    }
}

import { StageConfigManager } from "./StageConfigManager";
import { Events } from "./Events";
import * as _ from "lodash";

if (!Array.prototype.shuffle) {
    Array.prototype.shuffle = function () {
        let t: number, e: any, i = this.length;
        while (i) {
            t = parseInt(String(Math.random() * i));
            e = this[--i];
            this[i] = this[t];
            this[t] = e;
        }
        return this;
    };
}

type Unit = { x: number; y: number; unitId: number };
type Callback<T = void> = (arg?: T) => void;

const StageGameLogic = {
    _eliList: [] as Unit[][],
    _dropList: [] as Unit[],
    _deicingList: [] as { x: number; y: number; change: number; closeUnit: any }[],
    _map: null as number[][] | null,
    _configData: null as any,
    _icebulletDefault: 3,

    setConfigData(data: any) {
        this._configData = data;
    },

    getCurConfig(level?: number) {
        let key = "" + (level ?? StageConfigManager.instance.getLevel());
        let e;
        if (this._configData && this._configData.hasOwnProperty(key)) {
            e = this._configData[key];
        } else {
            console.error("lv: " + key + " config not exsit!");
            e = this._configData ? this._configData[1] : null;
        }
        return e;
    },

    get3StarReward() {
        return this.getCurConfig().firstprise;
    },

    getTotalStep() {
        const t = this.getCurConfig();
        return parseInt("" + t.bubble);
    },

    getSkills() {
        return this.getCurConfig().skill;
    },

    getInitPaoPao() {
        return this.getCurConfig().initial;
    },

    getRabbitCount() {
        return this.getCurConfig().raibit;
    },

    getUnLockStarCount(t?: number) {
        return this.getCurConfig(t).UnlockCondition;
    },

    getPreEmitPaoPao(index: number) {
        const e = this.getCurConfig();
        if (e.initial && e.initial instanceof Array && index < e.initial.length && index >= 0) return e.initial[index];
        return this.checkNotClosedBullet();
    },

    getStar() {
        const t = StageConfigManager.instance.getScore();
        const e = this.getCurConfig();
        return t < e.score1 ? 0 : t < e.score2 ? 1 : t < e.score3 ? 2 : 3;
    },

    _giftID: 201,

    createGift(t: number) {
        if (t === 6 && StageConfigManager.instance.getLeftTimes("FuDai") > 0) {
            this._giftID = 202;
            return this._giftID;
        } else {
            if (this._giftID === 201) {
                if (StageConfigManager.instance.getLeftTimes("FuDai") > 0) this._giftID = 202;
            } else {
                this._giftID = 201;
            }
            return this._giftID;
        }
    },

    getGiftID() {
        return this._giftID;
    },

    isNormalBullet(t: number) {
        return (t <= 6 && t > 0) || !!this.isTargetBullet(t);
    },

    getBaseBullet(t: number) {
        if (this.isTargetBullet(t)) t -= 500;
        return t;
    },

    isSpecialBullet(t: number) {
        return !!(this.isWolfToothBullet(t) || this.isIceBullet(t) || this.isIronBullet(t));
    },

    isTargetBullet(t: number) {
        return t - 500 <= 6 && t - 500 > 0;
    },

    isGift(t: number) {
        return t === 201 || t === 202;
    },

    isWolfToothBullet(t: number) {
        return t === 7;
    },

    isIceBullet(t: number) {
        return t === 8;
    },

    isIronBullet(t: number) {
        return t === 9;
    },

    isNotCanEli(t: number) {
        return !( !this.isWolfToothBullet(t) && !this.isIronBullet(t) );
    },

    isEqual(t: number, e: number) {
        return t === e || 500 === Math.abs(t - e);
    },

    initMap() {
        const t = this.getCurConfig();
        return _.cloneDeep(t.bubble_list);
    },

    _getUnit(x: number, y: number): Unit {
        const i = StageConfigManager.instance.getPaoPaoCount(x);
        return {
            x,
            y,
            unitId: x < 0 || x >= (this._map ? this._map.length : 0) || y < 0 || y >= i ? 0 : (this._map ? this._map[x][y] : 0)
        };
    },

    _pushUnit(arr: Unit[] | any) {
        const self = this;
        if (arr instanceof Array) {
            this._eliList.push(arr);
            arr.forEach((t: Unit) => {
                if (self._map && self._map[t.x][t.y] > 0) {
                    self._map[t.x][t.y] *= -1;
                }
            });
        } else {
            console.error("arr is error ! arr is ", arr);
        }
    },

    _insertArr(t: Unit[], e: Unit) {
        t.push(e);
        if (this._map) this._map[e.x][e.y] *= -1;
    },

    _eliIter(arr: Unit[], cb?: Callback) {
        const i = this;
        this._pushUnit(arr);
        const o: Unit[] = [];
        arr.forEach(function (t: Unit) {
            const e = Math.abs(t.unitId);
            if (!i._map) return;
            if (i._map[t.x].length === StageConfigManager.instance.getCol()) {
                if (t.x - 1 >= 0 && t.y - 1 >= 0) {
                    if (i.isNormalBullet(e) && i.isEqual(i._map[t.x - 1][t.y - 1], e)) {
                        const n = { x: t.x - 1, y: t.y - 1, unitId: i._map[t.x - 1][t.y - 1] };
                        i._insertArr(o, n);
                    } else if (i.isIceBullet(i._map[t.x - 1][t.y - 1])) {
                        if (i.isNormalBullet(e)) i._insertDeicing(t.x - 1, t.y - 1, i.getBaseBullet(e), t);
                        else if (i.isIceBullet(e)) i._insertDeicing(t.x - 1, t.y - 1, i._icebulletDefault, t);
                    }
                }
                if (t.x + 1 < i._map.length && t.y - 1 >= 0) {
                    if (i.isNormalBullet(e) && i.isEqual(i._map[t.x + 1][t.y - 1], e)) {
                        const a = { x: t.x + 1, y: t.y - 1, unitId: i._map[t.x + 1][t.y - 1] };
                        i._insertArr(o, a);
                    } else if (i.isIceBullet(i._map[t.x + 1][t.y - 1])) {
                        if (i.isNormalBullet(e)) i._insertDeicing(t.x + 1, t.y - 1, i.getBaseBullet(e), t);
                        else if (i.isIceBullet(e)) i._insertDeicing(t.x + 1, t.y - 1, i._icebulletDefault, t);
                    }
                }
                if (t.x - 1 >= 0 && t.y < i._map[t.x - 1].length) {
                    if (i.isNormalBullet(e) && i.isEqual(i._map[t.x - 1][t.y], e)) {
                        const r = { x: t.x - 1, y: t.y, unitId: i._map[t.x - 1][t.y] };
                        i._insertArr(o, r);
                    } else if (i.isIceBullet(i._map[t.x - 1][t.y])) {
                        if (i.isNormalBullet(e)) i._insertDeicing(t.x - 1, t.y, i.getBaseBullet(e), t);
                        else if (i.isIceBullet(e)) i._insertDeicing(t.x - 1, t.y, i._icebulletDefault, t);
                    }
                }
                if (t.x + 1 < i._map.length && t.y < i._map[t.x + 1].length) {
                    if (i.isNormalBullet(e) && i.isEqual(i._map[t.x + 1][t.y], e)) {
                        const s = { x: t.x + 1, y: t.y, unitId: i._map[t.x + 1][t.y] };
                        i._insertArr(o, s);
                    } else if (i.isIceBullet(i._map[t.x + 1][t.y])) {
                        if (i.isNormalBullet(e)) i._insertDeicing(t.x + 1, t.y, i.getBaseBullet(e), t);
                        else if (i.isIceBullet(e)) i._insertDeicing(t.x + 1, t.y, i._icebulletDefault, t);
                    }
                }
            } else {
                if (t.x - 1 >= 0) {
                    if (i.isNormalBullet(e) && i.isEqual(i._map[t.x - 1][t.y], e)) {
                        const c = { x: t.x - 1, y: t.y, unitId: i._map[t.x - 1][t.y] };
                        i._insertArr(o, c);
                    } else if (i.isIceBullet(i._map[t.x - 1][t.y])) {
                        if (i.isNormalBullet(e)) i._insertDeicing(t.x - 1, t.y, i.getBaseBullet(e), t);
                        else if (i.isIceBullet(e)) i._insertDeicing(t.x - 1, t.y, i._icebulletDefault, t);
                    }
                }
                if (t.x + 1 < i._map.length) {
                    if (i.isNormalBullet(e) && i.isEqual(i._map[t.x + 1][t.y], e)) {
                        const l = { x: t.x + 1, y: t.y, unitId: i._map[t.x + 1][t.y] };
                        i._insertArr(o, l);
                    } else if (i.isIceBullet(i._map[t.x + 1][t.y])) {
                        if (i.isNormalBullet(e)) i._insertDeicing(t.x + 1, t.y, i.getBaseBullet(e), t);
                        else if (i.isIceBullet(e)) i._insertDeicing(t.x + 1, t.y, i._icebulletDefault, t);
                    }
                }
                if (t.x - 1 >= 0 && t.y + 1 < i._map[t.x - 1].length) {
                    if (i.isNormalBullet(e) && i.isEqual(i._map[t.x - 1][t.y + 1], e)) {
                        const u = { x: t.x - 1, y: t.y + 1, unitId: i._map[t.x - 1][t.y + 1] };
                        i._insertArr(o, u);
                    } else if (i.isIceBullet(i._map[t.x - 1][t.y + 1])) {
                        if (i.isNormalBullet(e)) i._insertDeicing(t.x - 1, t.y + 1, i.getBaseBullet(e), t);
                        else if (i.isIceBullet(e)) i._insertDeicing(t.x - 1, t.y + 1, i._icebulletDefault, t);
                    }
                }
                if (t.x + 1 < i._map.length && t.y + 1 < i._map[t.x + 1].length) {
                    if (i.isNormalBullet(e) && i.isEqual(i._map[t.x + 1][t.y + 1], e)) {
                        const h = { x: t.x + 1, y: t.y + 1, unitId: i._map[t.x + 1][t.y + 1] };
                        i._insertArr(o, h);
                    } else if (i.isIceBullet(i._map[t.x + 1][t.y + 1])) {
                        if (i.isNormalBullet(e)) i._insertDeicing(t.x + 1, t.y + 1, i.getBaseBullet(e), t);
                        else if (i.isIceBullet(e)) i._insertDeicing(t.x + 1, t.y + 1, i._icebulletDefault, t);
                    }
                }
            }

            if (t.y - 1 >= 0) {
                if (i.isNormalBullet(e) && i.isEqual(i._map[t.x][t.y - 1], e)) {
                    const p = { x: t.x, y: t.y - 1, unitId: i._map[t.x][t.y - 1] };
                    i._insertArr(o, p);
                } else if (i.isIceBullet(i._map[t.x][t.y - 1])) {
                    if (i.isNormalBullet(e)) i._insertDeicing(t.x, t.y - 1, i.getBaseBullet(e), t);
                    else if (i.isIceBullet(e)) i._insertDeicing(t.x, t.y - 1, i._icebulletDefault, t);
                }
            }
            if (t.y + 1 < i._map[t.x].length) {
                if (i.isNormalBullet(e) && i.isEqual(i._map[t.x][t.y + 1], e)) {
                    const d = { x: t.x, y: t.y + 1, unitId: i._map[t.x][t.y + 1] };
                    i._insertArr(o, d);
                } else if (i.isIceBullet(i._map[t.x][t.y + 1])) {
                    if (i.isNormalBullet(e)) i._insertDeicing(t.x, t.y + 1, i.getBaseBullet(e), t);
                    else if (i.isIceBullet(e)) i._insertDeicing(t.x, t.y + 1, i._icebulletDefault, t);
                }
            }
        });

        if (o.length > 0) {
            this._eliIter(o, cb);
        } else {
            this._eliList.forEach(function (t: Unit[]) {
                t.forEach(function (t: Unit) {
                    if (i._map) i._map[t.x][t.y] = 0;
                });
            });
            cb && cb();
        }
    },

    _dropIter(u: Unit, cb?: Callback) {
        if (!this._map) return;
        if (u.unitId > 0) {
            if (this._map[u.x].length === StageConfigManager.instance.getCol()) {
                if (u.x - 1 >= 0 && u.y - 1 >= 0 && this._map[u.x - 1][u.y - 1] > 0) {
                    this._arr.push({ x: u.x - 1, y: u.y - 1, cb });
                }
                if (u.x + 1 < this._map.length && u.y - 1 >= 0 && this._map[u.x + 1][u.y - 1] > 0) {
                    this._arr.push({ x: u.x + 1, y: u.y - 1, cb });
                }
                if (u.x - 1 >= 0 && u.y < this._map[u.x - 1].length && this._map[u.x - 1][u.y] > 0) {
                    this._arr.push({ x: u.x - 1, y: u.y, cb });
                }
                if (u.x + 1 < this._map.length && u.y < this._map[u.x + 1].length && this._map[u.x + 1][u.y] > 0) {
                    this._arr.push({ x: u.x + 1, y: u.y, cb });
                }
            } else {
                if (u.x - 1 >= 0 && this._map[u.x - 1][u.y] > 0) {
                    this._arr.push({ x: u.x - 1, y: u.y, cb });
                }
                if (u.x + 1 < this._map.length && this._map[u.x + 1][u.y] > 0) {
                    this._arr.push({ x: u.x + 1, y: u.y, cb });
                }
                if (u.x - 1 >= 0 && u.y + 1 < this._map[u.x - 1].length && this._map[u.x - 1][u.y + 1] > 0) {
                    this._arr.push({ x: u.x - 1, y: u.y + 1, cb });
                }
                if (u.x + 1 < this._map.length && u.y + 1 < this._map[u.x + 1].length && this._map[u.x + 1][u.y + 1] > 0) {
                    this._arr.push({ x: u.x + 1, y: u.y + 1, cb });
                }
            }

            if (u.y - 1 >= 0 && this._map[u.x][u.y - 1] > 0) this._arr.push({ x: u.x, y: u.y - 1, cb });
            if (u.y + 1 < this._map[u.x].length && this._map[u.x][u.y + 1] > 0) this._arr.push({ x: u.x, y: u.y + 1, cb });

            this._map[u.x][u.y] *= -1;
            this._rootArr.push(u);
        }

        if (this._arr.length > 0) {
            const p = this._arr.shift();
            const d = this._getUnit(p.x, p.y);
            this._dropIter(d, p.cb);
        } else {
            cb && cb();
        }
    },

    _rootDrop(cb?: Callback) {
        const self = this;
        if (!this._map) {
            cb && cb();
            return;
        }
        if (this._map.length <= 0) {
            cb && cb();
        } else {
            let finished = 0;
            for (let o = 0; o < this._map[0].length; o++) {
                const n = this._getUnit(0, o);
                this._dropIter(n, function () {
                    finished++;
                    if (finished === self._map![0].length) cb && cb();
                });
            }
        }
    },

    _doDrop(cb?: Callback) {
        const self = this;
        this._rootDrop(function () {
            if (!self._map) {
                cb && cb();
                return;
            }
            for (let i = 0; i < self._map.length; i++) {
                for (let n = 0; n < self._map[i].length; n++) {
                    self._map[i][n] = Math.abs(self._map[i][n]);
                    const o = self._getUnit(i, n);
                    if (o.unitId > 0) {
                        const found = _.find(self._rootArr, function (t: Unit) {
                            return t.x === o.x && t.y === o.y;
                        });
                        if (!found) {
                            self._dropList.push(o);
                            self._map[i][n] = 0;
                        }
                    }
                }
            }
            console.log("【掉落泡泡数组>>>>>>】", self._dropList);
            cb && cb();
        });
    },

    _insertDeicing(x: number, y: number, change: number, closeUnit: any) {
        if (!_.find(this._deicingList, function (i: any) { return i.x === x && i.y === y; })) {
            const n = { x, y, change, closeUnit };
            this._deicingList.push(n);
        }
    },

    _doDeicing() {
        const self = this;
        if (this._deicingList.length !== 0) {
            const e: typeof self._deicingList = [];
            this._deicingList.forEach(function (i: any) {
                let skipped = false;
                for (let n = 0; n < self._dropList.length; n++) {
                    if (self._dropList[n].x === i.x && self._dropList[n].y === i.y) {
                        skipped = true;
                        break;
                    }
                }
                for (let a = 0; a < self._eliList.length; a++) {
                    if (self._eliList[a].x === i.x && self._eliList[a].y === i.y) {
                        skipped = true;
                        break;
                    }
                }
                if (!skipped) e.push(i);
            });
            this._deicingList = e;
            this._deicingList.forEach(function (d: any) {
                if (self._map) self._map[d.x][d.y] = d.change;
            });
        }
    },

    checkEliminate(tx: number, ty: number, cb?: Callback<{ eliList: Unit[][]; dropList: Unit[]; deicingList: any[] } | null>) {
        const self = this;
        this._eliList = [];
        this._dropList = [];
        this._deicingList = [];
        this._arr = [];
        this._rootArr = [];
        this._map = StageConfigManager.instance.getMap(true);
        const n = this._getUnit(tx, ty);
        this._eliIter([n], function () {
            let tcount = 0;
            self._eliList.forEach(function (e: Unit[]) { tcount += e.length; });
            if (tcount > 2) {
                self._doDrop(function () {
                    self._doDeicing();
                    const res = { eliList: self._eliList, dropList: self._dropList, deicingList: self._deicingList };
                    StageConfigManager.instance.setMap(self._map);
                    cb && cb(res);
                });
            } else {
                cb && cb(null);
            }
        });
    },

    checkDrop(cb?: Callback<{ eliList: Unit[][]; dropList: Unit[]; deicingList: any[] }>) {
        const self = this;
        this._eliList = [];
        this._dropList = [];
        this._arr = [];
        this._rootArr = [];
        this._map = StageConfigManager.instance.getMap();
        this._doDrop(function () {
            const res = { eliList: self._eliList, dropList: self._dropList, deicingList: [] };
            StageConfigManager.instance.setMap(self._map);
            cb && cb(res);
        });
    },

    getShakePaoPaoes(tx: number, ty: number) {
        const self = this;
        this._map = StageConfigManager.instance.getMap();
        const o = this._getUnit(tx, ty);
        const n = this.getRoundUnits(o);
        _.cloneDeep(n).forEach(function (t: Unit) {
            const ro = self._getUnit(t.x, t.y);
            self.getRoundUnits(ro).forEach(function (r: Unit) {
                const found = _.find(n, function (e: Unit) { return e.x === r.x && e.y === r.y; });
                if (!found) n.push(r);
            });
        });
        if (o.unitId > 0 && !_.find(n, function (t: Unit) { return t.x === o.x && t.y === o.y; })) n.push(o);
        return n;
    },

    getRoundUnits(t: Unit, onlyNormal?: boolean) {
        const i: Unit[] = [];
        if (!this._map) return i;
        if (StageConfigManager.instance.getPaoPaoCount(t.x) === StageConfigManager.instance.getCol()) {
            if (t.x - 1 >= 0 && t.y - 1 >= 0 && t.x - 1 < this._map.length && this._map[t.x - 1][t.y - 1] > 0) {
                const o = this._getUnit(t.x - 1, t.y - 1);
                onlyNormal ? this.isNormalBullet(o.unitId) && i.push(o) : i.push(o);
            }
            if (t.x + 1 < this._map.length && t.y - 1 >= 0 && this._map[t.x + 1][t.y - 1] > 0) {
                const n = this._getUnit(t.x + 1, t.y - 1);
                onlyNormal ? this.isNormalBullet(n.unitId) && i.push(n) : i.push(n);
            }
            if (t.x - 1 >= 0 && t.x - 1 < this._map.length && t.y < this._map[t.x - 1].length && this._map[t.x - 1][t.y] > 0) {
                const a = this._getUnit(t.x - 1, t.y);
                onlyNormal ? this.isNormalBullet(a.unitId) && i.push(a) : i.push(a);
            }
            if (t.x + 1 < this._map.length && t.y < this._map[t.x + 1].length && this._map[t.x + 1][t.y] > 0) {
                const r = this._getUnit(t.x + 1, t.y);
                onlyNormal ? this.isNormalBullet(r.unitId) && i.push(r) : i.push(r);
            }
        } else {
            if (t.x - 1 >= 0 && t.x - 1 < this._map.length && this._map[t.x - 1][t.y] > 0) {
                const s = this._getUnit(t.x - 1, t.y);
                onlyNormal ? this.isNormalBullet(s.unitId) && i.push(s) : i.push(s);
            }
            if (t.x + 1 < this._map.length && this._map[t.x + 1][t.y] > 0) {
                const c = this._getUnit(t.x + 1, t.y);
                onlyNormal ? this.isNormalBullet(c.unitId) && i.push(c) : i.push(c);
            }
            if (t.x - 1 >= 0 && t.x - 1 < this._map.length && t.y + 1 < this._map[t.x - 1].length && this._map[t.x - 1][t.y + 1] > 0) {
                const l = this._getUnit(t.x - 1, t.y + 1);
                onlyNormal ? this.isNormalBullet(l.unitId) && i.push(l) : i.push(l);
            }
            if (t.x + 1 < this._map.length && t.y + 1 < this._map[t.x + 1].length && this._map[t.x + 1][t.y + 1] > 0) {
                const u = this._getUnit(t.x + 1, t.y + 1);
                onlyNormal ? this.isNormalBullet(u.unitId) && i.push(u) : i.push(u);
            }
        }
        if (t.y - 1 >= 0 && t.x < this._map.length && this._map[t.x][t.y - 1] > 0) {
            const h = this._getUnit(t.x, t.y - 1);
            onlyNormal ? this.isNormalBullet(h.unitId) && i.push(h) : i.push(h);
        }
        if (t.x < this._map.length && t.y + 1 < this._map[t.x].length && this._map[t.x][t.y + 1] > 0) {
            const p = this._getUnit(t.x, t.y + 1);
            onlyNormal ? this.isNormalBullet(p.unitId) && i.push(p) : i.push(p);
        }
        return i;
    },

    getRoundCoord(t: Unit) {
        const e: Unit[] = [];
        if (!this._map) return e;
        if (StageConfigManager.instance.getPaoPaoCount(t.x) === StageConfigManager.instance.getCol()) {
            if (t.x - 1 >= 0 && t.y - 1 >= 0) {
                const i = this._getUnit(t.x - 1, t.y - 1);
                e.push(i);
            }
            if (t.y - 1 >= 0) {
                const o = this._getUnit(t.x + 1, t.y - 1);
                e.push(o);
            }
            if (t.x - 1 >= 0 && t.y < StageConfigManager.instance.getCol() - 1) {
                const n = this._getUnit(t.x - 1, t.y);
                e.push(n);
            }
            if (t.y < StageConfigManager.instance.getCol() - 1) {
                const a = this._getUnit(t.x + 1, t.y);
                e.push(a);
            }
        } else {
            if (t.x - 1 >= 0) {
                const r = this._getUnit(t.x - 1, t.y);
                e.push(r);
            }
            if (t.x + 1 >= 0) {
                const s = this._getUnit(t.x + 1, t.y);
                e.push(s);
            }
            if (t.x - 1 >= 0 && t.y + 1 < StageConfigManager.instance.getCol()) {
                const c = this._getUnit(t.x - 1, t.y + 1);
                e.push(c);
            }
            if (t.y + 1 < StageConfigManager.instance.getCol()) {
                const l = this._getUnit(t.x + 1, t.y + 1);
                e.push(l);
            }
        }
        if (t.y - 1 >= 0) {
            const u = this._getUnit(t.x, t.y - 1);
            e.push(u);
        }
        if (t.y + 1 < StageConfigManager.instance.getPaoPaoCount(t.x)) {
            const h = this._getUnit(t.x, t.y + 1);
            e.push(h);
        }
        return e;
    },

    getPropBombZone(t: Unit) {
        const self = this;
        this._map = StageConfigManager.instance.getMap();
        const i = this._getUnit(t.x, t.y);
        const o = this.getRoundCoord(i);
        _.cloneDeep(o).forEach(function (tt: Unit) {
            const iu = self._getUnit(tt.x, tt.y);
            self.getRoundCoord(iu).forEach(function (r: Unit) {
                const found = _.find(o, function (e: Unit) { return e.x === r.x && e.y === r.y; });
                if (!found) o.push(r);
            });
        });
        if (!_.find(o, function (e: Unit) { return e.x === i.x && e.y === i.y; })) o.push(i);
        return o;
    },

    checkEliminatePropBomb(t: Unit, cb?: Callback<{ eliList: Unit[][]; dropList: Unit[]; deicingList: any[] }>) {
        const self = this;
        this._dropList = [];
        this._arr = [];
        this._rootArr = [];
        this._eliList = [];
        this._map = StageConfigManager.instance.getMap();
        const o: Unit[] = [];
        this.getPropBombZone(t).forEach(function (tt: Unit) {
            if (tt.unitId > 0 && !self.isNotCanEli(tt.unitId)) {
                o.push(tt);
                if (self._map) self._map[tt.x][tt.y] = 0;
            }
        });
        if (o.length > 0) this._eliList.push(o);
        this._doDrop(function () {
            const res = { eliList: self._eliList, dropList: self._dropList, deicingList: [] };
            StageConfigManager.instance.setMap(self._map);
            cb && cb(res);
        });
    },

    getPropEliRowZone(t: Unit) {
        const e: Unit[] = [];
        const i = StageConfigManager.instance.getPaoPaoCount(t.x);
        this._map = StageConfigManager.instance.getMap();
        for (let o = 0; o < i; o++) {
            const n = this._getUnit(t.x, o);
            e.push(n);
        }
        return e;
    },

    checkEliminatePropEliRow(t: Unit, cb?: Callback<{ eliList: Unit[][]; dropList: Unit[]; deicingList: any[] }>) {
        const self = this;
        this._dropList = [];
        this._arr = [];
        this._rootArr = [];
        this._eliList = [];
        this._map = StageConfigManager.instance.getMap();
        const o: Unit[] = [];
        this.getPropEliRowZone(t).forEach(function (tt: Unit) {
            if (tt.unitId > 0 && !self.isNotCanEli(tt.unitId)) {
                o.push(tt);
                if (self._map) self._map[tt.x][tt.y] = 0;
            }
        });
        if (o.length > 0) this._eliList.push(o);
        this._doDrop(function () {
            const res = { eliList: self._eliList, dropList: self._dropList, deicingList: [] };
            StageConfigManager.instance.setMap(self._map);
            cb && cb(res);
        });
    },

    getPropSameColorZone(t: Unit, cb?: Callback<Unit[]>) {
        const self = this;
        this._eliList = [];
        this._dropList = [];
        this._deicingList = [];
        this._arr = [];
        this._rootArr = [];
        this._map = StageConfigManager.instance.getMap(true);
        const o: Unit[] = [];
        const n = this._getUnit(t.x, t.y);
        const a = this.getRoundUnits(n);
        a.unshift(n);
        a.forEach(function (tt: Unit) {
            if (tt.unitId > 0 && !self.isNotCanEli(tt.unitId)) o.push(tt);
        });
        const r = this;
        this._eliIter(o, function () {
            let temp: Unit[] = [];
            r._eliList.forEach(function (e: Unit[]) {
                e.forEach(function (ee: Unit) { temp.push(ee); });
            });
            console.log("temp: " + JSON.stringify(temp));
            cb && cb(temp);
        });
    },

    checkEliminatePropSameColor(t: Unit, cb?: Callback<{ eliList: Unit[][]; dropList: Unit[]; deicingList: any[] }>) {
        const self = this;
        this._eliList = [];
        this._dropList = [];
        this._deicingList = [];
        this._arr = [];
        this._rootArr = [];
        this._map = StageConfigManager.instance.getMap(true);
        const o: Unit[] = [];
        const n = this._getUnit(t.x, t.y);
        const a = this.getRoundUnits(n);
        a.unshift(n);
        a.forEach(function (tt: Unit) {
            if (tt.unitId > 0 && !self.isNotCanEli(tt.unitId)) o.push(tt);
        });
        const r = this;
        this._eliIter(o, function () {
            r._doDrop(function () {
                r._doDeicing();
                const res = { eliList: r._eliList, dropList: r._dropList, deicingList: r._deicingList };
                StageConfigManager.instance.setMap(r._map);
                console.log("checkEliminatePropSameColor data: " + JSON.stringify(res));
                cb && cb(res);
            });
        });
    },

    _propArrowZone: null as Unit[] | null,

    setPropArrowZone(t: Unit[]) {
        this._propArrowZone = t;
    },

    getPropArrowZone() {
        return this._propArrowZone;
    },

    checkEliminatePropArrow(cb?: Callback<{ eliList: Unit[][]; dropList: Unit[]; deicingList: any[] }>) {
        const self = this;
        this._eliList = [];
        this._map = StageConfigManager.instance.getMap();
        this._dropList = [];
        this._arr = [];
        this._rootArr = [];
        if (this._propArrowZone && this._map) {
            this._propArrowZone.forEach(function (t: Unit) {
                if (self._map) self._map[t.x][t.y] = 0;
            });
            this._eliList.push(this._propArrowZone);
            this._doDrop(function () {
                const i = { eliList: self._eliList, dropList: self._dropList, deicingList: [] };
                StageConfigManager.instance.setMap(self._map);
                cb && cb(i);
            });
        } else {
            cb && cb({ eliList: [], dropList: [], deicingList: [] });
        }
    },

    checkCoordRoundHasGift(tx: number, ty: number, cb?: Callback<{ eliList: Unit[]; dropList: Unit[]; deicingList: any[] } | null>) {
        const self = this;
        this._map = StageConfigManager.instance.getMap();
        const n = this._getUnit(tx, ty);
        const a = this.getRoundUnits(n);
        this._dropList = [];
        this._rootArr = [];
        const r = _.find(a, function (t: Unit) { return self.isGift(t.unitId); });
        if (r) {
            if (this._map) this._map[r.x][r.y] = 0;
            this._doDrop(function () {
                const t = { eliList: [r], dropList: self._dropList, deicingList: [] };
                StageConfigManager.instance.setMap(self._map);
                cb && cb(t);
            });
        } else {
            cb && cb(null);
        }
        return r;
    },

    checkCoordUpRowHasGift(tx: number, ty: number) {
        const self = this;
        this._map = StageConfigManager.instance.getMap();
        const o = this._getUnit(tx, ty);
        const n: Unit[] = [];
        if (StageConfigManager.instance.getPaoPaoCount(o.x) === StageConfigManager.instance.getCol()) {
            if (o.x - 1 >= 0 && o.y - 1 >= 0 && this._map![o.x - 1][o.y - 1] > 0) {
                const a = this._getUnit(o.x - 1, o.y - 1);
                n.push(a);
            }
            if (o.x - 1 >= 0 && o.y < this._map![o.x - 1].length && this._map![o.x - 1][o.y] > 0) {
                const r = this._getUnit(o.x - 1, o.y);
                n.push(r);
            }
        } else {
            if (o.x - 1 >= 0 && this._map![o.x - 1][o.y] > 0) {
                const s = this._getUnit(o.x - 1, o.y);
                n.push(s);
            }
            if (o.x - 1 >= 0 && o.y + 1 < this._map![o.x - 1].length && this._map![o.x - 1][o.y + 1] > 0) {
                const c = this._getUnit(o.x - 1, o.y + 1);
                n.push(c);
            }
        }
        const l = _.find(n, function (t: Unit) { return self.isGift(t.unitId); });
        if (l) {
            if (this._map) this._map[l.x][l.y] = 0;
            StageConfigManager.instance.setMap(this._map);
        }
        return l;
    },

    checkCoordRoundHasWolfToothBullet(tx: number, ty: number, cb?: Callback<{ eliList: Unit[][]; dropList: Unit[]; deicingList: any[] } | null>) {
        const self = this;
        this._map = StageConfigManager.instance.getMap();
        const n = this._getUnit(tx, ty);
        const a = this.getRoundUnits(n);
        console.log("arr: " + JSON.stringify(a));
        this._eliList = [];
        this._dropList = [];
        this._rootArr = [];
        if (_.find(a, function (t: Unit) { return self.isWolfToothBullet(t.unitId); })) {
            const r = { eliList: [[n]], dropList: this._dropList, deicingList: [] };
            if (this._map) this._map[tx][ty] = 0;
            StageConfigManager.instance.setMap(this._map);
            cb && cb(r);
        } else {
            cb && cb(null);
        }
    },

    checkNotClosedBullet() {
        this._map = StageConfigManager.instance.getMap();
        const t: number[] = [];
        for (let e = 0; e < StageConfigManager.instance.getCol(); e++) {
            for (let i = (this._map ? this._map.length : 0) - 1; i >= 0; i--) {
                if (this._map && e < this._map[i].length && this.isNormalBullet(this._map[i][e])) {
                    t.push(this.getBaseBullet(this._map[i][e]));
                    break;
                }
            }
        }
        if (t.length <= 0) {
            console.error("checkNotClosedBullet arr is error");
            const o = new cc.Event.EventCustom(Events.GAME_WIN);
            cc.director.dispatchEvent(o);
            return 1;
        }
        t.shuffle();
        return t.shift();
    },

    // dynamic properties used in algorithms
    _arr: [] as any[],
    _rootArr: [] as any[]
};

(globalThis as any).StageGameLogic = StageGameLogic;
export default StageGameLogic;