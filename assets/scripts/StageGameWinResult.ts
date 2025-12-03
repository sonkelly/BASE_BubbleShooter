import { PrefabMgr } from './PrefabMgr';
import { GameCfg } from './GameCfg';
import { AudioMgr } from './AudioMgr';
import { PaoPaoUtil } from './PaoPaoUtil';
import { PaoPaoManager } from './PaoPaoManager';
import { Platform } from './Platform';
import { StageConfigManager } from './StageConfigManager';
import { TaskManager2 } from './TaskManager2';
import { Events } from './Events';

const { ccclass, property } = cc._decorator;

@ccclass
export class StageGameWinResult extends cc.Component {
    @property(cc.Node)
    bg: cc.Node = null;

    @property(cc.Label)
    score: cc.Label = null;

    @property(cc.Label)
    stageTitle: cc.Label = null;

    @property(cc.Node)
    effectNode: cc.Node = null;

    @property(cc.Node)
    rewardBox: cc.Node = null;

    @property({
        type: cc.Node
    })
    videoPlace: cc.Node = null;

    private curStageLevel: number = 0;
    private videoBtnClicked: boolean = false;
    private doubleNode: cc.Node = null;

    start() {
        PaoPaoManager.instance.setEliMutex(false);
        Platform.instance.showInsertAd();

        const score = StageConfigManager.instance.getScore();
        this.score.string = score.toString();
        this.stageTitle.string = `第 ${StageConfigManager.instance.getLevel()} 关`;

        const starCount = StageConfigManager.instance.getStarCount();
        TaskManager2.instance.addTaskCNum(0, starCount);
        
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "关卡胜利", `${StageConfigManager.instance.getLevel()}_${starCount}`);
        this.playStarAni(starCount, 1);

        const bgAnimation = this.bg.getComponent(cc.Animation);
        if (bgAnimation) {
            bgAnimation.play();
            bgAnimation.on("finished", () => {
                bgAnimation.targetOff(this);
                this.playStarAni(starCount, 1);
            }, this);
        }

        const stageInfo = {
            star: starCount,
            status: "lock",
            score: StageConfigManager.instance.getScore()
        };
        StageConfigManager.instance.setStageInfo(StageConfigManager.instance.getLevel(), stageInfo);
        StageConfigManager.instance.getLevel();
        
        this.showBanner();
        this.initVideo();
    }

    initVideo() {
        if (GameCfg.endVideoRemoteInfo.videoRemoteUrl) {
            this.createVideo();
        }
    }

    showBanner() {
        // Banner广告展示逻辑
    }

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
        PaoPaoUtil.instance.hideBannerAdd();
    }

    playStarAni(count: number) {
        const effectName = "gqms_xingxing";
        PrefabMgr.instance.loadPrefab(`Effect/${effectName}`, (prefab: cc.Node) => {
            if (!prefab) return;

            if (this.effectNode.getChildByName(effectName)) {
                return;
            }

            const effectInstance = cc.instantiate(prefab);
            effectInstance.zIndex = 1;
            effectInstance.name = effectName;
            effectInstance.parent = this.effectNode;
            
            const animation = effectInstance.getComponent(cc.Animation);
            animation.play(`gqms_xingxing0${count}`);

            for (let i = 0; i < count; i++) {
                setTimeout(() => {
                    AudioMgr.instance.playEffect("yx_huodexingxing.mp3");
                }, 500 * i);
            }
        });
    }

    onResetBtnCallfunc() {
        this.insertAdFunc();
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "玩关卡几关", StageConfigManager.instance.getLevel().toString());

        const bgAnimation = this.bg.getComponent(cc.Animation);
        if (bgAnimation) {
            bgAnimation.play("bgClose");
            bgAnimation.on("finished", () => {
                bgAnimation.targetOff(this);
                this.node.destroy();
                
                const restartEvent = new cc.Event.EventCustom(Events.RESTART);
                cc.director.dispatchEvent(restartEvent);
                AudioMgr.instance.playEffect("btn.mp3");
            }, this);
        }
    }

    onCloseBtnCallfunc() {
        this.insertAdFunc();
        const exitEvent = new cc.Event.EventCustom(Events.EXIT_STAGE_GAME_LAYER);
        exitEvent.setUserData("stageMapLayer");
        cc.director.dispatchEvent(exitEvent);
        AudioMgr.instance.playEffect("btn.mp3");
    }

    onNextBtnCallfunc() {
        this.insertAdFunc();
        const nextEvent = new cc.Event.EventCustom(Events.EXIT_STAGE_GAME_LAYER_TO_NEXT);
        nextEvent.setUserData("stageMapLayer");
        cc.director.dispatchEvent(nextEvent);
        AudioMgr.instance.playEffect("btn.mp3");
    }

    insertAdFunc() {
        if (Platform.instance.isForceVideo()) {
            Platform.instance.showInsertAdStrategy1(StageConfigManager.instance.getLevel());
        }
    }

    videocallback() {
        console.log("videocallback   playing");
        /*const videoBaseInfo = GameCfg.videoBaseInfo.info;
        const data = {
            adId: GameCfg.endVideoRemoteInfo.adId,
            siteId: GameCfg.endVideoRemoteInfo.siteId,
            info: {
                advertisingId: videoBaseInfo.advertisingId,
                apiKey: videoBaseInfo.apiKey,
                appVersion: videoBaseInfo.appVersion,
                bundleId: videoBaseInfo.bundleId,
                channel: videoBaseInfo.channel,
                language: videoBaseInfo.language,
                model: videoBaseInfo.model,
                os: videoBaseInfo.os,
                osVersion: videoBaseInfo.osVersion,
                userId: videoBaseInfo.userId
            }
        };

        _G.Http.post("https://moregame.gamesuion.com/api/sdk/v3/display", JSON.stringify(data), (success: boolean, response: string) => {
            if (success) {
                const result = JSON.parse(response);
                if (result.code === 0) {
                    console.log("广告视频播放成功  上传");
                }
            }
        });*/
    }

    videoClickcallback() {
        console.log("videoClickcallback   clicked");
        /*Platform.instance.showMarket(GameCfg.endVideoRemoteInfo.videoJumpShopUrl);

        const videoBaseInfo = GameCfg.videoBaseInfo.info;
        const data = {
            adId: GameCfg.endVideoRemoteInfo.adId,
            siteId: GameCfg.endVideoRemoteInfo.siteId,
            info: {
                advertisingId: videoBaseInfo.advertisingId,
                apiKey: videoBaseInfo.apiKey,
                appVersion: videoBaseInfo.appVersion,
                bundleId: videoBaseInfo.bundleId,
                channel: videoBaseInfo.channel,
                language: videoBaseInfo.language,
                model: videoBaseInfo.model,
                os: videoBaseInfo.os,
                osVersion: videoBaseInfo.osVersion,
                userId: videoBaseInfo.userId
            }
        };

        _G.Http.post("https://moregame.gamesuion.com/api/sdk/v3/display", JSON.stringify(data), (success: boolean, response: string) => {
            if (success) {
                const result = JSON.parse(response);
                if (result.code === 0) {
                    console.log("广告视频点击成功  上传");
                }
            }
        });*/
    }

    createVideo() {
        console.log("createVideo");
        const videoNode = new cc.Node();
        videoNode.width = 300;
        videoNode.height = 180;

        const videoPlayer = videoNode.addComponent(cc.VideoPlayer);
        videoPlayer.resourceType = 0;
        videoPlayer.remoteURL = GameCfg.endVideoRemoteInfo.videoRemoteUrl;
        videoPlayer.keepAspectRatio = true;

        videoNode.parent = this.videoPlace;
        videoNode.runAction(cc.sequence(
            cc.delayTime(0.2),
            cc.callFunc(() => {
                videoPlayer.play();
            })
        ));

        videoNode.on("playing", this.videocallback, this);
        videoNode.on("clicked", this.videoClickcallback, this);
    }

    getRewardCb() {
        let reward = StageConfigManager.instance.get3StarReward(this.curStageLevel);
        reward += 5;

        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "宝箱点击", "");
        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (cc.isValid(this.node)) {
                this.videoBtnClicked = false;
                if (success) {
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "宝箱点击");
                    this.openReward(PaoPaoManager.instance.propId.Gold, reward);
                    StageConfigManager.instance.setStageInfo(this.curStageLevel, {
                        reward: 1
                    });
                    this.rewardBox.active = false;
                }
            }
        }, () => {
            this.videoBtnClicked = false;
            Platform.instance.showToast("You have to finish watching video!");
        });

        AudioMgr.instance.playEffect("btn.mp3");
    }

    openReward(propId: number, amount: number, isDouble: boolean = true) {
        const prefabName = "doubleToolNode";
        PrefabMgr.instance.loadPrefab(`prefab/${prefabName}`, (prefab: cc.Node) => {
            if (!prefab) return;

            const instance = cc.instantiate(prefab);
            instance.name = prefabName;
            instance.position = cc.Vec2.ZERO;
            instance.parent = this.node;
            
            const doubleGetManager = instance.getComponent("DoubleGetManager");
            doubleGetManager.initDoubleNode(propId, amount, null, isDouble);
            
            this.doubleNode = instance;
        });
    }

    shareBtnClick() {
        AudioMgr.instance.playEffect("btn.mp3");
        Platform.instance.shareAsync();
    }
}