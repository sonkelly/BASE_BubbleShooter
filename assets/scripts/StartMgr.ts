import { AudioMgr } from './AudioMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { PrefabMgr } from './PrefabMgr';
import { StoreMgr } from './StoreMgr';
import { Events } from './Events';
import { StageConfigManager } from './StageConfigManager';
import { DataManager2 } from './DataManager2';
import { PaoPaoManager } from './PaoPaoManager';
import { Platform } from './Platform';
import { RankingManager } from './rankingManager';

const { ccclass, property } = cc._decorator;

@ccclass
export class StartMgr extends cc.Component {
    @property(cc.Sprite)
    soundSp: cc.Sprite = null;

    @property(cc.Button)
    startBtn: cc.Button = null;

    @property(cc.Button)
    continueBtn: cc.Button = null;

    @property(cc.Node)
    luckyNodeBtn: cc.Node = null;

    @property(cc.Node)
    taskBtn: cc.Node = null;

    @property(cc.Node)
    signInBtn: cc.Node = null;

    @property(cc.Label)
    goldNum: cc.Label = null;

    @property(cc.Animation)
    zhuanpanAni: cc.Animation = null;

    @property(cc.SpriteAtlas)
    uiAtlas: cc.SpriteAtlas = null;

    @property(cc.Prefab)
    rankPrefab: cc.Prefab = null;

    @property(cc.Node)
    videoPlace: cc.Node = null;

    private debugCount: number = 0;
    private _beginBtnClicked: boolean = false;
    private _continueBtnClicked: boolean = false;
    private signDays: number = 0;
    private signNode: cc.Node = null;
    private sideBox: cc.Node = null;
    private luckyNode: cc.Node = null;

    onLoad() {
        this.rankData();
        AudioMgr.instance.playMusic("bj_ksjm.mp3", true);
        this.debugCount = 0;

        this.startBtn.node.runAction(cc.sequence(cc.delayTime(2), cc.callFunc(() => {
            this.startBtn.node.getComponent("ShaderComponent").enabled = true;
        })));

        cc.director.on(Events.Event_UpdateRedPoint, this.initRedPoint, this);
        cc.director.on(Events.FRESH_GOLD_NUM, this.freshGoldNum, this);
        cc.director.on(Events.Event_OpenVideo, this.initVideo, this);
        cc.director.on(Events.Event_UpdateRedbag, this.updateRedbag, this);

        PaoPaoUtil.instance.judgeSignDay();
        this.initRedPoint();
        this.freshGoldNum();
    }

    onEnable() {
        console.log("startmgr onEnable");
        this.initVideo();
    }

    onDisable() {
        console.log("startmgr onDisable");
        this.videoPlace.removeAllChildren();
    }

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
        cc.director.targetOff(this);
        
        const event = new cc.Event.EventCustom(Events.UNLOAD_STARTLAYER);
        cc.director.dispatchEvent(event);
    }

    initVideo() {
        // Implementation for video initialization
    }

    getRemoteAd(t: any[]) {
        /*const e = "https://moregame.gamesuion.com/api/sdk/v3/adList";
        const i = GameCfg.videoBaseInfo;
        
        GameCfg.homeVideoRemoteInfo.addr = t[1];
        GameCfg.endVideoRemoteInfo.addr = t[0];

        const n: any = {};
        n.site = GameCfg.homeVideoRemoteInfo.addr;
        const a = n.info = {};
        
        a.advertisingId = i.info.advertisingId;
        a.apiKey = "IGdhWTZo1L2l7TqJ7VJgG6OHxOXGq1ZBs16SwQCS";
        a.appVersion = i.info.appVersion;
        a.bundleId = "com.gama.jimshootbubble";
        a.channel = "android_googleplay";
        a.language = "en";
        a.model = i.info.model;
        a.os = "Android OS";
        a.osVersion = "13.0.0";
        a.userId = i.info.userId;

        const r = this;
        _G.Http.post(e, JSON.stringify(n), (t: boolean, e: string) => {
            if (t && 0 == (e = JSON.parse(e)).code) {
                const i = e.data.material.videoUrl;
                const n = e.data.material.cc.url;
                
                GameCfg.homeVideoRemoteInfo.videoRemoteUrl = i;
                GameCfg.homeVideoRemoteInfo.videoJumpShopUrl = n;
                GameCfg.homeVideoRemoteInfo.adId = e.data.material.adId;
                GameCfg.homeVideoRemoteInfo.title = e.data.material.title;
                GameCfg.homeVideoRemoteInfo.siteId = e.data.siteId;
                
                console.log("gameConfig.videoRemoteUrl ==== " + i);
                console.log("gameConfig.videoJumpShopUrl ==== " + n);
                r.createVideo();
            }
        });

        n.site = GameCfg.endVideoRemoteInfo.addr;
        _G.Http.post(e, JSON.stringify(n), (t: boolean, e: string) => {
            if (t && 0 == (e = JSON.parse(e)).code) {
                const i = e.data.material.videoUrl;
                const n = e.data.material.cc.url;
                
                GameCfg.endVideoRemoteInfo.videoRemoteUrl = i;
                GameCfg.endVideoRemoteInfo.videoJumpShopUrl = n;
                GameCfg.endVideoRemoteInfo.adId = e.data.material.adId;
                GameCfg.endVideoRemoteInfo.title = e.data.material.title;
                GameCfg.endVideoRemoteInfo.siteId = e.data.siteId;
                
                console.log("gameConfig.endVideoRemoteInfo ==== " + i);
                console.log("gameConfig.endVideoRemoteInfo ==== " + n);
            }
        });
        */
    }

    videocallback() {
        console.log("videocallback   playing");
        /*const t = GameCfg.videoBaseInfo.info;
        const e: any = {};
        
        e.adId = GameCfg.homeVideoRemoteInfo.adId;
        e.siteId = GameCfg.homeVideoRemoteInfo.siteId;
        const i = e.info = {};
        
        i.advertisingId = t.advertisingId;
        i.apiKey = t.apiKey;
        i.appVersion = t.appVersion;
        i.bundleId = t.bundleId;
        i.channel = t.channel;
        i.language = t.language;
        i.model = t.model;
        i.os = t.os;
        i.osVersion = t.osVersion;
        i.userId = t.userId;

        _G.Http.post("https://moregame.gamesuion.com/api/sdk/v3/display", JSON.stringify(e), (t: boolean, e: string) => {
            t && 0 == (e = JSON.parse(e)).code && console.log("广告视频播放成功  上传");
        });
        */
    }

    videoClickcallback() {
        console.log("videoClickcallback   clicked");
        /*Platform.instance.showMarket(GameCfg.homeVideoRemoteInfo.videoJumpShopUrl);
        
        const t = GameCfg.videoBaseInfo.info;
        const e: any = {};
        
        e.adId = GameCfg.homeVideoRemoteInfo.adId;
        e.siteId = GameCfg.homeVideoRemoteInfo.siteId;
        const i = e.info = {};
        
        i.advertisingId = t.advertisingId;
        i.apiKey = t.apiKey;
        i.appVersion = t.appVersion;
        i.bundleId = t.bundleId;
        i.channel = t.channel;
        i.language = t.language;
        i.model = t.model;
        i.os = t.os;
        i.osVersion = t.osVersion;
        i.userId = t.userId;

        _G.Http.post("https://moregame.gamesuion.com/api/sdk/v3/display", JSON.stringify(e), (t: boolean, e: string) => {
            t && 0 == (e = JSON.parse(e)).code && console.log("广告视频点击成功  上传");
        });
        */
    }

    createVideo() {
        console.log("createVideo");
        const t = new cc.Node();
        t.width = 300;
        t.height = 180;
        
        const e = t.addComponent(cc.VideoPlayer);
        e.resourceType = 0;
        e.remoteURL = GameCfg.homeVideoRemoteInfo.videoRemoteUrl;
        e.keepAspectRatio = true;
        
        t.parent = this.videoPlace;
        t.runAction(cc.sequence(cc.delayTime(0.2), cc.callFunc(() => {
            e.play();
        })));

        t.on("playing", this.videocallback, this);
        t.on("clicked", this.videoClickcallback, this);
    }

    freshGoldNum() {
        this.goldNum.string = "" + StageConfigManager.instance.getDiamondCount();
    }

    initRedPoint() {
        let t = this.luckyNodeBtn.getChildByName("imageRed");
        const e = DataManager2.instance.isTurntableRedDotShow();
        
        e ? this.zhuanpanAni.play("dh_zhuanpan_loop_ef") : this.zhuanpanAni.play("dh_zhuanpan_stand_ef");
        t.active = e;
        
        t = this.taskBtn.getChildByName("imageRed");
        t.active = DataManager2.instance.isTaskRedDotShow();
        
        t = this.signInBtn.getChildByName("imageRed");
        let i: number;
        let n = false;
        let a = false;
        
        for (let r = 6; r >= 0; r--) {
            if (GameCfg.signDay[r]) {
                if (1 == GameCfg.signDay[r]) {
                    i = a ? GameCfg.signDayState.addSignState : GameCfg.signDayState.todayState;
                    this.signDays = r;
                } else {
                    i = GameCfg.signDayState.signState;
                }
                a = true;
            } else {
                i = a ? GameCfg.signDayState.addSignState : GameCfg.signDayState.unSignState;
            }
            
            if (i == GameCfg.signDayState.todayState || i == GameCfg.signDayState.addSignState) {
                n = true;
                break;
            }
        }
        
        t.active = n;
    }

    initStarGameLayer() {
        console.log("initStarGameLayer");
        const t = AudioMgr.instance.isAudioEnable();
        this.changeSoundPicByState(t);
        
        if (GameCfg.isFirstSignOpen) {
            this.openSignNode();
        }
    }

    changeSoundPicByState(t: boolean) {
        this.soundSp.spriteFrame = t ? 
            this.uiAtlas.getSpriteFrame("btn_shengyin01") : 
            this.uiAtlas.getSpriteFrame("btn_shengyin02");
    }

    startGame() {
        if (this._beginBtnClicked) {
            console.warn("开始游戏已经点击过了！");
        } else {
            GameCfg.debug = 1;
            //window.firebaseSdkManager.event("Endlessmode_click", 1);
            this._beginBtnClicked = true;
            
            PaoPaoManager.instance.hasSaveGame() ? this.oldGame() : this.newGame();
            
            Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "无尽模式", "");
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    newGame() {
        PaoPaoManager.instance.reset();
        const t = new cc.Event.EventCustom(Events.OPEN_ENDLESS_GAME_LAYER, false);
        cc.director.dispatchEvent(t);
    }

    oldGame() {
        PaoPaoManager.instance.continueGame();
        const t = new cc.Event.EventCustom(Events.OPEN_ENDLESS_GAME_LAYER, false);
        cc.director.dispatchEvent(t);
        Platform.instance.showToast("Continue to enjoy your game time!");
    }

    goonGame() {
        if (this._continueBtnClicked) {
            console.warn("继续游戏已经点击过了！");
        } else {
            GameCfg.debug = 0;
            this._continueBtnClicked = true;
            this.newStage();
            
            Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "关卡模式", "");
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    newStage() {
        const t = new cc.Event.EventCustom(Events.OPEN_STAGE_MAP_LAYER, false);
        cc.director.dispatchEvent(t);
    }

    oldStage() {
        const t = new cc.Event.EventCustom(Events.OPEN_STAGE_GAME_LAYER, false);
        cc.director.dispatchEvent(t);
    }

    openSignNode(t?: boolean) {
        const e = this;
        this.videoPlace.removeAllChildren();
        
        const i = "signNode";
        PrefabMgr.instance.loadPrefab("prefab/" + i, (loadedPrefab: any) => {
            if (loadedPrefab) {
                if (e.node.getChildByName(i)) return;
                
                e.signNode = cc.instantiate(loadedPrefab);
                e.signNode.zIndex = 10000;
                e.signNode.name = i;
                e.signNode.parent = e.node;
                
                e.signNode.getComponent("SignManager").initSingNode();
                e.signNode.getComponent("SignManager").bindStarGameScene(e);
                e.signNode.getComponent("SignManager").formMain = true;
                
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开签到界面", "");
            }
        });
        
        if (t) {
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    openLuckyNode() {
        const t = this;
        this.videoPlace.removeAllChildren();
        
        const e = "circleNode";
        PrefabMgr.instance.loadPrefab("prefab/" + e, (loadedPrefab: any) => {
            if (loadedPrefab) {
                if (t.node.getChildByName(e)) return;
                
                const o = cc.instantiate(loadedPrefab);
                o.zIndex = 10000;
                o.name = e;
                o.parent = t.node;
                
                o.getComponent("TurnPlateManager").initTurnPlateManager();
                o.getComponent("TurnPlateManager").bindStarGameScene(t);
                o.getComponent("TurnPlateManager").formMain = true;
                
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开转盘界面", "");
            }
        });
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    soundBtnAsw() {
        const t = AudioMgr.instance.isAudioEnable();
        this.changeSoundPicByState(!t);
        
        if (t) {
            AudioMgr.instance.setAudioEnable(false);
            AudioMgr.instance.stopMusic();
        } else {
            AudioMgr.instance.setAudioEnable(true);
            AudioMgr.instance.playMusic("bj_ksjm.mp3", true);
        }
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    sharePic() {
        AudioMgr.instance.playEffect("btn.mp3");
    }

    share(t: boolean) {
        const e = this;
        
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic((success: boolean) => {
                if (!success) {
                    console.error("分享失败");
                    PaoPaoUtil.instance.showModal(() => {
                        e.share(true);
                    });
                }
            }, t);
        } else {
            console.error("目前状态不能share");
            Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    openRank() {
        AudioMgr.instance.playEffect("btn.mp3");
    }

    start() {
        this._beginBtnClicked = false;
        this._continueBtnClicked = false;
        this.initStarGameLayer();
    }

    onShopBtnCallfunc() {
        this.videoPlace.removeAllChildren();
        
        const t = new cc.Event.EventCustom(Events.OPEN_GOLD_SHOP);
        t.setUserData(true);
        cc.director.dispatchEvent(t);
        
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开商店界面", "");
        AudioMgr.instance.playEffect("btn.mp3");
    }

    onGoldPlusBtnCallfunc() {
        this.videoPlace.removeAllChildren();
        
        const t = new cc.Event.EventCustom(Events.OPEN_GOLD_SHOP);
        t.setUserData(true);
        cc.director.dispatchEvent(t);
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    onTaskCallFunc() {
        this.videoPlace.removeAllChildren();
        
        const t = new cc.Event.EventCustom(Events.OPEN_TASK_LAYER);
        t.setUserData(true);
        cc.director.dispatchEvent(t);
        
        AudioMgr.instance.playEffect("btn.mp3");
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开任务界面", "");
    }

    onDebug() {
        console.log("this.debugCount ============ ", this.debugCount);
        this.debugCount++;
        
        if (this.debugCount > 50) {
            Platform.instance.Debug = true;
        }
    }

    rankBtn() {
        const t = cc.instantiate(this.rankPrefab);
        t.zIndex = 10000;
        t.parent = this.node;
    }

    rankData() {
        window.ListData = RankingManager.instance.setRandomRankScore();
        
        const t = {
            Ranking: 31,
            Name: "me",
            Score: 0,
            Photo: 34,
            onlyID: 0
        };
        
        RankingManager.instance.getUserPhoto((e: number) => {
            t.Photo = e;
        });
        
        t.Name = RankingManager.instance.getUserName();
        t.Score = StoreMgr.getInstance().getHighestScore();
        
        window.ListData.push(t);
        window.ListData = window.ListData.sort(this.compareItemRule);
    }

    compareItemRule(t: any, e: any) {
        return t.Score < e.Score ? 1 : t.Score > e.Score ? -1 : 0;
    }

    updateRedbag() {
        // Implementation for updating redbag
    }
}