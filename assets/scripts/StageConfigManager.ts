import { PrefabMgr } from "./PrefabMgr";
import { StoreMgr } from "./StoreMgr";
import { GameCfg } from "./GameCfg";
import StageGameLogic from "./StageGameLogic";
import { TaskManager2 } from "./TaskManager2";
import { Events } from "./Events";
import { SDK } from "./sdk";
import { stageLevel } from "./stageLevel";
import { Platform } from "./Platform";
import * as _ from "lodash";

type AnyObj = any;

class StageConfigManager {
    public static instance : StageConfigManager = new StageConfigManager();
    // Pools & prefabs
    public _paopaoPool: cc.NodePool | null = null;
    public _paopaoPrefab: any = null;
    public _pointPool: cc.NodePool | null = null;
    public _pointPrefab: any = null;
    public _ringsPool: cc.NodePool | null = null;
    public _ringsPrefab: any = null;
    public _scLabelPool: cc.NodePool | null = null;
    public _scLabelPrefab: any = null;

    // Map/grid config
    public _col: number = 11;
    public _row: number = 20;
    public _map: any = null;
    public _gap: number = 7;
    public _deadGap: number = 30;
    paopaoDiamete: number = 68;
    public _eliPaoPaoSc: number = 10;
    public _dropPaoPaoSc: number = 20;
    public _newRow: number = 2;
    public _leastLimit: number = 21;
    public _leastRow: number = 4;
    public _kinds: number = 5;
    public _heighestScore: number = 0;
    add_sc_audio_limit: number = 6;
    relife_row: number = 8;
    public _isSave: boolean = false;
    public _dangerousGap: number = 4500;
    public _diamond: number = 0;
    _propGetNumDefault: number = 1;
    public _stageLv: number = 1;
    public _stageMaxLv: number = 1;
    public _uiLayerAndPaopaoLayerMinDistance: number = 600;
    public _uiLayerAndPaopaoLayerCurrDistance: number = 600;
    public _normalBulletEliSc: number = 10;
    public _normalBulletDropSc: number = 20;
    public _specialBulletEliSc: number = 50;
    public _specialBulletDropSc: number = 50;
    public _heziEmitPaoPaoSz: cc.Rect | null = null;
    public _stageCount: number = 0;

    rewardScDis = {
        GOOD: 60,
        GREAT: 100,
        EXCELLENT: 160
    };

    stageRewardScDis = {
        GOOD: 600,
        GREAT: 1000,
        EXCELLENT: 1600
    };

    public propId = {
        BOMB: 101,
        COLOR: 102,
        ARROW: 103,
        ROWELI: 104
    };

    propName = {
        101: "强力爆弹",
        102: "彩虹泡泡",
        103: "超强激光",
        104: "霹雳闪电"
    };

    propNum = {
        101: 0,
        102: 0,
        103: 0,
        104: 0
    };

    propRandomLv = {
        101: 0.47,
        102: 0.42,
        103: 0.05,
        104: 0.06
    };

    _propShopCfg: AnyObj = {
        101: {
            desc: "大片泡泡，灰飞烟灭",
            list: [{ count: 1, price: 20, discount: 0 }, { count: 3, price: 60, discount: 50 }]
        },
        102: {
            desc: "和彩虹泡泡接触的泡泡，都会被消除",
            list: [{ count: 1, price: 15, discount: 0 }, { count: 3, price: 45, discount: 35 }]
        },
        103: {
            desc: "整片泡泡，从头到尾被打穿",
            list: [{ count: 1, price: 25, discount: 0 }, { count: 3, price: 75, discount: 65 }]
        },
        104: {
            desc: "闪电到达的地方，整行泡泡都会被消除",
            list: [{ count: 1, price: 25, discount: 0 }, { count: 3, price: 75, discount: 65 }]
        }
    };

    _goldShopCfg: AnyObj = {
        item1: { index: 0, id: 201, oldNumber: 190, nowNumber: 380, price: 4.99 },
        item2: { index: 1, id: 202, oldNumber: 2065, nowNumber: 4130, price: 49.99 },
        list: [
            { index: 2, id: 210, icon: "tb_jb01", oldNumber: 30, nowNumber: 70, price: 0.99 },
            { index: 3, id: 211, icon: "tb_jb02", oldNumber: 390, nowNumber: 780, price: 9.99 },
            { index: 4, id: 212, icon: "tb_jb03", oldNumber: 810, nowNumber: 1620, price: 19.99 }
        ]
    };

    interval: any = null;

    // cc.Game state
    public _paoTaPaoPao: any = 0;
    public _heziPaoPao: any = 0;
    public _eliMutex: boolean = false;

    public _rate: Array<{ id: number; w: number }> = [];

    public _shareMutex: AnyObj = {};
    PathPointStyle = {
        SHORT: "Short",
        LONG: "Long"
    };
    public _pointPathStyle: string = "Short";

    public _maxComboCount: number = 5;
    public _curComboCount: number = 0;

    public _longLineCount: number = 0;
    public _longLineMaxUseCount: number = 10;
    public _getLongLineNum: number = 0;

    public _listInfo: Array<any> = [
        { id: "1002", index: 1, name: "魔力球", limitBuy: 10, price: 20, icon: "prop_same_color", showName: true },
        { id: "1001", index: 2, name: "爆弹", limitBuy: 10, price: 30, icon: "prop_bomb", showName: true },
        { id: "1003", index: 3, name: "激光球", limitBuy: 10, price: 40, icon: "prop_arrow", showName: true },
        { id: "1004", index: 4, name: "消一行", limitBuy: 10, price: 40, icon: "prop_row_eli", showName: true },
        { id: "2001", index: 5, name: "30元话费", limitBuy: 1, price: 3000, icon: "cardShop_list_4", showName: false },
        { id: "2002", index: 6, name: "50元话费", limitBuy: 1, price: 5000, icon: "cardShop_list_5", showName: false },
        { id: "2003", index: 7, name: "100元话费", limitBuy: 1, price: 10000, icon: "cardShop_list_6", showName: false },
        { id: "2004", index: 8, name: "200元话费", limitBuy: 1, price: 20000, icon: "cardShop_list_7", showName: false },
        { id: "2005", index: 9, name: "小猪佩奇", limitBuy: 1, price: 8800, icon: "cardShop_list_8", showName: true },
        { id: "2006", index: 10, name: "变形金刚", limitBuy: 1, price: 12800, icon: "cardShop_list_9", showName: true }
    ];

    public _cardCanGetToday: number = 0;

    public _updateByDayMudle: AnyObj = {
        shareTimes: "分享次数"
    };

    public _leftTimes: AnyObj = {};

    public _taskList: any = null;
    public _gameDays: number = 1;

    public _targetTotal: number = 0;
    public _targetCurrNum: number = 0;

    public _starLv: AnyObj = {};
    public _stageInfo: AnyObj = {};
    public _totalStarNum: number = 0;

    public _mapLastPos: any = null;

    public _gameOver: boolean = false;

    public _propRewardNum: AnyObj = {};

    public _dangerousTipScore: number = 0;

    public _updateRankTimer: any = null;

    // Step/score/state
    public _step: number = 0;
    public _hasAddStep: boolean = false;
    public _score: number = 0;

    constructor() {
        // nothing by default
    }

    isManager() {
        return Platform.instance.Debug;
    }

    init() {
        this._lastMap = [];
        this._diamond = parseInt(StoreMgr.getInstance().getDiamondNum());
        if (Platform.instance.isSupplementIndex > -1) {
            if (Platform.instance.isSupplementIndex === 0) this._diamond += this._goldShopCfg.item1.nowNumber;
            else if (Platform.instance.isSupplementIndex === 1) this._diamond += this._goldShopCfg.item2.nowNumber;
            else if (Platform.instance.isSupplementIndex === 2) this._diamond += this._goldShopCfg.list[0].nowNumber;
            else if (Platform.instance.isSupplementIndex === 3) this._diamond += this._goldShopCfg.list[1].nowNumber;
            else if (Platform.instance.isSupplementIndex === 4) this._diamond += this._goldShopCfg.list[2].nowNumber;
            Platform.instance.isSupplementIndex = -1;
        }
        this.createPaoPaoPool();
        this.createPointPool();
        this.createRingsPool();
        this.createScNodePool();
        this.loadConfigJson();
        this.initStageInfo();
        this.initPropsCount();
        this.initAllMdlLeftTimes();
        this.initMapLastPosition();
    }

    hasSaveGame() {
        return this._isSave;
    }

    setGameSave(t: boolean) {
        this._isSave = t;
        StoreMgr.getInstance().setSave(t);
    }

    setLevel(t: number) {
        this._stageLv = t;
    }

    getLevel() {
        return this._stageLv;
    }

    reset() {
        this.resetStep();
        this.setScore(0);
        this.setComboCount(0);
        this.setCurrTargetNum(0);
        this.resetPropsRewardNum();
        this._newMap();
        this.setPaoTaPaoPao(StageGameLogic.getPreEmitPaoPao(this.getTotalStep() - this.getStep()));
        this.setHeziPaoPao(StageGameLogic.getPreEmitPaoPao(this.getTotalStep() - this.getStep() + 1));
        this.setTargetTotal(StageGameLogic.getRabbitCount());
        this.setGameOver(false);
        this.setHasAddStep(false);
    }

    continueGame() {
        this._paoTaPaoPao = parseInt(StoreMgr.getInstance().getPaoTaPaoPao());
        this._heziPaoPao = parseInt(StoreMgr.getInstance().getHeZiPaoPao());
        this._score = parseInt(StoreMgr.getInstance().getCurrScore());
        this._step = parseInt(StoreMgr.getInstance().getCurrStep());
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

    _newMap() {
        this._map = StageGameLogic.initMap();
        this.setMap(this._map);
    }

    _oldMap() {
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
        this._map = t;
        this.resetRow();
    }

    public _lastMap: any = null;
    getLastMap() {
        return this._lastMap;
    }

    setLastMap() {
        this._lastMap = this.getMap(true);
    }

    insertMap(t: number, e: number, i: number) {
        if (t >= this._map.length) {
            const o = this.getPaoPaoCount(t);
            this._map[t] = new Array(o);
            for (let n = 0; n < o; n++) this._map[t][n] = 0;
        }
        this._map[t][e] = i;
        this.setMap(this._map);
    }

    getCol() {
        return this._col;
    }

    getRow() {
        return this._row;
    }

    setRow(t: number) {
        if (this._row !== t) this._row = t;
    }

    resetRow() {
        outer: for (let t = this._map.length - 1; t >= 0; t--) {
            for (let e = 0; e < this._map[t].length; e++) {
                if (this._map[t][e] > 0) {
                    this.setRow(t + 1);
                    break outer;
                }
            }
        }
    }

    getPaoPaoCount(t: number) {
        return t % 2 == 0 ? this._col : this._col - 1;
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
        this._paopaoPool = new cc.NodePool();
        if (this._paopaoPrefab) {
            this.pushPaoPaoPool();
        } else {
            PrefabMgr.instance.loadPrefab("prefab/paopao", (e: any) => {
                if (e) {
                    this._paopaoPrefab = e;
                    this.pushPaoPaoPool();
                }
            });
        }
    }

    pushPaoPaoPool() {
        const self = this;
        this.interval = setInterval(() => {
            if (!self._paopaoPool) return;
            if (self._paopaoPool.size() !== self._col * self._deadGap) {
                const e = cc.instantiate(self._paopaoPrefab);
                self._paopaoPool.put(e);
            } else {
                self.clearPaoPaoPoolInterval();
            }
        }, 200);
    }

    clearPaoPaoPoolInterval() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }

    destroyPaoPao(t: any) {
        this._paopaoPool?.put(t);
    }

    getPaoPao() {
        if (this._paopaoPool && this._paopaoPool.size() > 0) return this._paopaoPool.get();
        return cc.instantiate(this._paopaoPrefab);
    }

    createPointPool() {
        this._pointPool = new cc.NodePool();
        PrefabMgr.instance.loadPrefab("prefab/point", (e: any) => {
            if (e) {
                this._pointPrefab = e;
                const i = cc.instantiate(this._pointPrefab);
                this._pointPool.put(i);
            }
            console.log("this", this);
        });
    }

    getPathPoint() {
        return this._pointPool && this._pointPool.size() > 0 ? this._pointPool.get() : cc.instantiate(this._pointPrefab);
    }

    destroyPathPoint(t: any) {
        this._pointPool?.put(t);
    }

    createRingsPool() {
        this._ringsPool = new cc.NodePool();
        PrefabMgr.instance.loadPrefab("prefab/paopaoRing", (e: any) => {
            if (e) {
                this._ringsPrefab = e;
                for (let i = 0; i < 30; i++) {
                    const o = cc.instantiate(this._ringsPrefab);
                    this._ringsPool!.put(o);
                }
            }
        });
    }

    getRing() {
        let t: any = null;
        if (this._ringsPool && this._ringsPool.size() > 0) t = this._ringsPool.get();
        else {
            t = cc.instantiate(this._ringsPrefab);
            console.error("getRing()");
        }
        return t;
    }

    destroyRing(t: any) {
        this._ringsPool?.put(t);
    }

    createScNodePool() {
        this._scLabelPool = new cc.NodePool();
        PrefabMgr.instance.loadPrefab("prefab/bombScore", (e: any) => {
            if (e) {
                this._scLabelPrefab = e;
                for (let i = 0; i < 30; i++) {
                    const o = cc.instantiate(this._scLabelPrefab);
                    this._scLabelPool!.put(o);
                }
            }
        });
    }

    getScNode() {
        return this._scLabelPool && this._scLabelPool.size() > 0 ? this._scLabelPool.get() : cc.instantiate(this._scLabelPrefab);
    }

    destroyScNode(t: any) {
        this._scLabelPool?.put(t);
    }

    getPaoTaPaoPao() {
        return this._paoTaPaoPao;
    }

    setPaoTaPaoPao(t: any) {
        this._paoTaPaoPao = t;
    }

    getHeziPaoPao() {
        return this._heziPaoPao;
    }

    setHeziPaoPao(t: any) {
        this._heziPaoPao = t;
    }

    changePaoPao() {
        if (this.getHeziPaoPao()) {
            const t = this.getPaoTaPaoPao();
            this.setPaoTaPaoPao(this.getHeziPaoPao());
            this.setHeziPaoPao(t);
        }
    }

    usePaoPao() {
        this.setPaoTaPaoPao(this.getHeziPaoPao());
        if (this.getStep() > 1) this.setHeziPaoPao(StageGameLogic.getPreEmitPaoPao(this.getTotalStep() - this.getStep() + 1));
        else this.setHeziPaoPao(null);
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

    setMinDistanceUiLayerAndPaoPaoLayer(t: number) {
        this._uiLayerAndPaopaoLayerMinDistance = t;
    }

    getMinDistanceUiLayerAndPaoPaoLayer() {
        return this._uiLayerAndPaopaoLayerMinDistance;
    }

    setCurrDistanceUiLayerAndPaoPaoLayer(t: number) {
        this._uiLayerAndPaopaoLayerCurrDistance = t;
    }

    getCurrDistanceUiLayerAndPaoPaoLayer() {
        return this._uiLayerAndPaopaoLayerCurrDistance;
    }

    initEmitHeZiPaoPaoZone(t: number) {
        const e = cc.view.getVisibleSize().height / 2 + 100;
        this._heziEmitPaoPaoSz = new cc.Rect(100, e, 550, cc.view.getVisibleSize().height / 2 + t - 100 - e);
        console.log("this._heziEmitPaoPaoSz : ", this._heziEmitPaoPaoSz);
    }

    getEmitHeZiPaoPaoZone() {
        return this._heziEmitPaoPaoSz;
    }

    judeIsDrop() {
        let t = this.getNewRowNum();
        if (this.getStep() === 0) {
            this.resetStep();
            StageGameLogic.newRow();
            return t;
        }
        for (let e = 0; e < this._map[this._leastRow].length; e++) {
            if (this._map[this._leastRow][e] > 0) return 0;
        }
        let i = 0;
        for (let o = 0; o < this._leastRow; o++) {
            for (let n = 0; n < this._map[o].length; n++) {
                if (this._map[o][n] > 0) i++;
            }
        }
        if (i > this._leastLimit) return 0;
        if (i === 0) t *= 2;
        StageGameLogic.newRow(t);
        return t;
    }

    getDeadRow() {
        return this._deadGap;
    }

    judeDead() {
        return false;
    }

    judeDangerous() {
        return false;
    }

    judeWin(t: number) {
        return this._targetCurrNum + t >= this._targetTotal;
    }

    judeFail() {
        return this.getStep() <= 0;
    }

    getScore() {
        return this._score;
    }

    setScore(t: number) {
        this._score = t;
        const e = new cc.Event.EventCustom(Events.FRESH_SCORE);
        cc.director.dispatchEvent(e);
        this.setHeighestScore(t);
    }

    addScore(t: number) {
        this.setScore(this._score + t);
    }

    // highest score handling
    getHeighestScore() {
        return this._heighestScore;
    }

    setHeighestScore(_t?: number) {
        // original empty
    }

    updateRankScore() {
        SDK.updateScore({ bestScore: this._heighestScore });
    }

    clearRankTimer() {
        if (this._updateRankTimer) {
            clearTimeout(this._updateRankTimer);
            this._updateRankTimer = null;
        }
    }

    loadConfigJson() {
        const e = stageLevel;
        StageGameLogic.setConfigData(e);
        this._stageCount = Object.keys(e).length;
        console.log("this._stageCount == : " + this._stageCount);
    }

    getStep() {
        return this._step;
    }

    setStep(t: number) {
        this._step = t;
        const e = new cc.Event.EventCustom(Events.FRESH_STEP);
        cc.director.dispatchEvent(e);
    }

    getTotalStep() {
        return StageGameLogic.getTotalStep();
    }

    resetStep() {
        this._step = StageGameLogic.getTotalStep();
        this.setStep(this._step);
    }

    useStep() {
        if (this._step > 0) {
            this._step--;
            this.setStep(this._step);
        }
    }

    addStep(t?: number) {
        t = t || 5;
        this.setStep(this._step + t);
    }

    setHasAddStep(t: boolean) {
        this._hasAddStep = t;
    }

    getHasAddStep() {
        return this._hasAddStep;
    }

    initPropsCount() {
        for (const t in this.propNum) {
            this.propNum[t] = parseInt(StoreMgr.getInstance().getPropNum(t));
        }
    }

    getPropsNum(t: number | string) {
        return this.propNum["" + t];
    }

    getPropsName(t: number | string) {
        return this.propName["" + t];
    }

    setPropsNum(t: number | string, e: number) {
        this.propNum["" + t] = e;
        StoreMgr.getInstance().savePropNum(t, e);
        const i = new cc.Event.EventCustom(Events.FRESH_PROP_NUM);
        cc.director.dispatchEvent(i);
    }

    useProp(t: number | string, e?: number, i?: Function) {
        TaskManager2.instance.addTaskCNum(1);
        e = e || 1;
        if (this.propNum["" + t] == null) this.propNum["" + t] = 0;
        if (this.propNum["" + t] > 0) {
            this.propNum["" + t] -= e;
            this.setPropsNum(t, this.propNum["" + t]);
            if (i) i();
        }
    }

    addProp(t: number | string, e?: number) {
        e = e || 1;
        if (this.propNum["" + t] == null) this.propNum["" + t] = 0;
        this.propNum["" + t] += e;
        this.setPropsNum(t, this.propNum["" + t]);
    }

    setDiamondCount(t: number) {
        this._diamond = t;
        const e = new cc.Event.EventCustom(Events.FRESH_GOLD_NUM);
        cc.director.dispatchEvent(e);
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

    public _fuCardNum = 0;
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

    public _totalRow = 0;
    setCurrTotalRow(t: number) {
        this._totalRow = t;
        StoreMgr.getInstance().saveCurrTotalRow(t);
    }

    getCurrTotalRow() {
        return this._totalRow;
    }

    public _curRelifeNum = 3;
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

    setPropRewardNum(t: number | string, e: number) {
        this._propRewardNum["" + t] = e;
        StoreMgr.getInstance().savePropsRewardNum(t, e);
    }

    usePropRewardNum(t: number | string, e?: number) {
        e = e || 1;
        this._propRewardNum["" + t] -= e;
        this.setPropRewardNum(t, this._propRewardNum["" + t]);
    }

    getPropRewardNum(t: number | string) {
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
            this._rate.push({ id: parseInt(e), w: 10000 * this.propRandomLv[e] });
        }
        this._rate.forEach((e) => {
            t += e.w;
        });
        const i = this.random(1, t);
        let o = 0;
        let n = 1001;
        this._rate.forEach((r) => {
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

    getPointPathStyle() {
        return this._pointPathStyle;
    }

    setPointPathStyle(t: string) {
        this._pointPathStyle = t;
    }

    addComboCount() {
        this._curComboCount++;
        this.setComboCount(this._curComboCount);
    }

    resetComboCount() {
        this.setComboCount(0);
    }

    setComboCount(t: number) {
        this._curComboCount = t;
        if (this._curComboCount > this._maxComboCount) this._curComboCount -= this._maxComboCount;
        const e = new cc.Event.EventCustom(Events.OPEN_GET_LONG_LINE_TIPS);
        cc.director.dispatchEvent(e);
    }

    getComboCount() {
        return this._curComboCount;
    }

    getMaxComboCount() {
        return this._maxComboCount;
    }

    getEliTimes() {
        const t = [1, 1, 2, 3, 5, 6];
        if (this._curComboCount >= t.length) {
            console.error("this._curComboCount is error! this._curComboCount: " + this._curComboCount);
            return 1;
        }
        return t[this._curComboCount];
    }

    getDropTimes() {
        const t = [0, 3, 3, 4, 7, 7];
        if (this._curComboCount >= t.length) {
            console.error("this._curComboCount is error! this._curComboCount: " + this._curComboCount);
            return 1;
        }
        return t[this._curComboCount];
    }

    getNormalBulletEliSc() {
        return this._normalBulletEliSc * this.getEliTimes();
    }

    getSpecialBullectEliSc() {
        return this._specialBulletEliSc * this.getEliTimes();
    }

    getNormalBulletDropSc() {
        return this._normalBulletDropSc * this.getDropTimes();
    }

    getSpecailBulletDropSc() {
        return this._specialBulletDropSc * this.getDropTimes();
    }

    setLongLineCount(t: number) {
        this._longLineCount = t;
        StoreMgr.getInstance().saveLongLineCount(t);
        if (t === 0) this.setPointPathStyle(this.PathPointStyle.SHORT);
        else this.setPointPathStyle(this.PathPointStyle.LONG);
    }

    useLongLineCount(t?: number) {
        t = t || 1;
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
        return this._getLongLineNum === 0 ? "free" : GameCfg.shareState && this._getLongLineNum < 3 ? "share" : "video";
    }

    getRatio(t: number) {
        const e = [0.11, 0.07, 0.05, 0.07, 0.05, 0.07, 0.05];
        const i = e.length - t;
        if (i < 0 || i >= e.length) return 0;
        return e[i];
    }

    getListInfo() {
        return this._listInfo;
    }

    getListInfoById(t: string | number) {
        return _.find(this._listInfo, (e: any) => "" + e.id == "" + t);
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

    setLeftTimes(t: string, e: number) {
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
        for (const t in this._updateByDayMudle) {
            if (!this._leftTimes.hasOwnProperty(t)) {
                if ("" + t == "shareTimes") {
                    if (StoreMgr.getInstance().getLastUpdateTime(t) !== this.getToday()) this.setLeftTimes(t, 10);
                    else this._leftTimes[t] = parseInt(StoreMgr.getInstance().getLeftTimes(t));
                }
            }
        }
    }

    initOneMdlLeftTimes(t: string) {
        // original empty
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
        for (let e = 0; e < this._taskList.length; e++) if (this._taskList[e].status === "hasFinish") t.push(this._taskList[e]);
        for (let i = 0; i < this._taskList.length; i++) if (this._taskList[i].status === "noFinish") t.push(this._taskList[i]);
        for (let o = 0; o < this._taskList.length; o++) if (this._taskList[o].status === "hasGet") t.push(this._taskList[o]);
        this._taskList = t;
    }

    resetTaskList() {
        this._taskList = [
            { id: 1, desc: "每日消除100个泡泡", status: "noFinish", pre: "0", total: "100", reward: [{ type: "prop_1", value: 1 }], type: "game" },
            { id: 2, desc: "每日观看1次视频广告", status: "noFinish", pre: "0", total: "1", reward: [{ type: "prop_3", value: 1 }], type: "video" },
            { id: 3, desc: "每日邀请1位好友", status: "noFinish", pre: "0", total: "1", reward: [{ type: "prop_1_2_3_4", value: 1 }], type: "share" },
            { id: 4, desc: "每天进行10分钟游戏", status: "noFinish", pre: "0", total: "10", reward: [{ type: "prop_4", value: 1 }], type: "game" },
            { id: 5, desc: "每日使用任意1个道具", status: "noFinish", pre: "0", total: "1", reward: [{ type: "prop_2", value: 1 }], type: "game" },
            { id: 6, desc: "从我的小程序列表启动游戏1次", status: "noFinish", pre: "0", total: "1", reward: [{ type: "prop_4", value: 2 }], type: "miniProgram" }
        ];
        StoreMgr.getInstance().saveTaskList(this._taskList);
    }

    changeTaskStatus() {
        // original empty
    }

    changeTaskProgress() {
        return null;
    }

    taskHasFinished() {
        return true;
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

    setTargetTotal(t: number) {
        this._targetTotal = t;
    }

    getTargetTotal() {
        return this._targetTotal;
    }

    setCurrTargetNum(t: number) {
        this._targetCurrNum = t;
        console.log("setCurrTargetNum : " + this._targetCurrNum);
        if (this._targetCurrNum > this._targetTotal) this._targetCurrNum = this._targetTotal;
        const e = new cc.Event.EventCustom(Events.UPDATE_TARGET_NUMBER);
        cc.director.dispatchEvent(e);
    }

    getCurrTargetNum() {
        return this._targetCurrNum;
    }

    addCurrTargetNum(t?: number) {
        t = t || 1;
        this.setCurrTargetNum(this._targetCurrNum + t);
    }

    getStar3Score() {
        return StageGameLogic.getCurConfig().score3;
    }

    getStar2Score() {
        return StageGameLogic.getCurConfig().score2;
    }

    getStar1Score() {
        return StageGameLogic.getCurConfig().score1;
    }

    setStarCount(t: number, e: number) {
        this._starLv[t] = e;
    }

    getStarCount(t?: number) {
        t = t || this.getLevel();
        return this._starLv[t];
    }

    getStageInfo(t: number) {
        return this._stageInfo.hasOwnProperty("" + t) ? this._stageInfo["" + t] : this.getDefaultStageInfo(t);
    }

    getDefaultStageInfo(t: number) {
        const e: any = { stage: t, status: "unLock", star: 0, score: 0, reward: 0 };
        if (t === 1) e.status = "newLock";
        return e;
    }

    initStageInfo() {
        let t = 0;
        for (let e = 1; e <= this._stageCount; e++) {
            const i = StoreMgr.getInstance().getStageInfo(e);
            console.log("initStageInfo  idx :" + e);
            if (i !== "") {
                console.log(" initStageInfo info: " + JSON.stringify(i));
                t += i.star;
                this._stageInfo["" + e] = i;
            }
        }
        this.setStarTotalNumber(t);
    }

    setStageInfo(t: number, e: any) {
        const i = this.getStageInfo(t);
        if (i.status === "newLock" && e.status && e.status === "lock") {
            this.setStageInfo(t + 1, { status: "newLock" });
        }
        if (!(i.status === "unLock" && e.status && e.status === "lock")) {
            let o = 0;
            let a = i.star;
            if (e.star && e.star > a) {
                o = e.star - a;
                a = e.star;
            }
            let r = i.score;
            if (e.score && e.score > r) r = e.score;
            const s = { stage: t, status: e.status || i.status, star: a, score: r, reward: e.reward || i.reward };
            this._stageInfo["" + t] = s;
            this.addStarTotalNumber(o);
            StoreMgr.getInstance().saveStageInfo(t, s);
        }
    }

    get3StarReward() {
        return StageGameLogic.get3StarReward();
    }

    checkBeforeLevelThreeStar(t: number) {
        let e = true;
        for (let i = 1; i < t; i++) {
            if (this.getStageInfo(i).star < 3) {
                e = false;
                break;
            }
        }
        return e;
    }

    checkBeforeFirstNoThreeStar(t: number) {
        for (let e = 1; e < t; e++) if (this.getStageInfo(e).star < 3) return e;
        return t;
    }

    isCanGet3StarReward(t: number) {
        const e = this.getStageInfo(t);
        if (e.reward) {
            console.log("关卡：" + t + "已经领取3星奖励");
            return false;
        }
        if (e.star < 3) {
            console.log("关卡：" + t + "未达到3星,当前星级: " + e.star);
            return false;
        }
        return true;
    }

    getStagesCount() {
        return this._stageCount;
    }

    setStarTotalNumber(t: number) {
        if (t !== this._targetTotal) {
            this._totalStarNum = t;
            const e = new cc.Event.EventCustom(Events.FRESH_TOTAL_STAR_NUM);
            cc.director.dispatchEvent(e);
        }
    }

    addStarTotalNumber(t: number) {
        this._totalStarNum += t;
        this.setStarTotalNumber(this._totalStarNum);
    }

    getStarTotalNumber() {
        return this._totalStarNum;
    }

    setMapLastPosition(t: any) {
        this._mapLastPos = t;
        console.log("setMapLastPosition : ", t);
        StoreMgr.getInstance().saveMapLastPositionY(t.y);
    }

    initMapLastPosition() {
        const t = StoreMgr.getInstance().getMapLastPositionY();
        if (t !== null) this._mapLastPos = cc.v2(0, t);
    }

    getMapLastPosition() {
        return this._mapLastPos;
    }

    setGameOver(t: boolean) {
        this._gameOver = t;
    }

    getGameOver() {
        return this._gameOver;
    }

    getPropShopCfg(t: number | string) {
        return this._propShopCfg[t];
    }

    getGoldShopCfg() {
        return this._goldShopCfg;
    }

    saveShopItemFirstBuy(t: any) {
        StoreMgr.getInstance().saveShopItemFirstBuy(t);
    }

    getShopItemFirstBuy(t: any) {
        return StoreMgr.getInstance().getShopItemFirstBuy(t);
    }

    changeHasUnLock() {
        return StoreMgr.getInstance().hasUnLockChange();
    }

    setUnLockChange(t: any) {
        StoreMgr.getInstance().setUnLockChange(t);
    }

    isUnLockStage(t: number) {
        const e = StageGameLogic.getUnLockStarCount(t);
        console.log("isUnLockStage needStar =========== ", e);
        if (e <= this._totalStarNum) return true;
        const i = new cc.Event.EventCustom(Events.Event_ShowUnlockTip);
        i.setUserData("Not enough stars. please collect " + e + " stars and level unlocking");
        cc.director.dispatchEvent(i);
        return false;
    }
}

export  { StageConfigManager };