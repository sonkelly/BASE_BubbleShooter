import { PaoPaoManager } from "./PaoPaoManager";
import * as _ from "lodash";

if (!(Array.prototype as any).shuffle) {
    (Array.prototype as any).shuffle = function<T>(): T[] {
        let i = this.length;
        let t: number, e: any;
        while (i) {
            t = Math.floor(Math.random() * i);
            e = this[--i];
            this[i] = this[t];
            this[t] = e;
        }
        return this;
    };
}

interface Unit {
    x: number;
    y: number;
    unitId: number;
    cb?: Function;
    change?: number;
    closeUnit?: any;
}

export default class GameLogic {
    private static _eliList: Unit[] = [];
    private static _dropList: Unit[] = [];
    private static _deicingList: Array<{ x: number; y: number; change: number; closeUnit?: any; }> = [];
    private static _map: number[][] | null = null;
    private static _configData: any = null;
    private static _icebulletDefault: number = 3;
    private static _defaultData: any = {
        balls1: "1,2,3,4,5",
        balls2: "1,2,3,4,5",
        bullet: "5.0",
        rewardp: "1.0",
        row_1: "4.0",
        row_2: "5.0",
        score: "0.0"
    };
    private static _giftID: number = 201;
    private static _arr: Unit[] = [];
    private static _rootArr: Unit[] = [];

    static setConfigData(t: any) {
        this._configData = t;
    }

    static getCurConfig(): any {
        let t = this._defaultData;
        const e = PaoPaoManager.instance.getScore();
        if (!this._configData) return t;
        for (let i = 0; i < this._configData.length; i++) {
            if (i === this._configData.length - 1) {
                if (e > 61100) {
                    t = parseInt((e - 61100) / 1200) % 2 == 0 && i >= 1 ? this._configData[i - 1] : this._configData[i];
                } else {
                    if (e >= parseInt(this._configData[i].score)) t = this._configData[i];
                }
            } else if (e >= parseInt(this._configData[i].score) && e < parseInt(this._configData[i + 1].score)) {
                t = this._configData[i];
                break;
            }
        }
        return t;
    }

    static getStep(): number {
        const t = this.getCurConfig();
        let e = parseInt(t.bullet);
        if (e < 0) e = 0;
        return e;
    }

    static getSigleColorBulletNum(t?: any, e?: number): number {
        t = t || this.getCurConfig();
        return e % 2 == 0 ? parseInt(t.row_2) : parseInt(t.row_1);
    }

    static getSigleColorBulletArr(t?: any): number[] {
        t = t || this.getCurConfig();
        const e = t.balls1.split(",");
        e.forEach((v: string, i: number) => {
            e[i] = parseInt(v) as any;
        });
        return e as any;
    }

    static getSameColorButtletArr(t?: any): number[] {
        t = t || this.getCurConfig();
        const e = t.balls2.split(",");
        e.forEach((v: string, i: number) => {
            e[i] = parseInt(v) as any;
        });
        return e as any;
    }

    static isUseStep(): boolean {
        const t = this.getCurConfig();
        const e = parseInt((1e4 * parseFloat(t.rewardp)).toString());
        return !(PaoPaoManager.instance.random(1, 1e4) <= e);
    }

    static createGift(t: number): number {
        if (6 === t && PaoPaoManager.instance.getLeftTimes("FuDai") > 0) {
            this._giftID = 202;
            return this._giftID;
        } else {
            if (201 === this._giftID) {
                if (PaoPaoManager.instance.getLeftTimes("FuDai") > 0) this._giftID = 202;
            } else {
                this._giftID = 201;
            }
            return this._giftID;
        }
    }

    static getGiftID(): number {
        return this._giftID;
    }

    static isNormalBullet(t: number): boolean {
        return t <= 6 && t > 0;
    }

    static isTargetBullet(): boolean {
        return false;
    }

    static isGift(t: number): boolean {
        return 201 === t || 202 === t;
    }

    static isWolfToothBullet(t: number): boolean {
        return 7 === t;
    }

    static isIceBullet(t: number): boolean {
        return 8 === t;
    }

    static isIronBullet(t: number): boolean {
        return 9 === t;
    }

    static isNotCanEli(t: number): boolean {
        return !(this.isWolfToothBullet(t) === false && this.isIronBullet(t) === false);
    }

    static initMap(t?: number, e?: number[][]): number[][] {
        t = t || PaoPaoManager.instance.getRow();
        e = e || new Array(t);
        const nGap = PaoPaoManager.instance.getGap();
        const aConfig = this.getCurConfig();
        let r: any[] = [];
        let s: any[] = [];
        let c: Array<{ x: number; y: number; }> = [];
        let l: Array<{ x: number; y: number; }> = [];
        let u = 0;
        let h = PaoPaoManager.instance.getCurrTotalRow();
        for (let p = t - 1; p >= 0; p--) {
            const iCount = PaoPaoManager.instance.getPaoPaoCount(p);
            r = [];
            s = [];
            l = _.cloneDeep(c);
            c = [];
            for (let d = 0; d < iCount; d++) r.push(d);
            (r as any).shuffle();
            u = this.getSigleColorBulletNum(aConfig, p);
            for (let f = 0; f < u; f++) s.push(r[f]);
            e[p] = new Array(iCount);
            const inner = (tIdx: number) => {
                if (p < nGap && _.find(s, (ee: any) => ee === tIdx) > -1) {
                    this.insertSingleBullet(p, tIdx, iCount - 1, e as any, aConfig);
                    c.push({ x: p, y: tIdx });
                } else {
                    (e as any)[p][tIdx] = 0;
                }
            };
            for (let m = 0; m < iCount; m++) inner(m);
            this.insertSingleBulletOther(l, e as any, aConfig);
            this.insertSingleBulletLeftAndRight(c, e as any, aConfig);
            if (p < nGap) {
                this.insertSameBullet(p, e as any);
                ++h;
                if ((h % 8 == 0 && 8 !== h) || 6 === h) {
                    (e as any)[p][0] = this.createGift(h);
                }
            }
        }
        PaoPaoManager.instance.setCurrTotalRow(h);
        return e as any;
    }

    static insertSingleBullet(t: number, e: number, i: number, o: number[][], n: any) {
        const a = this.getSigleColorBulletArr(n);
        let r: number[] = [];
        const paoCol = PaoPaoManager.instance.getCol();
        if (i === paoCol) {
            if (t + 1 < o.length && e - 1 >= 0 && o[t + 1][e - 1] > 0) r.push(o[t + 1][e - 1]);
            if (t + 1 < o.length && e < o[t + 1].length && o[t + 1][e] > 0) r.push(o[t + 1][e]);
        } else {
            if (t + 1 < o.length && o[t + 1][e] > 0) r.push(o[t + 1][e]);
            if (t + 1 < o.length && e + 1 < o[t + 1].length && o[t + 1][e + 1] > 0) r.push(o[t + 1][e + 1]);
        }
        if (e - 1 >= 0 && o[t][e - 1] > 0) r.push(o[t][e - 1]);
        if (e + 1 <= i && o[t][e + 1] > 0) r.push(o[t][e + 1]);
        r.forEach((val) => {
            _.remove(a, val);
        });
        (a as any).shuffle();
        o[t][e] = parseInt(a[0]);
    }

    static insertSingleBulletOther(t: Array<{ x: number; y: number; }>, e: number[][], i: any) {
        const oThis = this;
        t.forEach((n) => {
            const aX = n.x, rY = n.y;
            const sCount = PaoPaoManager.instance.getPaoPaoCount(aX);
            const cArr = oThis.getSameColorButtletArr(i);
            let l: number[] = [];
            let u: Array<{ x: number; y: number; }> = [];
            l.push(e[aX][rY]);
            if (sCount === PaoPaoManager.instance.getCol()) {
                if (aX - 1 >= 0 && rY - 1 >= 0) {
                    if (e[aX - 1][rY - 1] > 0) l.push(e[aX - 1][rY - 1]);
                    else {
                        u.push({ x: aX - 1, y: rY - 1 });
                        _.find(t, (tt: any) => tt.x === aX && tt.y === rY - 1) && l.push(e[aX][rY - 1]);
                    }
                }
                if (aX - 1 >= 0 && rY < e[aX - 1].length) {
                    if (e[aX - 1][rY] > 0) l.push(e[aX - 1][rY]);
                    else {
                        u.push({ x: aX - 1, y: rY });
                        _.find(t, (tt: any) => tt.x === aX && tt.y === rY + 1) && l.push(e[aX][rY + 1]);
                    }
                }
            } else {
                if (aX - 1 >= 0) {
                    if (e[aX - 1][rY] > 0) l.push(e[aX - 1][rY]);
                    else {
                        u.push({ x: aX - 1, y: rY });
                        _.find(t, (tt: any) => tt.x === aX && tt.y === rY - 1) && l.push(e[aX][rY - 1]);
                    }
                }
                if (aX - 1 >= 0 && rY + 1 < e[aX - 1].length) {
                    if (e[aX - 1][rY + 1] > 0) l.push(e[aX - 1][rY + 1]);
                    else {
                        u.push({ x: aX - 1, y: rY + 1 });
                        _.find(t, (tt: any) => tt.x === aX && tt.y === rY + 1) && l.push(e[aX][rY + 1]);
                    }
                }
            }
            if (u.length > 0) {
                l.forEach((val) => {
                    _.remove(cArr, val);
                });
                (cArr as any).shuffle();
                if (0 === cArr.length) {
                    console.error("randomArr is error randomArr : " + JSON.stringify(cArr));
                    return;
                }
                u.forEach((pos, idx) => {
                    e[pos.x][pos.y] = cArr[idx] ? parseInt(cArr[idx]) : parseInt(cArr[0]);
                });
            }
        });
    }

    static insertSingleBulletLeftAndRight(t: Array<{ x: number; y: number; }>, e: number[][], i: any) {
        const oThis = this;
        t.forEach((n) => {
            const aX = n.x, rY = n.y;
            const s = oThis.getSameColorButtletArr(i);
            const cCount = PaoPaoManager.instance.getPaoPaoCount(aX);
            let l: number[] = [];
            l.push(e[aX][rY]);
            if (rY - 1 >= 0 && 0 === e[aX][rY - 1]) {
                if (_.find(t, (tt: any) => tt.x === aX && tt.y === rY - 2)) l.push(e[aX][rY - 2]);
                l.forEach((val) => { _.remove(s, val); });
                (s as any).shuffle();
                if (0 === s.length) {
                    console.error("randomArr is error randomArr : " + JSON.stringify(s));
                    // continue in original; here just return
                    return;
                }
                e[aX][rY - 1] = parseInt(s[0]);
            }
            if (rY + 1 < cCount && 0 === e[aX][rY + 1]) {
                if (_.find(t, (tt: any) => tt.x === aX && tt.y === rY + 2)) l.push(e[aX][rY + 2]);
                l.forEach((val) => { _.remove(s, val); });
                (s as any).shuffle();
                if (0 === s.length) {
                    console.error("randomArr is error randomArr : " + JSON.stringify(s));
                    return;
                }
                e[aX][rY + 1] = parseInt(s[0]);
            }
        });
    }

    static insertSameBullet(t: number, e: number[][]) {
        const i = PaoPaoManager.instance.getPaoPaoCount(t);
        for (let o = 0; o < i; o++) {
            const n: number[] = [];
            if (0 === e[t][o]) {
                for (let a = o - 1; a >= 0; a--) {
                    if (e[t][a] > 0) {
                        n.push(e[t][a]);
                        break;
                    }
                }
                for (let r = o + 1; r < i; r++) {
                    if (e[t][r] > 0) {
                        n.push(e[t][r]);
                        break;
                    }
                }
                if (i === PaoPaoManager.instance.getCol()) {
                    if (t + 1 < PaoPaoManager.instance.getRow() && o - 1 >= 0 && e[t + 1][o - 1] > 0 && e[t + 1][o - 1] < 200) n.push(e[t + 1][o - 1]);
                    if (t + 1 < PaoPaoManager.instance.getRow() && o < i - 1 && e[t + 1][o] > 0 && e[t + 1][o - 1] < 200) n.push(e[t + 1][o]);
                } else {
                    if (t + 1 < PaoPaoManager.instance.getRow() && e[t + 1][o] > 0 && e[t + 1][o - 1] < 200) n.push(e[t + 1][o]);
                    if (t + 1 < PaoPaoManager.instance.getRow() && e[t + 1][o + 1] > 0 && e[t + 1][o - 1] < 200) n.push(e[t + 1][o + 1]);
                }
                if (0 === n.length) {
                    console.error("units is error is : " + JSON.stringify(n));
                    continue;
                }
                const s = PaoPaoManager.instance.random(0, n.length - 1);
                e[t][o] = n[s];
            }
        }
    }

    static newRow(t?: number) {
        const e = PaoPaoManager.instance.getMap();
        const i = PaoPaoManager.instance.getRow();
        const o = t || PaoPaoManager.instance.getNewRowNum();
        for (let n = i - 1; n >= 0; n--) {
            const a = PaoPaoManager.instance.getPaoPaoCount(n);
            for (let r = 0; r < a; r++) {
                if (n >= o) {
                    e[n][r] = e[n - o][r];
                }
            }
        }
        this.initMap(o, e);
        PaoPaoManager.instance.setMap(e);
    }

    private static _getUnit(t: number, e: number): Unit {
        return {
            x: t,
            y: e,
            unitId: (this._map as any)[t][e]
        };
    }

    private static _pushUnit(t: number, e: number) {
        const i = this._getUnit(t, e);
        this._eliList.push(i);
        (this._map as any)[t][e] *= 0;
    }

    private static _eliIter(t: Unit, e?: Function) {
        if (t.unitId > 0) {
            const map = this._map as any;
            const paoCol = PaoPaoManager.instance.getCol();
            if (map[t.x].length === paoCol) {
                if (t.x - 1 >= 0 && t.y - 1 >= 0) {
                    if (this.isNormalBullet(t.unitId) && map[t.x - 1][t.y - 1] === t.unitId) {
                        this._arr.push({ x: t.x - 1, y: t.y - 1, cb: e, unitId: map[t.x - 1][t.y - 1] });
                    } else if (this.isIceBullet(map[t.x - 1][t.y - 1])) {
                        if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x - 1, t.y - 1, t.unitId, t);
                        else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x - 1, t.y - 1, this._icebulletDefault, t);
                    }
                }
                if (t.x + 1 < map.length && t.y - 1 >= 0) {
                    if (this.isNormalBullet(t.unitId) && map[t.x + 1][t.y - 1] === t.unitId) {
                        this._arr.push({ x: t.x + 1, y: t.y - 1, cb: e, unitId: map[t.x + 1][t.y - 1] });
                    } else if (this.isIceBullet(map[t.x + 1][t.y - 1])) {
                        if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x + 1, t.y - 1, t.unitId, t);
                        else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x + 1, t.y - 1, this._icebulletDefault, t);
                    }
                }
                if (t.x - 1 >= 0 && t.y < map[t.x - 1].length) {
                    if (this.isNormalBullet(t.unitId) && map[t.x - 1][t.y] === t.unitId) {
                        this._arr.push({ x: t.x - 1, y: t.y, cb: e, unitId: map[t.x - 1][t.y] });
                    } else if (this.isIceBullet(map[t.x - 1][t.y])) {
                        if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x - 1, t.y, t.unitId, t);
                        else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x - 1, t.y, this._icebulletDefault, t);
                    }
                }
                if (t.x + 1 < map.length && t.y < map[t.x + 1].length) {
                    if (this.isNormalBullet(t.unitId) && map[t.x + 1][t.y] === t.unitId) {
                        this._arr.push({ x: t.x + 1, y: t.y, cb: e, unitId: map[t.x + 1][t.y] });
                    } else if (this.isIceBullet(map[t.x + 1][t.y])) {
                        if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x + 1, t.y, t.unitId, t);
                        else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x + 1, t.y, this._icebulletDefault, t);
                    }
                }
            } else {
                if (t.x - 1 >= 0) {
                    if (this.isNormalBullet(t.unitId) && map[t.x - 1][t.y] === t.unitId) {
                        this._arr.push({ x: t.x - 1, y: t.y, cb: e, unitId: map[t.x - 1][t.y] });
                    } else if (this.isIceBullet(map[t.x - 1][t.y])) {
                        if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x - 1, t.y, t.unitId, t);
                        else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x - 1, t.y, this._icebulletDefault, t);
                    }
                }
                if (t.x + 1 < map.length) {
                    if (this.isNormalBullet(t.unitId) && map[t.x + 1][t.y] === t.unitId) {
                        this._arr.push({ x: t.x + 1, y: t.y, cb: e, unitId: map[t.x + 1][t.y] });
                    } else if (this.isIceBullet(map[t.x + 1][t.y])) {
                        if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x + 1, t.y, t.unitId, t);
                        else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x + 1, t.y, this._icebulletDefault, t);
                    }
                }
                if (t.x - 1 >= 0 && t.y + 1 < map[t.x - 1].length) {
                    if (this.isNormalBullet(t.unitId) && map[t.x - 1][t.y + 1] === t.unitId) {
                        this._arr.push({ x: t.x - 1, y: t.y + 1, cb: e, unitId: map[t.x - 1][t.y + 1] });
                    } else if (this.isIceBullet(map[t.x - 1][t.y + 1])) {
                        if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x - 1, t.y + 1, t.unitId, t);
                        else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x - 1, t.y + 1, this._icebulletDefault, t);
                    }
                }
                if (t.x + 1 < map.length && t.y + 1 < map[t.x + 1].length) {
                    if (this.isNormalBullet(t.unitId) && map[t.x + 1][t.y + 1] === t.unitId) {
                        this._arr.push({ x: t.x + 1, y: t.y + 1, cb: e, unitId: map[t.x + 1][t.y + 1] });
                    } else if (this.isIceBullet(map[t.x + 1][t.y + 1])) {
                        if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x + 1, t.y + 1, t.unitId, t);
                        else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x + 1, t.y + 1, this._icebulletDefault, t);
                    }
                }
            }
            if (t.y - 1 >= 0) {
                if (this.isNormalBullet(t.unitId) && map[t.x][t.y - 1] === t.unitId) {
                    this._arr.push({ x: t.x, y: t.y - 1, cb: e, unitId: map[t.x][t.y - 1] });
                } else if (this.isIceBullet(map[t.x][t.y - 1])) {
                    if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x, t.y - 1, t.unitId, t);
                    else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x, t.y - 1, this._icebulletDefault, t);
                }
            }
            if (t.y + 1 < map[t.x].length) {
                if (this.isNormalBullet(t.unitId) && map[t.x][t.y + 1] === t.unitId) {
                    this._arr.push({ x: t.x, y: t.y + 1, cb: e, unitId: map[t.x][t.y + 1] });
                } else if (this.isIceBullet(map[t.x][t.y + 1])) {
                    if (this.isNormalBullet(t.unitId)) this._insertDeicing(t.x, t.y + 1, t.unitId, t);
                    else if (this.isIceBullet(t.unitId)) this._insertDeicing(t.x, t.y + 1, this._icebulletDefault, t);
                }
            }
            this._pushUnit(t.x, t.y);
        }
        if (this._arr.length > 0) {
            const p = this._arr.shift() as Unit;
            const d = this._getUnit(p.x, p.y);
            this._eliIter(d, p.cb);
        } else {
            e && e();
        }
    }

    private static _dropIter(t: Unit, e?: Function) {
        if (t.unitId > 0) {
            const map = this._map as any;
            const paoCol = PaoPaoManager.instance.getCol();
            if (map[t.x].length === paoCol) {
                if (t.x - 1 >= 0 && t.y - 1 >= 0 && map[t.x - 1][t.y - 1] > 0) this._arr.push({ x: t.x - 1, y: t.y - 1, cb: e, unitId: map[t.x - 1][t.y - 1] });
                if (t.x + 1 < map.length && t.y - 1 >= 0 && map[t.x + 1][t.y - 1] > 0) this._arr.push({ x: t.x + 1, y: t.y - 1, cb: e, unitId: map[t.x + 1][t.y - 1] });
                if (t.x - 1 >= 0 && t.y < map[t.x - 1].length && map[t.x - 1][t.y] > 0) this._arr.push({ x: t.x - 1, y: t.y, cb: e, unitId: map[t.x - 1][t.y] });
                if (t.x + 1 < map.length && t.y < map[t.x + 1].length && map[t.x + 1][t.y] > 0) this._arr.push({ x: t.x + 1, y: t.y, cb: e, unitId: map[t.x + 1][t.y] });
            } else {
                if (t.x - 1 >= 0 && map[t.x - 1][t.y] > 0) this._arr.push({ x: t.x - 1, y: t.y, cb: e, unitId: map[t.x - 1][t.y] });
                if (t.x + 1 < map.length && map[t.x + 1][t.y] > 0) this._arr.push({ x: t.x + 1, y: t.y, cb: e, unitId: map[t.x + 1][t.y] });
                if (t.x - 1 >= 0 && t.y + 1 < map[t.x - 1].length && map[t.x - 1][t.y + 1] > 0) this._arr.push({ x: t.x - 1, y: t.y + 1, cb: e, unitId: map[t.x - 1][t.y + 1] });
                if (t.x + 1 < map.length && t.y + 1 < map[t.x + 1].length && map[t.x + 1][t.y + 1] > 0) this._arr.push({ x: t.x + 1, y: t.y + 1, cb: e, unitId: map[t.x + 1][t.y + 1] });
            }
            if (t.y - 1 >= 0 && map[t.x][t.y - 1] > 0) this._arr.push({ x: t.x, y: t.y - 1, cb: e, unitId: map[t.x][t.y - 1] });
            if (t.y + 1 < map[t.x].length && map[t.x][t.y + 1] > 0) this._arr.push({ x: t.x, y: t.y + 1, cb: e, unitId: map[t.x][t.y + 1] });
            map[t.x][t.y] *= -1;
            this._rootArr.push(t);
        }
        if (this._arr.length > 0) {
            const p = this._arr.shift() as Unit;
            const d = this._getUnit(p.x, p.y);
            this._dropIter(d, p.cb);
        } else {
            e && e();
        }
    }

    private static _rootDrop(t?: Function) {
        if (!this._map || this._map.length <= 0) {
            t && t();
        } else {
            let i = 0;
            for (let o = 0; o < this._map[0].length; o++) {
                const n = this._getUnit(0, o);
                this._dropIter(n, () => {
                    ++i === (this._map as any)[0].length && t && t();
                });
            }
        }
    }

    private static _doDrop(t?: Function) {
        this._rootDrop(() => {
            for (let i = 0; i < (this._map as any).length; i++) {
                for (let n = 0; n < (this._map as any)[i].length; n++) {
                    (this._map as any)[i][n] = Math.abs((this._map as any)[i][n]);
                    const o = this._getUnit(i, n);
                    if (o.unitId > 0 && !_.find(this._rootArr, (rr: any) => rr.x === o.x && rr.y === o.y)) {
                        this._dropList.push(o);
                        (this._map as any)[i][n] = 0;
                    }
                }
            }
            t && t();
        });
    }

    private static _insertDeicing(t: number, e: number, i: number, o: any) {
        if (!_.find(this._deicingList, (ii: any) => ii.x === t && ii.y === e)) {
            this._deicingList.push({ x: t, y: e, change: i, closeUnit: o });
        }
    }

    private static _doDeicing() {
        if (0 !== this._deicingList.length) {
            const e: typeof this._deicingList = [];
            this._deicingList.forEach((i) => {
                let oFlag = false;
                for (let n = 0; n < this._dropList.length; n++) {
                    if (this._dropList[n].x === i.x && this._dropList[n].y === i.y) {
                        oFlag = true;
                        break;
                    }
                }
                for (let a = 0; a < this._eliList.length; a++) {
                    if (this._eliList[a].x === i.x && this._eliList[a].y === i.y) {
                        oFlag = true;
                        break;
                    }
                }
                if (!oFlag) e.push(i);
            });
            this._deicingList = e;
            this._deicingList.forEach((d) => {
                (this._map as any)[d.x][d.y] = d.change;
            });
        }
    }

    static checkEliminate(t: number, e: number, i?: Function) {
        this._eliList = [];
        this._dropList = [];
        this._deicingList = [];
        this._arr = [];
        this._rootArr = [];
        this._map = PaoPaoManager.instance.getMap(true);
        const n = this._getUnit(t, e);
        this._eliIter(n, () => {
            if (this._eliList.length > 2) {
                this._doDrop(() => {
                    this._doDeicing();
                    const res = {
                        eliList: this._eliList,
                        dropList: this._dropList,
                        deicingList: this._deicingList
                    };
                    PaoPaoManager.instance.setMap(this._map);
                    i && i(res);
                });
            } else {
                i && i(null);
            }
        });
    }

    static checkDrop(t?: Function) {
        this._eliList = [];
        this._dropList = [];
        this._arr = [];
        this._rootArr = [];
        this._map = PaoPaoManager.instance.getMap();
        this._doDrop(() => {
            const res = {
                eliList: this._eliList,
                dropList: this._dropList
            };
            PaoPaoManager.instance.setMap(this._map);
            t && t(res);
        });
    }

    static getShakePaoPaoes(t: number, e: number) {
        this._map = PaoPaoManager.instance.getMap();
        const o = this._getUnit(t, e);
        const n = this.getRoundUnits(o);
        _.cloneDeep(n).forEach((unit: Unit) => {
            const uu = this._getUnit(unit.x, unit.y);
            this.getRoundUnits(uu).forEach((u2: Unit) => {
                if (!_.find(n, (nn: any) => nn.x === u2.x && nn.y === u2.y)) n.push(u2);
            });
        });
        if (!_.find(n, (nn: any) => nn.x === o.x && nn.y === o.y)) n.push(o);
        return n;
    }

    static getRoundUnits(t: Unit, e?: boolean): Unit[] {
        const i: Unit[] = [];
        const map = this._map as any;
        if (map[t.x] && map[t.x].length === PaoPaoManager.instance.getCol()) {
            if (t.x - 1 >= 0 && t.y - 1 >= 0 && map[t.x - 1][t.y - 1] > 0) {
                const o = this._getUnit(t.x - 1, t.y - 1);
                e ? this.isNormalBullet(o.unitId) && i.push(o) : i.push(o);
            }
            if (t.x + 1 < map.length && t.y - 1 >= 0 && map[t.x + 1][t.y - 1] > 0) {
                const n = this._getUnit(t.x + 1, t.y - 1);
                e ? this.isNormalBullet(n.unitId) && i.push(n) : i.push(n);
            }
            if (t.x - 1 >= 0 && t.y < map[t.x - 1].length && map[t.x - 1][t.y] > 0) {
                const a = this._getUnit(t.x - 1, t.y);
                e ? this.isNormalBullet(a.unitId) && i.push(a) : i.push(a);
            }
            if (t.x + 1 < map.length && t.y < map[t.x + 1].length && map[t.x + 1][t.y] > 0) {
                const r = this._getUnit(t.x + 1, t.y);
                e ? this.isNormalBullet(r.unitId) && i.push(r) : i.push(r);
            }
        } else if (map[t.x] && map[t.x].length < PaoPaoManager.instance.getCol()) {
            if (t.x - 1 >= 0 && map[t.x - 1][t.y] > 0) {
                const s = this._getUnit(t.x - 1, t.y);
                e ? this.isNormalBullet(s.unitId) && i.push(s) : i.push(s);
            }
            if (t.x + 1 < map.length && map[t.x + 1][t.y] > 0) {
                const c = this._getUnit(t.x + 1, t.y);
                e ? this.isNormalBullet(c.unitId) && i.push(c) : i.push(c);
            }
            if (t.x - 1 >= 0 && t.y + 1 < map[t.x - 1].length && map[t.x - 1][t.y + 1] > 0) {
                const l = this._getUnit(t.x - 1, t.y + 1);
                e ? this.isNormalBullet(l.unitId) && i.push(l) : i.push(l);
            }
            if (t.x + 1 < map.length && t.y + 1 < map[t.x + 1].length && map[t.x + 1][t.y + 1] > 0) {
                const u = this._getUnit(t.x + 1, t.y + 1);
                e ? this.isNormalBullet(u.unitId) && i.push(u) : i.push(u);
            }
        }
        if (t.y - 1 >= 0 && map[t.x][t.y - 1] > 0) {
            const h = this._getUnit(t.x, t.y - 1);
            e ? this.isNormalBullet(h.unitId) && i.push(h) : i.push(h);
        }
        if (t.y + 1 < map[t.x].length && map[t.x][t.y + 1] > 0) {
            const p = this._getUnit(t.x, t.y + 1);
            e ? this.isNormalBullet(p.unitId) && i.push(p) : i.push(p);
        }
        return i;
    }

    static getRoundCoord(t: Unit) {
        const e: Unit[] = [];
        const map = this._map as any;
        if (map[t.x] && map[t.x].length === PaoPaoManager.instance.getCol()) {
            if (t.x - 1 >= 0 && t.y - 1 >= 0) e.push(this._getUnit(t.x - 1, t.y - 1));
            if (t.x + 1 < map.length && t.y - 1 >= 0) e.push(this._getUnit(t.x + 1, t.y - 1));
            if (t.x - 1 >= 0 && t.y < map[t.x - 1].length) e.push(this._getUnit(t.x - 1, t.y));
            if (t.x + 1 < map.length && t.y < map[t.x + 1].length) e.push(this._getUnit(t.x + 1, t.y));
        } else if (map[t.x] && map[t.x].length < PaoPaoManager.instance.getCol()) {
            if (t.x - 1 >= 0) e.push(this._getUnit(t.x - 1, t.y));
            if (t.x + 1 < map.length) e.push(this._getUnit(t.x + 1, t.y));
            if (t.x - 1 >= 0 && t.y + 1 < map[t.x - 1].length) e.push(this._getUnit(t.x - 1, t.y + 1));
            if (t.x + 1 < map.length && t.y + 1 < map[t.x + 1].length) e.push(this._getUnit(t.x + 1, t.y + 1));
        }
        if (t.y - 1 >= 0) e.push(this._getUnit(t.x, t.y - 1));
        if (t.y + 1 < map[t.x].length) e.push(this._getUnit(t.x, t.y + 1));
        return e;
    }

    static getPropBombZone(t: Unit) {
        this._map = PaoPaoManager.instance.getMap();
        const i = this._getUnit(t.x, t.y);
        const o = this.getRoundCoord(i);
        _.cloneDeep(o).forEach((unit: Unit) => {
            const uu = this._getUnit(unit.x, unit.y);
            this.getRoundCoord(uu).forEach((u2: Unit) => {
                if (!_.find(o, (ee: any) => ee.x === u2.x && ee.y === u2.y)) o.push(u2);
            });
        });
        if (!_.find(o, (ee: any) => ee.x === i.x && ee.y === i.y)) o.push(i);
        return o;
    }

    static checkEliminatePropBomb(t: Unit, e?: Function) {
        this._dropList = [];
        this._arr = [];
        this._rootArr = [];
        this._eliList = [];
        this._map = PaoPaoManager.instance.getMap();
        this.getPropBombZone(t).forEach((u: Unit) => {
            if (u.unitId > 0 && !this.isNotCanEli(u.unitId)) this._eliList.push(u);
        });
        this._eliList.forEach((u) => {
            (this._map as any)[u.x][u.y] = 0;
        });
        this._doDrop(() => {
            const res = { eliList: this._eliList, dropList: this._dropList };
            PaoPaoManager.instance.setMap(this._map);
            e && e(res);
        });
    }

    static getPropEliRowZone(t: cc.Vec2 | cc.Vec3) {
        const e: Unit[] = [];
        const i = PaoPaoManager.instance.getPaoPaoCount(t.x);
        this._map = PaoPaoManager.instance.getMap();
        for (let o = 0; o < i; o++) {
            e.push(this._getUnit(t.x, o));
        }
        return e;
    }

    static checkEliminatePropEliRow(t: cc.Vec2 | cc.Vec3, e?: Function) {
        this._dropList = [];
        this._arr = [];
        this._rootArr = [];
        this._eliList = [];
        this._map = PaoPaoManager.instance.getMap();
        this.getPropEliRowZone(t).forEach((u) => {
            if (u.unitId > 0 && !this.isNotCanEli(u.unitId)) this._eliList.push(u);
        });
        this._eliList.forEach((u) => {
            (this._map as any)[u.x][u.y] = 0;
        });
        this._doDrop(() => {
            const res = { eliList: this._eliList, dropList: this._dropList };
            PaoPaoManager.instance.setMap(this._map);
            e && e(res);
        });
    }

    static getPropSameColorZone(t: { x: number; y: number; }, e?: Function) {
        this._eliList = [];
        this._dropList = [];
        this._deicingList = [];
        this._arr = [];
        this._rootArr = [];
        this._map = PaoPaoManager.instance.getMap(true);
        const o = this._getUnit(t.x, t.y);
        let n = 0;
        const a = this.getRoundUnits(o);
        a.forEach((u) => {
            if (u.unitId > 0 && !this.isNotCanEli(u.unitId)) this._eliList.push(u);
        });
        this._eliList.push(o);
        const rThis = this;
        const done = () => {
            if (++n === a.length) {
                const tList: Unit[] = [];
                rThis._eliList.forEach((ee) => {
                    if (!_.find(tList, (tt: any) => tt.x === ee.x && tt.y === ee.y)) tList.push(ee);
                });
                e && e(tList);
            }
        };
        a.forEach((u) => {
            if (this.isNotCanEli(u.unitId)) done();
            else this._eliIter(u, () => { done(); });
        });
    }

    static checkEliminatePropSameColor(t: { x: number; y: number; }, e?: Function) {
        this._eliList = [];
        this._dropList = [];
        this._deicingList = [];
        this._arr = [];
        this._rootArr = [];
        this._map = PaoPaoManager.instance.getMap(true);
        const o = this._getUnit(t.x, t.y);
        let n = 0;
        const a = this.getRoundUnits(o);
        a.unshift(o);
        a.forEach((u) => {
            if (u.unitId > 0 && !this.isNotCanEli(u.unitId)) this._eliList.push(u);
        });
        const rThis = this;
        const s = () => {
            ++n === a.length && rThis._doDrop(() => {
                rThis._doDeicing();
                const tArr: Unit[] = [];
                rThis._eliList.forEach((ee) => {
                    if (!_.find(tArr, (tt: any) => tt.x === ee.x && tt.y === ee.y)) {
                        tArr.push(ee);
                        (rThis._map as any)[ee.x][ee.y] = 0;
                    }
                });
                const res = { eliList: tArr, dropList: rThis._dropList, deicingList: rThis._deicingList };
                PaoPaoManager.instance.setMap(rThis._map);
                e && e(res);
            });
        };
        a.forEach((u) => {
            if (this.isNotCanEli(u.unitId)) s();
            else this._eliIter(u, () => { s(); });
        });
    }

    private static _propArrowZone: Unit[] | null = null;

    static setPropArrowZone(t: Unit[]) {
        this._propArrowZone = t;
    }

    static getPropArrowZone() {
        return this._propArrowZone;
    }

    static checkEliminatePropArrow(t?: Function) {
        this._map = PaoPaoManager.instance.getMap();
        this._dropList = [];
        this._arr = [];
        this._rootArr = [];
        if (this._propArrowZone) {
            this._propArrowZone.forEach((u) => {
                (this._map as any)[u.x][u.y] = 0;
            });
        }
        this._doDrop(() => {
            const res = { eliList: this._propArrowZone, dropList: this._dropList };
            PaoPaoManager.instance.setMap(this._map);
            t && t(res);
        });
    }

    static checkCoordRoundHasGift(t: number, e: number, i?: Function) {
        this._map = PaoPaoManager.instance.getMap();
        const n = this._getUnit(t, e);
        const a = this.getRoundUnits(n);
        this._dropList = [];
        this._rootArr = [];
        const r = _.find(a, (unit: Unit) => this.isGift(unit.unitId));
        if (r) {
            (this._map as any)[r.x][r.y] = 0;
            this._doDrop(() => {
                const res = { eliList: [r], dropList: this._dropList };
                PaoPaoManager.instance.setMap(this._map);
                i && i(res);
            });
        } else {
            i && i(null);
        }
        return r;
    }

    static checkCoordUpRowHasGift(t: number, e: number) {
        this._map = PaoPaoManager.instance.getMap();
        const o = this._getUnit(t, e);
        const n: Unit[] = [];
        if (PaoPaoManager.instance.getPaoPaoCount(o.x) === PaoPaoManager.instance.getCol()) {
            if (o.x - 1 >= 0 && o.y - 1 >= 0 && this._map![o.x - 1][o.y - 1] > 0) n.push(this._getUnit(o.x - 1, o.y - 1));
            if (o.x - 1 >= 0 && o.y < this._map![o.x - 1].length && this._map![o.x - 1][o.y] > 0) n.push(this._getUnit(o.x - 1, o.y));
        } else {
            if (o.x - 1 >= 0 && this._map![o.x - 1][o.y] > 0) n.push(this._getUnit(o.x - 1, o.y));
            if (o.x - 1 >= 0 && o.y + 1 < this._map![o.x - 1].length && this._map![o.x - 1][o.y + 1] > 0) n.push(this._getUnit(o.x - 1, o.y + 1));
        }
        const l = _.find(n, (unit: Unit) => this.isGift(unit.unitId));
        if (l) {
            (this._map as any)[l.x][l.y] = 0;
            PaoPaoManager.instance.setMap(this._map);
        }
        return l;
    }

    static checkCoordRoundHasWolfToothBullet(t: number, e: number, i?: Function) {
        this._map = PaoPaoManager.instance.getMap();
        const n = this._getUnit(t, e);
        const a = this.getRoundUnits(n);
        this._eliList = [];
        this._dropList = [];
        this._rootArr = [];
        if (_.find(a, (u: Unit) => this.isWolfToothBullet(u.unitId))) {
            const r = { eliList: [n], dropList: this._dropList };
            (this._map as any)[t][e] = 0;
            PaoPaoManager.instance.setMap(this._map);
            i && i(r);
        } else {
            i && i(null);
        }
    }

    static checkNotClosedBullet() {
        this._map = PaoPaoManager.instance.getMap();
        const tArr: number[] = [];
        for (let e = 0; e < PaoPaoManager.instance.getDeadRow(); e++) {
            const count = PaoPaoManager.instance.getPaoPaoCount(e);
            for (let o = 0; o < (this._map as any)[e].length; o++) {
                const val = (this._map as any)[e][o];
                if (val <= 0 || val > 6) continue;
                if (count === PaoPaoManager.instance.getCol()) {
                    if (e + 1 < (this._map as any).length && o - 1 >= 0 && 0 == (this._map as any)[e + 1][o - 1]) {
                        tArr.push((this._map as any)[e][o]);
                        continue;
                    }
                    if (e + 1 < (this._map as any).length && o < (this._map as any)[e + 1].length && 0 == (this._map as any)[e + 1][o]) tArr.push((this._map as any)[e][o]);
                } else {
                    if (e + 1 < (this._map as any).length && 0 == (this._map as any)[e + 1][o]) {
                        tArr.push((this._map as any)[e][o]);
                        continue;
                    }
                    if (e + 1 < (this._map as any).length && o + 1 < (this._map as any)[e + 1].length && 0 == (this._map as any)[e + 1][o + 1]) tArr.push((this._map as any)[e][o]);
                }
            }
        }
        (tArr as any).shuffle();
        if (tArr.length <= 0) {
            console.error("checkNotClosedBullet arr is error");
            return 1;
        } else {
            return tArr.shift();
        }
    }
}