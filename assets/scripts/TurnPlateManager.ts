import { DataManager2 } from './DataManager2';
import { StageConfigManager } from './StageConfigManager';
import { TaskManager2 } from './TaskManager2';
import { PaoPaoManager } from './PaoPaoManager';
import { Platform } from './Platform';
import { Events } from './Events';
import { PrefabMgr } from './PrefabMgr';

const { ccclass, property } = cc._decorator;

@ccclass
export class TurnPlateManager extends cc.Component {
    @property
    getType: number = 0;

    @property(cc.Node)
    circleNode: cc.Node = null;

    @property(cc.Button)
    diableBtnNode: cc.Button = null;

    @property(cc.Button)
    closeBtnNode: cc.Button = null;

    @property(cc.Label)
    turnNumLabel: cc.Label = null;

    @property
    goalRotation: number = 0;

    @property
    rewardType: number = 0;

    @property
    rewardNum: number = 0;

    @property(cc.Node)
    doubleNode: cc.Node = null;

    @property
    stageTwoAddNum: number = 0;

    @property
    stageThreeAddNum: number = 0;

    @property
    indexTime: number = 0;

    @property
    reduceTimes: number = 0;

    @property
    stage: number = 1;

    @property
    speed: number = 0;

    @property
    addSpeed: number = 0;

    @property
    addTime: number = 0;

    @property(cc.Node)
    starGameScene: cc.Node = null;

    @property(cc.Label)
    videoTimesLabel: cc.Label = null;

    @property(cc.Label)
    videoGapTimeLabel: cc.Label = null;

    @property(cc.Node)
    shadeBtnNode: cc.Node = null;

    @property(cc.Node)
    videoBtnNode: cc.Node = null;

    @property(cc.Node)
    coinBtnNode: cc.Node = null;

    private originAngle: number = 0;
    private propList: number[] = [];
    private isRunning: boolean = false;
    private curRunState: string = '';
    private formMain: any = null;
    private getBtnNode: cc.Button = null;

    onLoad() {
        this.originAngle = 0;
        this.propList = [
            PaoPaoManager.instance.propId.BOMB,
            PaoPaoManager.instance.propId.COLOR,
            PaoPaoManager.instance.propId.BOMB,
            PaoPaoManager.instance.propId.ARROW,
            PaoPaoManager.instance.propId.ROWELI,
            PaoPaoManager.instance.propId.BOMB,
            PaoPaoManager.instance.propId.ROWELI,
            PaoPaoManager.instance.propId.COLOR
        ];

        DataManager2.instance.turntableTimes.bindObserveFunc(this.flushUI, this);
        this.schedule(this.flushUI, 1);
    }

    start() {
        Platform.instance.createBannerAd();
    }

    onDestroy() {
        DataManager2.instance.turntableTimes.unBindObserveFunc(this.flushUI);
        // Note: cc.Prefab unloading logic needs to be implemented based on your PrefabMgr
        Platform.instance.closeBannerAd();
    }

    initTurnPlateManager() {
        // Note: showBannerAdd needs to be implemented based on your PaoPaoUtil
        this.stageTwoAddNum = 0;
        this.circleNode.angle = 0;
        this.reduceTimes = 0;
        this.isRunning = false;
        this.flushUI();
    }

    flushUI() {
        this.videoTimesLabel.string = DataManager2.instance.turntableTimes.val.toString();
        
        const currentTime = new Date().getTime();
        const elapsedSeconds = (currentTime - DataManager2.instance.turntableGapTime.val) / 1000;
        let canWatchVideo = false;

        if (elapsedSeconds > 30) {
            canWatchVideo = true;
            if (DataManager2.instance.turntableGapTime.val > 0) {
                DataManager2.instance.turntableGapTime.val = -1;
            }
        }

        const diamondCount = StageConfigManager.instance.getDiamondCount();
        this.coinBtnNode.active = diamondCount >= 10;
        this.shadeBtnNode.active = !canWatchVideo && diamondCount < 10;
        this.videoBtnNode.active = canWatchVideo && diamondCount < 10;

        if (!canWatchVideo) {
            this.videoGapTimeLabel.string = Math.floor(30 - elapsedSeconds) + " S";
        }
    }

    close() {
        if (this.isRunning) {
            Platform.instance.showToast("Is Running", 5000);
        } else {
            if (this.starGameScene) {
                // Note: hideBannerAdd needs to be implemented based on your PaoPaoUtil
            }
            this.node.destroy();

            const updateEvent = new cc.Event.EventCustom(Events.Event_UpdateRedPoint);
            cc.director.dispatchEvent(updateEvent);

            if (this.formMain) {
                this.formMain = null;
                const videoEvent = new cc.Event.EventCustom(Events.Event_OpenVideo);
                cc.director.dispatchEvent(videoEvent);
            }

            // Note: Audio play logic needs to be implemented based on your AudioMgr
        }
    }

    getBtnAsw() {
        // Note: getRewardType and videoIdArr need to be imported from GameCfg
        if (this.getType === 0) { // freeType
            this.curRunState = "free";
            this.starRun();
            Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "转盘免费点击", "");
        } else if (this.getType === 1) { // videoType
            Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "转盘看视频点击", "");
            // Note: createVedio needs to be implemented based on your PaoPaoUtil
            Platform.instance.createRewardedVideoAd("", (success: boolean) => {
                this.getBtnNode.enabled = true;
                if (success) {
                    Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "转盘");
                    this.curRunState = "video";
                    this.starRun();
                }
            });
        } else {
            // shareType logic
        }

        // Note: Audio play logic needs to be implemented based on your AudioMgr
    }

    share() {
        // Share implementation
    }

    starRun() {
        if (this.isRunning) {
            Platform.instance.showToast("Is Running", 5000);
            return;
        }

        this.isRunning = true;
        const goalIndex = this.getGoal();
        
        cc.tween(this.circleNode)
            .by(3, { angle: -(3600 + 45 * goalIndex) }, { easing: 'sineInOut' })
            .call(() => {
                console.log("rotate end");
                this.isRunning = false;
                this.stopRun(goalIndex);
            })
            .start();
    }

    stopRun(index: number) {
        this.openDoubleNode(index);
        TaskManager2.instance.addTaskCNum(2);
    }

    getGoal(): number {
        return cc.math.randomRangeInt(0, this.propList.length);
    }

    openDoubleNode(index: number) {
        const propId = this.propList[index];
        const prefabName = "doubleToolNode";

        PrefabMgr.instance.loadPrefab("prefab/" + prefabName, (prefab: cc.Prefab) => {
            if (prefab) {
                const node = cc.instantiate(prefab);
                node.name = prefabName;
                node.position = cc.Vec2.ZERO;
                node.parent = cc.director.getScene().getChildByName('cc.Canvas');
                node.setSiblingIndex(2000);
                
                const doubleManager = node.getComponent("DoubleGetManager");
                if (doubleManager) {
                    doubleManager.initDoubleNode(propId, 1, null, true);
                }
            }
        });
    }

    bindStarGameScene(scene: cc.Node) {
        this.starGameScene = scene;
    }

    coinBtnGetClick() {
        // Note: Audio play logic needs to be implemented based on your AudioMgr
        
        const requiredCoins = DataManager2.instance.turntableCoinNum;
        const currentDiamonds = StageConfigManager.instance.getDiamondCount();
        
        if (currentDiamonds < requiredCoins) {
            Platform.instance.showToast("Insufficient gold coins", 5000);
        } else {
            StageConfigManager.instance.costDiamond(requiredCoins);
            this.starRun();
        }
    }

    videoBtnGetClick() {
        // Note: Audio play logic needs to be implemented based on your AudioMgr
        
        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (success) {
                DataManager2.instance.turntableTimes.val--;
                DataManager2.instance.turntableGapTime.val = new Date().getTime();
                this.starRun();
                this.flushUI();
            }
        });
    }
}