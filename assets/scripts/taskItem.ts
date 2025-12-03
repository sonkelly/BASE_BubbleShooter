import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { Events } from './Events';
import { PaoPaoManager } from './PaoPaoManager';
import { Platform } from './Platform';

const { ccclass, property } = cc._decorator;

@ccclass
export class taskItem extends cc.Component {
    @property(cc.Sprite)
    taskDesc: cc.Sprite | null = null;

    @property(cc.Label)
    taskDescLabel: cc.Label | null = null;

    @property(cc.Node)
    proBar: cc.Node | null = null;

    @property(cc.Label)
    proLabel: cc.Label | null = null;

    @property(cc.Sprite)
    rewardIcon: cc.Sprite | null = null;

    @property(cc.Label)
    rewardNum: cc.Label | null = null;

    @property(cc.Button)
    goBtn: cc.Button | null = null;

    @property(cc.Sprite)
    goIcon: cc.Sprite | null = null;

    @property(cc.Sprite)
    videoIcon: cc.Sprite | null = null;

    @property(cc.Button)
    getBtn: cc.Button | null = null;

    @property(cc.Sprite)
    getIcon: cc.Sprite | null = null;

    @property(cc.SpriteAtlas)
    uiAtlas: cc.SpriteAtlas | null = null;

    @property(cc.SpriteAtlas)
    otherAtlas: cc.SpriteAtlas | null = null;

    private _data: any = null;
    private rootLayer: cc.Node | null = null;
    private awardId: number = 0;
    private videoBtnClicked: boolean = false;
    private shareBtnClicked: boolean = false;

    start() {}

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }

    updateData(t: any) {
        this._data = t;
        
        if (this.taskDesc && this.otherAtlas) {
            this.taskDesc.spriteFrame = this.otherAtlas.getSpriteFrame(t.desc);
        }

        if (this.taskDescLabel) {
            const descMap = [
                { descStr: "Eliminate Bubble*100" },
                {},
                { descStr: "Online Time over 10 Minutes" },
                { descStr: "Use Tool*1" }
            ];
            this.taskDescLabel.string = descMap[t.id - 1]?.descStr || "";
        }

        if (this.proLabel) {
            this.proLabel.string = t.pre + "/" + t.total;
        }

        if (this.proBar) {
            const progressBar = this.proBar.getComponent(cc.ProgressBar);
            if (progressBar) {
                progressBar.progress = parseFloat(t.pre) / parseFloat(t.total);
            }
        }

        this.awardId = Number(t.reward[0].type);

        if (this.rewardIcon && this.uiAtlas) {
            this.rewardIcon.spriteFrame = this.uiAtlas.getSpriteFrame("ui_zhuanpan_dj_" + t.reward[0].type);
        }

        if (this.rewardNum) {
            this.rewardNum.string = ":" + this._data.reward[0].value;
        }

        if (t.status === "noFinish") {
            if (this.goBtn) this.goBtn.node.active = true;
            if (this.getBtn) this.getBtn.node.active = false;
            if (this.getIcon) this.getIcon.node.active = false;

            if (t.type === "video") {
                if (this.videoIcon) this.videoIcon.node.active = true;
                PaoPaoUtil.instance.createVedio(GameCfg.videoIdArr[13]);
            } else {
                if (this.goIcon) this.goIcon.node.active = true;
            }

            if (t.id === 3) {
                PaoPaoUtil.instance.getTaskInfo((taskInfo: any) => {
                    if (taskInfo.code === 0 && taskInfo.task_detail.length > 0) {
                        const taskDetail = taskInfo.task_detail[0];
                        if (taskDetail.status === "open") {
                            const updatedTask = PaoPaoManager.instance.changeTaskProgress(3, 1);
                            this.updateData(updatedTask);
                        } else if (taskDetail.status === "accepted") {
                            const updatedTask = PaoPaoManager.instance.changeTaskProgress(3, 1);
                            updatedTask.status = "hasGet";
                            PaoPaoManager.instance.changeTaskStatus(3);
                            this.updateData(updatedTask);
                        }
                    }
                });
            }
        } else if (t.status === "hasFinish") {
            if (this.getBtn) this.getBtn.node.active = true;
            if (this.goBtn) this.goBtn.node.active = false;
            if (this.getIcon) this.getIcon.node.active = false;
        } else if (t.status === "hasGet") {
            if (this.getIcon) this.getIcon.node.active = true;
            if (this.getBtn) this.getBtn.node.active = false;
            if (this.goBtn) this.goBtn.node.active = false;
        }
    }

    setCurRoot(root: cc.Node) {
        this.rootLayer = root;
    }

    onGetBtnCallfunc() {
        if (this.awardId) {
            this.openDoubleNode(this.awardId, this._data.reward[0].value);
            
            const eventContentMap: { [key: number]: string } = {
                1: "100球",
                3: "10分钟",
                4: "用道具"
            };
            Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "任务获得奖励-" + eventContentMap[this._data.id], "");
            
            PaoPaoManager.instance.changeTaskStatus(this._data.id);
            this._data.status = "hasGet";
            this.updateData(this._data);
            AudioMgr.instance.playEffect("btn.mp3");
        }
    }

    onGoBtnCallFunc() {
        const eventContentMap: { [key: number]: string } = {
            1: "100球",
            3: "10分钟",
            4: "用道具"
        };
        Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "点击任务-" + eventContentMap[this._data.id], "");

        if (this._data.type === "game") {
            const closeEvent = new cc.Event.EventCustom(Events.CLOSE_TASK_LAYER);
            cc.director.dispatchEvent(closeEvent);
            
            if (PaoPaoManager.instance.hasSaveGame()) {
                PaoPaoManager.instance.continueGame();
            } else {
                PaoPaoManager.instance.reset();
            }
            const openEvent = new cc.Event.EventCustom(Events.OPEN_ENDLESS_GAME_LAYER, false);
            cc.director.dispatchEvent(openEvent);
        } else if (this._data.type === "video") {
            this.videoBtnClicked = true;
            Platform.instance.createRewardedVideoAd("", 
                (success: boolean) => {
                    this.videoBtnClicked = false;
                    if (success) {
                        this.getSuccess();
                    }else{
                        this.videoBtnClicked = false;
                        //Platform.instance.showToast("You have to finish watching video");
                    }
                }
            );
        } else if (this._data.type === "share") {
            this.share();
        }
        
        AudioMgr.instance.playEffect("btn.mp3");
    }

    share(force: boolean = false) {
        if (!this.shareBtnClicked) {
            this.shareBtnClicked = true;
            PaoPaoUtil.instance.getSharePic(
                (success: boolean) => {
                    this.shareBtnClicked = false;
                    if (!success) {
                        console.error("分享失败");
                        PaoPaoUtil.instance.showModal(() => {
                            this.share(true);
                        });
                    }
                },
                force
            );
        }
    }

    getSuccess() {
        if (isValid(this.node) && (this._data || this._data.status === "noFinish")) {
            const updatedTask = PaoPaoManager.instance.changeTaskProgress(this._data.id, 1);
            if (updatedTask) {
                this.updateData(updatedTask);
            }
        }
    }

    openDoubleNode(type: number, value: number) {
        const prefabName = "doubleToolNode";
        PrefabMgr.instance.loadPrefab("prefab/" + prefabName, (prefab: cc.Node) => {
            if (prefab && this.rootLayer) {
                const instance = cc.instantiate(prefab);
                instance.name = prefabName;
                instance.position = cc.Vec2.ZERO;
                instance.parent = this.rootLayer;
                const doubleGetManager = instance.getComponent("DoubleGetManager");
                if (doubleGetManager) {
                    doubleGetManager.initDoubleNode(type, value);
                }
            }
        });
    }
}