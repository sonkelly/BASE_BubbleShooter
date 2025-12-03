import { PrefabMgr } from "./PrefabMgr";
import { StoreMgr } from "./StoreMgr";
import { GameCfg } from "./GameCfg";
//import "./PaoPaoUtil";
import tuziconfig from "./tuziconfig";
import GameLogic from "./GameLogic";
import { Events } from "./Events";
import * as _ from "lodash";
import { StageConfigManager } from "./StageConfigManager";
const { EventCustom } = cc.Event;

class PaoPaoManager {
    // singleton
    public static instance: PaoPaoManager = new PaoPaoManager();

    // Pools & prefabs
    private _paopaoPool: cc.NodePool | null = null;
    private _paopaoPrefab: any = null;
    private _pointPool: cc.NodePool | null = null;
    private _pointPrefab: any = null;
    private _ringsPool: cc.NodePool | null = null;
    private _ringsPrefab: any = null;

    // map config
    private _col: number = 11;
    private _row: number = 20;
    private _map: any = null;
    private _gap: number = 7;
    private _deadGap: number = 13;
    public paopaoDiamete: number = 68;
    private _eliPaoPaoSc: number = 10;
    private _dropPaoPaoSc: number = 20;
    private _newRow: number = 2;
    private _leastLimit: number = 41;
    private _leastRow: number = 5;
    private _kinds: number = 5;
    private _heighestScore: number = 0;
    public add_sc_audio_limit: number = 6;
    public relife_row: number = 8;
    private _isSave: boolean = false;
    private _dangerousGap: number = 4500;
    private _diamond: number = 0;
    private _propGetNumDefault: number = 2;

    public rewardScDis = {
        GOOD: 60,
        GREAT: 100,
        EXCELLENT: 160
    };

    public propId = {
        BOMB: 1001,
        COLOR: 1002,
        ARROW: 1003,
        ROWELI: 1004,
        Gold: 9001
    };

    public propName: Record<string, string> = {
        1001: "爆弹",
        1002: "魔力球",
        1003: "激光球",
        1004: "消一行"
    };

    public propNum: Record<string, number> = {
        1001: 0,
        1002: 0,
        1003: 0,
        1004: 0
    };

    public propRandomLv: Record<string, number> = {
        1001: 0.47,
        1002: 0.42,
        1003: 0.05,
        1004: 0.06
    };

    // internal
    private _lastMap: any[] = [];
    private interval: any = null;
    private _updateRankTimer: any = null;
    private _rate: Array<{ id: number; w: number }> = [];
    private _shareMutex: Record<string, string> = {};
    private _pointPathStyle: string = "Short";
    private _maxComboCount: number = 5;
    private _curComboCount: number = 0;
    private _longLineCount: number = 0;
    private _longLineMaxUseCount: number = 10;
    private _getLongLineNum: number = 0;
    private _listInfo: any[] = [
        {
            id: "1002",
            index: 1,
            name: "魔力球",
            limitBuy: 10,
            price: 20,
            icon: "prop_same_color",
            showName: true
        },
        {
            id: "1001",
            index: 2,
            name: "爆弹",
            limitBuy: 10,
            price: 30,
            icon: "prop_bomb",
            showName: true
        },
        {
            id: "1003",
            index: 3,
            name: "激光球",
            limitBuy: 10,
            price: 40,
            icon: "prop_arrow",
            showName: true
        },
        {
            id: "1004",
            index: 4,
            name: "消一行",
            limitBuy: 10,
            price: 40,
            icon: "prop_row_eli",
            showName: true
        },
        {
            id: "2001",
            index: 5,
            name: "30元话费",
            limitBuy: 1,
            price: 3000,
            icon: "cardShop_list_4",
            showName: false
        },
        {
            id: "2002",
            index: 6,
            name: "50元话费",
            limitBuy: 1,
            price: 5000,
            icon: "cardShop_list_5",
            showName: false
        },
        {
            id: "2003",
            index: 7,
            name: "100元话费",
            limitBuy: 1,
            price: 10000,
            icon: "cardShop_list_6",
            showName: false
        },
        {
            id: "2004",
            index: 8,
            name: "200元话费",
            limitBuy: 1,
            price: 20000,
            icon: "cardShop_list_7",
            showName: false
        },
        {
            id: "2005",
            index: 9,
            name: "小猪佩奇",
            limitBuy: 1,
            price: 8800,
            icon: "cardShop_list_8",
            showName: true
        },
        {
            id: "2006",
            index: 10,
            name: "变形金刚",
            limitBuy: 1,
            price: 12800,
            icon: "cardShop_list_9",
            showName: true
        }
    ];

    private _cardCanGetToday: number = 0;
    private _updateByDayMudle: Record<string, string> = {
        FuDai: "福袋",
        CardShop: "福卡商城",
        shareTimes: "分享次数"
    };
    private _leftTimes: Record<string, any> = {};
    private _taskList: any[] | null = null;
    private _gameDays: number = 1;
    private _dangerousTipScore: number = 0;

    // gameplay state
    private _paoTaPaoPao: number = 0;
    private _heziPaoPao: number = 0;
    private _eliMutex: boolean = false;

    private _score: number = 0;
    private _step: number = 0;
    private _diamond: number = 0;
    private _fuCardNum: number = 0;
    private _totalRow: number = 0;
    private _curRelifeNum: number = 3;

    private _propRewardNum: Record<string, number> = {};

    constructor() {
        // load config data into GameLogic
        GameLogic.setConfigData(tuziconfig);
    }

    init() {
        this._lastMap = [];
        this._heighestScore = parseInt(StoreMgr.getInstance().getHighestScore());
        if (this._heighestScore > 0) this.updateRankScore();
        this._isSave = StoreMgr.getInstance().hasSave();
        this._diamond = parseInt(StoreMgr.getInstance().getDiamondNum());
        this._fuCardNum = parseInt(StoreMgr.getInstance().getFuCardNum());
        this.initCanGetCardsToday();
        this.loadConfigJson();
        this.initAllMdlLeftTimes();
        this.addGameDays();
    }

    hasSaveGame(): boolean {
        return this._isSave;
    }

    setGameSave(t: boolean) {
        this._isSave = t;
        StoreMgr.getInstance().setSave(t);
    }

    reset() {
        this.resetStep();
        this.setScore(0);
        this.setCurrRelifeNum(3);
        this.setCurrTotalRow(0);
        this.setDangerousScore(0);
        this.setLongLineCount(0);
        this.setComboCount(0);
        this.resetPropsRewardNum();
        this._newMap();
        this.setPaoTaPaoPao(GameLogic.checkNotClosedBullet());
        this.setHeziPaoPao(GameLogic.checkNotClosedBullet());
    }

    continueGame() {
        this._paoTaPaoPao = parseInt(StoreMgr.getInstance().getPaoTaPaoPao());
        this._heziPaoPao = parseInt(StoreMgr.getInstance().getHeZiPaoPao());
        this._score = parseInt(StoreMgr.getInstance().getCurrScore());
        this._step = parseInt(StoreMgr.getInstance().getCurrStep());
        this._curRelifeNum = parseInt(StoreMgr.getInstance().getCurrRelifeNum());
        this._totalRow = parseInt(StoreMgr.getInstance().getCurrTotalRow());
        this._dangerousTipScore = parseInt(StoreMgr.getInstance().getDangerousTipScore());
        this._longLineCount = parseInt(StoreMgr.getInstance().getLongLineCount());
        this.setComboCount(parseInt(StoreMgr.getInstance().getCurrCombCount()));
        this.readPropsRewardNum();
        this._oldMap();
    }

    reLife() {
        for (let t = this.relife_row; t < this._row; t++) {
            const e = this.getPaoPaoCount(t);
            for (let i = 0; i < e; i++) {
                this._map[t][i] = 0;
            }
        }
        this.setMap(this._map);
        this.useRelifeNum();
    }

    private _newMap() {
        this._map = GameLogic.initMap();
        this.setMap(this._map);
    }

    private _oldMap() {
        if (StoreMgr.getInstance().hasSave()) {
            try {
                this._map = JSON.parse(StoreMgr.getInstance().getCurrMap());
            } catch (e) {
                this.reset();
            }
        }
    }

    getMap(clone: boolean = false) {
        return clone ? _.cloneDeep(this._map) : this._map;
    }

    setMap(t: any) {
        this.setLastMap();
        this._map = t;
        StoreMgr.getInstance().saveCurrMap(JSON.stringify(t));
    }

    getLastMap() {
        return this._lastMap;
    }

    setLastMap() {
        this._lastMap = this.getMap(true);
    }

    insertMap(t: number, e: number, i: number) {
        this._map[t][e] = i;
        this.setMap(this._map);
    }

    getCol() {
        return this._col;
    }

    getRow() {
        return this._row;
    }

    getPaoPaoCount(t: number) {
        return t % 2 === 0 ? this._col : this._col - 1;
    }

    getNewRowNum() {
        return this._newRow;
    }

    getLeastLimitCount() {
        return this._leastLimit;
    }

    getLeastRow() {
        return this._leastRow;
    }

    getGap() {
        return this._gap;
    }

    random(t: number, e: number) {
        Math.random();
        Math.random();
        return Math.round(Math.random() * (e - t) + t);
    }

    setPaoPaoPrefab(t: any) {
        this._paopaoPrefab = t;
    }

    createPaoPaoPool() {
        const t = this;
        this._paopaoPool = new cc.NodePool();
        if (this._paopaoPrefab) {
            this.pushPaoPaoPool();
        } else {
            PrefabMgr.instance.loadPrefab("prefab/paopao", function (e: any) {
                if (e) {
                    t._paopaoPrefab = e;
                    t.pushPaoPaoPool();
                }
            });
        }
    }

    pushPaoPaoPool() {
        const t = this;
        this.interval = setInterval(function () {
            if (t._paopaoPool && t._paopaoPool.size() !== t._col * t._deadGap) {
                const e = cc.instantiate(t._paopaoPrefab);
                t._paopaoPool!.put(e);
            } else {
                clearInterval(t.interval);
            }
        }, 200);
    }

    clearPaoPaoPoolInterval() {
        if (this.interval) {
            clearInterval(this.interval);
        }
    }

    destroyPaoPao(t: any) {
        StageConfigManager.instance._paopaoPool && StageConfigManager.instance._paopaoPool.put(t);
    }

    getPaoPao() {
        if (StageConfigManager.instance._paopaoPool && StageConfigManager.instance._paopaoPool.size() > 0) {
            return StageConfigManager.instance._paopaoPool.get();
        } else {
            return cc.instantiate(StageConfigManager.instance._paopaoPrefab);
        }
    }

    createPointPool() {
        const t = this;
        this._pointPool = new cc.NodePool();
        PrefabMgr.instance.loadPrefab("prefab/point", function (e: any) {
            if (e) {
                t._pointPrefab = e;
                const i = cc.instantiate(t._pointPrefab);
                t._pointPool!.put(i);
            }
        });
    }

    getPathPoint() {
        if (StageConfigManager.instance._pointPool && StageConfigManager.instance._pointPool.size() > 0) {
            return StageConfigManager.instance._pointPool.get();
        } else {
            return cc.instantiate(StageConfigManager.instance._pointPrefab);
        }
    }

    destroyPathPoint(t: any) {
        StageConfigManager.instance._pointPool && StageConfigManager.instance._pointPool.put(t);
    }

    createRingsPool() {
        const t = this;
        this._ringsPool = new cc.NodePool();
        PrefabMgr.instance.loadPrefab("prefab/paopaoRing", function (e: any) {
            if (e) {
                t._ringsPrefab = e;
                for (let i = 0; i < 30; i++) {
                    const o = cc.instantiate(t._ringsPrefab);
                    t._ringsPool!.put(o);
                }
            }
        });
    }

    getRing() {
        let t: any = null;
        if (StageConfigManager.instance._ringsPool && StageConfigManager.instance._ringsPool.size() > 0) {
            t = StageConfigManager.instance._ringsPool.get();
        } else {
            t = cc.instantiate(StageConfigManager.instance._ringsPrefab);
            console.error("getRing()");
        }
        return t;
    }

    destroyRing(t: any) {
        StageConfigManager.instance._ringsPool && StageConfigManager.instance._ringsPool.put(t);
    }

    // paoTa & hezi storage
    getPaoTaPaoPao() {
        return this._paoTaPaoPao;
    }

    setPaoTaPaoPao(t: number) {
        this._paoTaPaoPao = t;
        StoreMgr.getInstance().savePaoTaPaoPao(t);
    }

    getHeziPaoPao() {
        return this._heziPaoPao;
    }

    setHeziPaoPao(t: number) {
        this._heziPaoPao = t;
        StoreMgr.getInstance().saveHeZiPaoPao(t);
    }

    changePaoPao() {
        const t = this.getPaoTaPaoPao();
        this.setPaoTaPaoPao(this.getHeziPaoPao());
        this.setHeziPaoPao(t);
    }

    usePaoPao() {
        this.setPaoTaPaoPao(this.getHeziPaoPao());
        this.setHeziPaoPao(GameLogic.checkNotClosedBullet());
    }

    setEliMutex(t: boolean) {
        this._eliMutex = t;
    }

    getEliMutex() {
        return this._eliMutex;
    }

    getEliPaoPaoScore() {
        return this._eliPaoPaoSc;
    }

    getDropPaoPaoScore() {
        return this._dropPaoPaoSc;
    }

    judeIsDrop() {
        let t = this.getNewRowNum();
        if (this.getStep() <= 0) {
            this.resetStep();
            GameLogic.newRow();
            return t;
        }
        console.log("=====================总行数大于", this._leastRow + "不刷新");
        for (let e = 0; e < this._map[this._leastRow].length; e++) {
            if (this._map[this._leastRow][e] > 0) return 0;
        }
        console.log("====================1至" + this._leastRow + "行泡泡总数大于" + this._leastLimit + "不刷新");
        let i = 0;
        for (let o = 0; o < this._leastRow; o++) {
            for (let n = 0; n < this._map[o].length; n++) {
                if (this._map[o][n] > 0) i++;
            }
        }
        if (i > this._leastLimit) return 0;
        if (i === 0) t *= 2;
        GameLogic.newRow(t);
        return t;
    }

    getDeadRow() {
        return this._deadGap;
    }

    judeDead() {
        for (let t = 0; t < this._map[this._deadGap].length; t++) {
            if (this._map[this._deadGap][t] > 0) return true;
        }
        return false;
    }

    judeDangerous() {
        if (this._deadGap < 3) return false;
        for (let t = 0; t < this._map[this._deadGap - 3].length; t++) {
            if (this._map[this._deadGap - 3][t] > 0) return true;
        }
        return false;
    }

    getScore() {
        return this._score;
    }

    setScore(t: number) {
        this._score = t;
        const e = new cc.Event.EventCustom(Events.FRESH_SCORE);
        cc.director.dispatchEvent(e);
        StoreMgr.getInstance().saveCurrScore(t);
        this.setHeighestScore(t);
    }

    addScore(t: number) {
        this.setScore(this._score + t);
    }

    getHeighestScore() {
        return this._heighestScore;
    }

    setHeighestScore(t: number) {
        const e = this;
        if (this._heighestScore < t) {
            this._heighestScore = t;
            StoreMgr.getInstance().saveHighestScore(t);
            if (!this._updateRankTimer) {
                this._updateRankTimer = setTimeout(function () {
                    e.updateRankScore();
                    e._updateRankTimer = null;
                }, 30000);
            }
            const i = new cc.Event.EventCustom(Events.FRESH_BESTSCORE);
            cc.director.dispatchEvent(i);
            cc.director.emit("addScore", this);
        }
    }

    updateRankScore() {
        // placeholder for ranking update logic
    }

    clearRankTimer() {
        if (this._updateRankTimer) {
            clearTimeout(this._updateRankTimer);
            this._updateRankTimer = null;
        }
    }

    loadConfigJson() {
        const e = tuziconfig;
        GameLogic.setConfigData(e);
    }

    getStep() {
        return this._step;
    }

    setStep(t: number) {
        this._step = t;
        const e = new cc.Event.EventCustom(Events.FRESH_STEP);
        cc.director.dispatchEvent(e);
        StoreMgr.getInstance().saveCurrStep(t);
    }

    resetStep() {
        this._step = GameLogic.getStep();
        this.setStep(this._step);
        console.log("=============重置步数", this._step);
    }

    useStep() {
        this._step--;
        if (this._step < 0) this.resetStep();
        else this.setStep(this._step);
    }

    initPropsCount() {
        // placeholder
    }

    getPropData() {
        const t: any = {};
        t[1001] = StageConfigManager.instance.propNum[101];
        t[1002] = StageConfigManager.instance.propNum[102];
        t[1003] = StageConfigManager.instance.propNum[103];
        t[1004] = StageConfigManager.instance.propNum[104];
        return t;
    }

    getPropsNum(t: number) {
        let e = 0;
        if (t === 1001) e = 101;
        else if (t === 1002) e = 102;
        else if (t === 1003) e = 103;
        else if (t === 1004) e = 104;
        return StageConfigManager.instance.propNum["" + e];
    }

    getPropsName(t: number) {
        return this.propName["" + t];
    }

    setPropsNum(t: number, e: number) {
        let i = 0;
        if (t === 1001) i = 101;
        else if (t === 1002) i = 102;
        else if (t === 1003) i = 103;
        else if (t === 1004) i = 104;
        StageConfigManager.instance.setPropsNum(i, e)
    }

    useProp(t: number, e: number = 1) {
        let i = 0;
        if (t === 1001) i = 101;
        else if (t === 1002) i = 102;
        else if (t === 1003) i = 103;
        else if (t === 1004) i = 104;
        if (StageConfigManager.instance.propNum["" + i] > 0) {
            StageConfigManager.instance.propNum["" + i] -= e;
            this.setPropsNum(t, StageConfigManager.instance.propNum["" + i]);
        }
        this.checkTask_4();
    }

    checkTask_4() {
        console.log("checkTask_4 xxxxxxxxxxxxxxxxxxxxxxxxxxx");
        if (!this.taskHasFinished(4)) this.changeTaskProgress(4, 1);
    }

    addProp(t: number, e: number = 1) {
        let i = 0;
        if (t === 1001) i = 101;
        else if (t === 1002) i = 102;
        else if (t === 1003) i = 103;
        else if (t === 1004) i = 104;
        StageConfigManager.instance.propNum["" + i] += e;
        this.setPropsNum(t, StageConfigManager.instance.propNum["" + i]);
    }

    setDiamondCount(t: number) {
        this._diamond = t;
        StoreMgr.getInstance().saveDiamondNum(t);
    }

    addDiamond(t: number) {
        this.setDiamondCount(this._diamond + t);
    }

    costDiamond(t: number) {
        this.setDiamondCount(this._diamond - t);
    }

    getDiamondCount() {
        return this._diamond;
    }

    setFuCardCount(t: number) {
        this._fuCardNum = t;
        StoreMgr.getInstance().saveFuCardNum(t);
        const e = new cc.Event.EventCustom(Events.RRESH_FU_CARD_NUM);
        cc.director.dispatchEvent(e);
    }

    addFuCard(t: number) {
        this.setFuCardCount(this._fuCardNum + t);
    }

    costFuCard(t: number) {
        this.setFuCardCount(this._fuCardNum - t);
    }

    getFuCardCount() {
        return this._fuCardNum;
    }

    setCurrTotalRow(t: number) {
        this._totalRow = t;
        StoreMgr.getInstance().saveCurrTotalRow(t);
    }

    getCurrTotalRow() {
        return this._totalRow;
    }

    setCurrRelifeNum(t: number) {
        this._curRelifeNum = t;
        StoreMgr.getInstance().saveCurrRelifeNum(t);
    }

    useRelifeNum() {
        this._curRelifeNum--;
        this.setCurrRelifeNum(this._curRelifeNum);
    }

    getCurrRelifeNum() {
        return this._curRelifeNum;
    }

    setPropRewardNum(t: any, e: number) {
        this._propRewardNum["" + t] = e;
        StoreMgr.getInstance().savePropsRewardNum(t, e);
    }

    usePropRewardNum(t: any, e: number = 1) {
        this._propRewardNum["" + t] -= e;
        this.setPropRewardNum(t, this._propRewardNum["" + t]);
    }

    getPropRewardNum(t: any) {
        return this._propRewardNum["" + t];
    }

    readPropsRewardNum() {
        for (const t in this.propId) {
            const e = this.propId[t];
            this._propRewardNum["" + e] = parseInt(StoreMgr.getInstance().getPropsRewardNum(e));
        }
    }

    resetPropsRewardNum() {
        for (const t in this.propId) {
            const e = this.propId[t];
            this.setPropRewardNum(e, this._propGetNumDefault);
        }
    }

    setDangerousScore(t: number) {
        this._dangerousTipScore = t;
        StoreMgr.getInstance().saveDangerousTipScore(t);
    }

    useDangerousReward() {
        this.setDangerousScore(this.getScore() + this._dangerousGap);
    }

    getDangerousScore() {
        return this._dangerousTipScore;
    }

    randomOneProp() {
        this._rate = [];
        let t = 0;
        for (const e in this.propRandomLv) {
            this._rate.push({
                id: parseInt(e),
                w: 10000 * this.propRandomLv[e]
            });
        }
        this._rate.forEach(function (e) {
            t += e.w;
        });
        const i = this.random(1, t);
        let o = 0;
        let n = 1001;
        this._rate.forEach(function (r) {
            if (i > o && i <= o + r.w) n = r.id;
            o += r.w;
        });
        return n;
    }

    getMutexByModule(t: string) {
        return GameCfg.shareState ? (this._shareMutex[t] ? this._shareMutex[t] : this.getShareTimes() > 0 ? "share" : "video") : "video";
    }

    changeMetexByModule(t: string) {
        if (this.getMutexByModule(t) === "share") {
            this._shareMutex[t] = "video";
            if (this.getShareTimes() > 0) this.useLeftTimes("shareTimes");
        } else {
            if (this.getShareTimes() > 0) this._shareMutex[t] = "share";
        }
    }

    getShareTimes() {
        return this.getLeftTimes("shareTimes");
    }

    PathPointStyle = {
        SHORT: "Short",
        LONG: "Long"
    };

    getPointPathStyle() {
        return this._pointPathStyle;
    }

    setPointPathStyle(t: string) {
        this._pointPathStyle = t;
    }

    addComboCount() {
        if (this.getPointPathStyle() !== this.PathPointStyle.LONG) {
            if (this.getScore() <= 2000) return;
            this._curComboCount++;
            this.setComboCount(this._curComboCount);
        }
    }

    resetComboCount() {
        this.setComboCount(0);
    }

    setComboCount(t: number) {
        this._curComboCount = t;
        StoreMgr.getInstance().saveCurrCombCount(t);
        const e = new cc.Event.EventCustom(Events.OPEN_GET_LONG_LINE_TIPS);
        cc.director.dispatchEvent(e);
    }

    getComboCount() {
        return this._curComboCount;
    }

    getMaxComboCount() {
        return this._maxComboCount;
    }

    setLongLineCount(t: number) {
        this._longLineCount = t;
        StoreMgr.getInstance().saveLongLineCount(t);
        if (t === 0) this.setPointPathStyle(this.PathPointStyle.SHORT);
        else this.setPointPathStyle(this.PathPointStyle.LONG);
    }

    useLongLineCount(t: number = 1) {
        if (this._longLineCount >= t) {
            this._longLineCount -= t;
            this.setLongLineCount(this._longLineCount);
        }
    }

    getLongLineCount() {
        return this._longLineCount;
    }

    getLongLineUseRight() {
        this.setLongLineCount(this._longLineMaxUseCount);
    }

    setLongLineGetNum(t: number) {
        this._getLongLineNum = t;
    }

    addLongLineGetNum() {
        this._getLongLineNum++;
        this.setLongLineGetNum(this._getLongLineNum);
    }

    getLongLineGetNum() {
        return this._getLongLineNum;
    }

    getLongLineGetType() {
        return this._getLongLineNum === 0 ? "free" : (GameCfg.shareState && this._getLongLineNum < 3 ? "share" : "video");
    }

    getRatio(t: number) {
        const e = [0.11, 0.07, 0.05, 0.07, 0.05, 0.07, 0.05];
        const i = e.length - t;
        return i < 0 || i >= e.length ? 0 : e[i];
    }

    getListInfo() {
        return this._listInfo;
    }

    getListInfoById(t: any) {
        return _.find(this._listInfo, function (e: any) {
            return "" + e.id == "" + t;
        });
    }

    setCardCanGetToday(t: number) {
        this._cardCanGetToday = t;
        StoreMgr.getInstance().saveCanGetFuCardsToday(t);
        StoreMgr.getInstance().saveLastUpdateTime("CardCanGet", this.getToday());
    }

    getCanGetToday() {
        return this._cardCanGetToday;
    }

    initCanGetCardsToday() {
        if (StoreMgr.getInstance().getLastUpdateTime("CardCanGet") !== this.getToday()) {
            if (this._fuCardNum < 236) this._cardCanGetToday = 589;
            else if (this._fuCardNum < 825) this._cardCanGetToday = 393;
            else if (this._fuCardNum < 1218) this._cardCanGetToday = 393;
            else if (this._fuCardNum < 1611) this._cardCanGetToday = 295;
            else if (this._fuCardNum < 1906) this._cardCanGetToday = 295;
            else if (this._fuCardNum < 2201) this._cardCanGetToday = 245;
            else if (this._fuCardNum < 2446) this._cardCanGetToday = 245;
            else if (this._fuCardNum < 2691) this._cardCanGetToday = 245;
            else this._cardCanGetToday = 0;
            this.setCardCanGetToday(this._cardCanGetToday);
        } else {
            this._cardCanGetToday = StoreMgr.getInstance().getCanGetFuCardsToday();
        }
    }

    getToday() {
        const t = new Date();
        return t.getFullYear() + "_" + (t.getMonth() + 1) + "_" + t.getDate();
    }

    setLeftTimes(t: string, e: any) {
        this._leftTimes[t] = e;
        StoreMgr.getInstance().saveLeftTimes(t, e);
        StoreMgr.getInstance().saveLastUpdateTime(t, this.getToday());
    }

    useLeftTimes(t: string) {
        this._leftTimes[t]--;
        this.setLeftTimes(t, this._leftTimes[t]);
    }

    getLeftTimes(t: string) {
        this.initOneMdlLeftTimes(t);
        return t !== "FuDai" || GameCfg.cardShopState ? this._leftTimes[t] : 0;
    }

    initAllMdlLeftTimes() {
        const t = this;
        const e = function (e: string) {
            if (t._leftTimes.hasOwnProperty(e)) return "continue";
            if ("" + e === "FuDai") {
                if (StoreMgr.getInstance().getLastUpdateTime(e) !== t.getToday()) t.setLeftTimes(e, 7);
                else t._leftTimes[e] = parseInt(StoreMgr.getInstance().getLeftTimes(e));
            } else if ("" + e === "CardShop") {
                t._listInfo.forEach(function (i: any) {
                    const o = e + i.id;
                    if (StoreMgr.getInstance().getLastUpdateTime(o) !== t.getToday()) t.setLeftTimes(o, i.limitBuy);
                    else t._leftTimes[o] = parseInt(StoreMgr.getInstance().getLeftTimes(o));
                });
            } else if ("" + e === "shareTimes") {
                if (StoreMgr.getInstance().getLastUpdateTime(e) !== t.getToday()) t.setLeftTimes(e, 10);
                else t._leftTimes[e] = parseInt(StoreMgr.getInstance().getLeftTimes(e));
            }
        };
        for (const i in this._updateByDayMudle) e(i);
    }

    initOneMdlLeftTimes(t: string) {
        const e = this;
        if (StoreMgr.getInstance().getLastUpdateTime(t) !== this.getToday()) {
            if ("" + t === "FuDai") this.setLeftTimes(t, 7);
            else if (t.indexOf("CardShop") >= 0) this._listInfo.forEach(function (i: any) {
                e.setLeftTimes(t, i.limitBuy);
            });
            else if ("" + t === "shareTimes") this.setLeftTimes(t, 10);
            else console.error("未找到该模块的配置 key: " + t);
        }
    }

    isGuide(t: string) {
        return StoreMgr.getInstance().getGuideHasFinished(t);
    }

    finishGuide(t: string) {
        StoreMgr.getInstance().saveGuideHasFinished(t, true);
    }

    isShowMiniNode() {
        return StoreMgr.getInstance().getAddMiniNodeHasFinished();
    }

    hasShowMiniNodeFinish() {
        StoreMgr.getInstance().saveAddMiniNodeFinished(true);
    }

    saveHasOpenMiniLayerToday() {
        StoreMgr.getInstance().saveLastUpdateTime("OpenMiniLayer", this.getToday());
    }

    getHasOpenMiniLayerToday() {
        console.warn("StoreMgr.getInstance().getLastUpdateTime(OpenMiniLayer): ", StoreMgr.getInstance().getLastUpdateTime("OpenMiniLayer"));
        return StoreMgr.getInstance().getLastUpdateTime("OpenMiniLayer") === this.getToday();
    }

    canGetAddMiniReward() {
        return !(this.isShowMiniNode() || !this.getHasOpenMiniLayerToday());
    }

    getAddMiniReward() {
        for (const t in this.propId) {
            const e = this.propId[t];
            this.addProp(e, 1);
        }
        this.hasShowMiniNodeFinish();
        const i = new cc.Event.EventCustom(Events.HIDE_ADD_MININODE);
        cc.director.dispatchEvent(i);
    }

    getTaskGift() {
        for (const t in this.propId) {
            const e = this.propId[t];
            this.addProp(e, 1);
        }
    }

    getTaskList() {
        return this._taskList;
    }

    sortTaskList() {
        const t: any[] = [];
        for (let e = 0; e < (this._taskList ? this._taskList.length : 0); e++) {
            if (this._taskList![e].status === "hasFinish") t.push(this._taskList![e]);
        }
        for (let i = 0; i < (this._taskList ? this._taskList.length : 0); i++) {
            if (this._taskList![i].status === "noFinish") t.push(this._taskList![i]);
        }
        for (let o = 0; o < (this._taskList ? this._taskList.length : 0); o++) {
            if (this._taskList![o].status === "hasGet") t.push(this._taskList![o]);
        }
        this._taskList = t;
    }

    resetTaskList() {
        this._taskList = [
            {
                id: 1,
                desc: "ui_renwu_wzms01",
                status: "noFinish",
                pre: "0",
                total: "100",
                reward: [
                    {
                        type: "1001",
                        value: 1
                    }
                ],
                type: "game",
                descStr: "Eliminate Bubble*100"
            },
            {
                id: 3,
                desc: "ui_renwu_wzms03",
                status: "noFinish",
                pre: "0",
                total: "10",
                reward: [
                    {
                        type: "1004",
                        value: 1
                    }
                ],
                type: "game",
                descStr: "Online Time over 10 Minutes"
            },
            {
                id: 4,
                desc: "ui_renwu_wzms04",
                status: "noFinish",
                pre: "0",
                total: "1",
                reward: [
                    {
                        type: "1002",
                        value: 1
                    }
                ],
                type: "game",
                descStr: "Use Tool*1"
            }
        ];
        StoreMgr.getInstance().saveTaskList(this._taskList);
    }

    changeTaskStatus(t: number, e: string = "hasGet") {
        for (let i = 0; i < (this._taskList ? this._taskList.length : 0); i++) {
            if (this._taskList![i].id === t) {
                this._taskList![i].status = e;
                break;
            }
        }
        this.sortTaskList();
        StoreMgr.getInstance().saveTaskList(this._taskList);
    }

    changeTaskProgress(t: number, e: number) {
        let i: any = null;
        for (let o = 0; o < (this._taskList ? this._taskList.length : 0); o++) {
            if (this._taskList![o].id === t) {
                if (this._taskList![o].status !== "noFinish") return i;
                this._taskList![o].pre = parseInt(this._taskList![o].pre) + e;
                if (this._taskList![o].pre >= parseInt(this._taskList![o].total)) {
                    this._taskList![o].pre = this._taskList![o].total;
                    this._taskList![o].status = "hasFinish";
                }
                this._taskList![o].pre = "" + this._taskList![o].pre;
                i = this._taskList![o];
                break;
            }
        }
        this.sortTaskList();
        StoreMgr.getInstance().saveTaskList(this._taskList);
        return i;
    }

    taskHasFinished(t: number) {
        let e = false;
        for (let i = 0; i < (this._taskList ? this._taskList.length : 0); i++) {
            if (this._taskList![i].id === t) {
                if (this._taskList![i].status !== "noFinish") e = true;
                break;
            }
        }
        return e;
    }

    isTaskRedPoint() {
        let t = false;
        for (let e = 0; e < (this._taskList ? this._taskList.length : 0); e++) {
            if (this._taskList![e].status !== "hasGet") {
                t = true;
                break;
            }
        }
        return t;
    }

    addGameDays() {
        if (StoreMgr.getInstance().getLastUpdateTime("gameDays") !== this.getToday()) {
            StoreMgr.getInstance().saveLastUpdateTime("gameDays", this.getToday());
            StoreMgr.getInstance().saveAddGameDays();
            this.resetTaskList();
        } else {
            this._taskList = StoreMgr.getInstance().getTaskList();
            this.sortTaskList();
        }
        this._gameDays = StoreMgr.getInstance().getGameDays();
    }

    getGameDays() {
        return this._gameDays;
    }

    changeHasUnLock() {
        return StoreMgr.getInstance().hasUnLockChange();
    }

    setUnLockChange(t: any) {
        StoreMgr.getInstance().setUnLockChange(t);
    }

    // helpers not present earlier
    resetPropsRewardNum() {
        for (const t in this.propId) {
            const e = this.propId[t];
            this.setPropRewardNum(e, this._propGetNumDefault);
        }
    }
}

// expose singleton to window for compatibility

export {PaoPaoManager};