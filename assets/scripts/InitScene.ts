import { AudioMgr } from './AudioMgr';
import { PrefabMgr } from './PrefabMgr';
import { PaoPaoUtil } from './PaoPaoUtil';
import { GameCfg } from './GameCfg';
import { StoreMgr } from './StoreMgr';
import { Events } from './Events';
import { DataManager2 } from './DataManager2';
import { TaskManager2 } from './TaskManager2';
import { StageConfigManager } from './StageConfigManager';
import { PaoPaoManager } from './PaoPaoManager';
import { PopLayer } from './PopLayer';
import { GameStageShop } from './GameStageShop';
import { GoldShop } from './GoldShop';
import { TaskLayer } from './taskLayer';
import { LayerLoading } from './LayerLoading';
import { DoubleGetManager } from './DoubleGetManager';
import { StageMapLayer } from './StageMapLayer';
import { Platform } from './Platform';
import { RankingManager } from './rankingManager';

const { ccclass, property } = cc._decorator;

@ccclass
export class InitScene extends cc.Component {
    @property({ type: cc.Prefab })
    paoPre: cc.Prefab | null = null;

    @property({ type: cc.Prefab })
    loadingPre: cc.Prefab | null = null;

    @property({ type: cc.Node })
    nodeLog: cc.Node | null = null;

    private doubleNode: cc.Node | null = null;

    onLoad() {
        RankingManager.instance.init();
        cc.assetManager.downloader.maxConcurrency = 20;
        cc.assetManager.downloader.maxRequestsPerFrame = 20;
        cc.assetManager.downloader.limited = false;

        /*if (window.FBInstant) {
            FBAdManager.addInterstitial("3635956833172217_3717140091720557");
            FBAdManager.addRewardedVideo("3635956833172217_3716587028442530");
            FBAdManager.addBanner("3635956833172217_3775325379235361");
            FBAdManager.loadAll();
            FBAdManager.AnalyticsInit();
            window.firebaseSdkManager.enterGame();
        }*/

        console.log("initscene~~~~~~~~~~~~~~~~~~~~~~");
        PrefabMgr.instance.loadPrefab("prefab/common/videoToast", () => {});
        StoreMgr.getInstance().saveEnterNum();
        AudioMgr.instance.init();
        DataManager2.instance.init();
        TaskManager2.instance.init();
        StageConfigManager.instance.setPaoPaoPrefab(this.paoPre!);
        StageConfigManager.instance.init();
        PaoPaoManager.instance.setPaoPaoPrefab(this.paoPre!);
        PaoPaoManager.instance.init();
        this.addEvents();
        AudioMgr.instance.preloadAudio();
        GameCfg.isFirstInStar = true;
        
        PaoPaoUtil.instance.refreshPlate();
        
        if (this.nodeLog) {
            this.nodeLog.zIndex = 10002;
        }
        
        PrefabMgr.instance.setLoadingPre(this.loadingPre!);
        
        if (this.nodeLog) {
            this.nodeLog.runAction(cc.sequence(
                cc.delayTime(0.5),
                cc.callFunc(() => {
                    PrefabMgr.instance.loadStartPres(() => {
                        if (cc.sys.platform === cc.sys.WECHAT_GAME) {
                            if (Platform.instance.subPackageLoadSuccess) {
                                this.addStartLayer();
                            }
                        } else {
                            this.addStartLayer();
                        }
                    });
                }, this)
            ));
        }
        
        Platform.instance.canCreateShortcutAsync();
    }

    private addEvents() {
        cc.director.on(Events.OPEN_ENDLESS_GAME_LAYER, () => {
            this.loadWuJingPres(() => {
                this.removeStartLayer("endlessGameLayer");
            });
        }, this);

        cc.director.on(Events.OPEN_STAGE_MAP_LAYER, () => {
            this.loadStage(() => {
                this.removeStartLayer("stageMapLayer");
            });
        }, this);

        cc.director.on(Events.EXIT_GAME_LAYER, (event: EventCustom) => {
            this.removeGameLayer(event.getUserData());
        }, this);

        cc.director.on(Events.EXIT_STAGE_MAP, (event: EventCustom) => {
            this.removeStageMapLayer(event.getUserData());
        }, this);

        cc.director.on(Events.EXIT_STAGE_GAME_LAYER, (event: EventCustom) => {
            this.removeStageGameLayer(event.getUserData());
        }, this);

        cc.director.on(Events.EXIT_STAGE_GAME_LAYER_TO_NEXT, (event: EventCustom) => {
            this.removeStageGameLayer(event.getUserData(), true);
        }, this);

        cc.director.on(Events.OPEN_POP_LAYER, (event: EventCustom) => {
            const data = event.getUserData();
            this.openPopLayer(data.desc, data.yesCallfunc, data.noCallfunc, data.parent);
        }, this);

        cc.director.on(Events.OPEN_TASK_LAYER, (event: EventCustom) => {
            this.openTaskLayer(event.getUserData());
        }, this);

        cc.director.on(Events.CLOSE_TASK_LAYER, () => {
            this.closeTaskLayer();
        }, this);

        cc.director.on(Events.OPEN_LOADING_LAYER, (event: EventCustom) => {
            this.addLoadingLayer(event.getUserData());
        }, this);

        cc.director.on(Events.CLOSE_LOADING_LAYER, () => {
            this.removeLoadingLayer();
        }, this);

        cc.director.on(Events.UNLOAD_STARTLAYER, () => {
            this.unLoadStartLayer();
        }, this);

        cc.director.on(Events.UNLOAD_ENDLESSGAMELAYER, () => {
            this.unloadWuJingPres();
        }, this);

        cc.director.on(Events.UNLOAD_STAGEMAPLAYER, () => {
            this.unloadMap();
        }, this);

        cc.director.on(Events.UNLOAD_STAGEGAMELAYER, () => {
            this.unloadStage();
        }, this);

        cc.director.on(Events.OPEN_PROP_SHOP, (event: cc.Event.EventCustom) => {
            this.openPropShop(event.getUserData());
        }, this);

        cc.director.on(Events.OPEN_GOLD_SHOP, () => {}, this);

        cc.director.on(Events.OPEN_UNLOCK_SHARE, () => {
            this.openUnLockShareLayer();
        }, this);

        cc.director.on(Events.Event_OpenCommonRewardUI, (event: cc.Event.EventCustom) => {
            const data = event.getUserData();
            this.openCommonRewardUI(data.type, data.num, data.doubleFlag);
        }, this);

        cc.game.on(cc.game.EVENT_HIDE, () => {
            console.log("游戏进入后台");
            Platform.instance.onHide();
        }, this);

        cc.game.on(cc.game.EVENT_SHOW, () => {
            console.log("游戏恢复前台");
            Platform.instance.onShow();
        }, this);

        if (cc.sys.os === cc.sys.OS_ANDROID) {
            console.log("Fuck back key");
            cc.systemEvent.on(cc.SystemEvent.EventType.KEY_DOWN, this.onKeyDown, this);
        }
    }

    private addGameLayer() {
        PrefabMgr.instance.loadPrefab("prefab/gameLayer", (prefab: cc.Prefab) => {
            if (prefab && !this.node.getChildByName("gameLayer")) {
                const node = cc.instantiate(prefab);
                node.name = "gameLayer";
                node.parent = this.node;
                
                const event = new cc.Event.EventCustom(Events.CLOSE_LOADING_LAYER);
                cc.director.dispatchEvent(event);
            }
        });
    }

    private removeGameLayer(layerType: string) {
        const node = this.node.getChildByName("gameLayer");
        if (node) {
            node.destroy();
        }
        this.gotoLayer(layerType);
    }

    private addStageGameLayer() {
        PrefabMgr.instance.loadPrefab("prefab/Stage/stageGameLayer", (prefab: cc.Prefab) => {
            if (prefab && !this.node.getChildByName("stageGameLayer")) {
                const node = cc.instantiate(prefab);
                node.name = "stageGameLayer";
                node.parent = this.node;
                
                const event = new cc.Event.EventCustom(Events.CLOSE_LOADING_LAYER);
                cc.director.dispatchEvent(event);
            }
        });
    }

    private removeStageGameLayer(layerType: string, isAutoNext?: boolean) {
        const node = this.node.getChildByName("stageGameLayer");
        if (node) {
            node.destroy();
        }
        this.gotoLayer(layerType, isAutoNext);
    }

    private addStageMapLayer(isAutoNext?: boolean) {
        PrefabMgr.instance.loadPrefab("prefab/Stage/stageMapLayer", (prefab: cc.Prefab) => {
            if (prefab) {
                let node = this.node.getChildByName("stageMapLayer");
                if (node) {
                    node.destroy();
                }
                
                node = cc.instantiate(prefab);
                node.name = "stageMapLayer";
                node.parent = this.node;
                node.getComponent(StageMapLayer)!.isAutoNext(isAutoNext);
            } else {
                this.addStartLayer();
            }
        });
    }

    private removeStageMapLayer(layerType: string) {
        const node = this.node.getChildByName("stageMapLayer");
        if (node) {
            const pos = node.getComponent(StageMapLayer)!.getPos();
            StageConfigManager.instance.setMapLastPosition(pos);
            node.destroy();
        }
        this.gotoLayer(layerType);
    }

    private addStartLayer() {
        PrefabMgr.instance.loadPrefab("prefab/startLayer", (prefab: cc.Prefab) => {
            if (prefab && !this.node.getChildByName("startLayer")) {
                const node = cc.instantiate(prefab);
                node.name = "startLayer";
                this.node.addChild(node, 100);
                
                const event = new cc.Event.EventCustom(Events.CLOSE_LOADING_LAYER);
                cc.director.dispatchEvent(event);
            }
        });
    }

    private removeStartLayer(layerType: string) {
        const node = this.node.getChildByName("startLayer");
        if (node) {
            node.destroy();
        }
        this.gotoLayer(layerType);
    }

    private gotoLayer(layerType: string, isAutoNext?: boolean) {
        switch (layerType) {
            case "endlessGameLayer":
                this.addGameLayer();
                break;
            case "stageGameLayer":
                this.addStageGameLayer();
                break;
            case "startLayer":
                this.addStartLayer();
                break;
            case "stageMapLayer":
                this.addStageMapLayer(isAutoNext);
                break;
        }
    }

    private openPopLayer(desc: string, yesCallfunc: Function, noCallfunc: Function, parent?: cc.Node) {
        PrefabMgr.instance.loadPrefab("prefab/popLayer", (prefab: cc.Prefab) => {
            if (prefab && !this.node.getChildByName("popLayer")) {
                const node = cc.instantiate(prefab);
                node.name = "popLayer";
                node.zIndex = 10001;
                node.parent = parent || this.node;
                
                const popLayer = node.getComponent(PopLayer)!;
                popLayer.setYesBtnCallfunc(yesCallfunc);
                popLayer.setNoBtnCallfunc(noCallfunc);
                popLayer.setDesc(desc);
            }
        });
    }

    private openPropShop(data: any) {
        const layerName = "stagePropShopLayer";
        PrefabMgr.instance.loadPrefab("prefab/Stage/" + layerName, (prefab: cc.Prefab) => {
            if (prefab) {
                if (this.node.getChildByName(layerName)) {
                    return;
                }
                
                const node = cc.instantiate(prefab);
                node.getComponent(GameStageShop)!.setData(data);
                node.zIndex = 1000;
                node.name = layerName;
                node.parent = cc.Canvas.instance.node;
            }
        });
    }

    private openGoldShop(fromMain: boolean) {
        const layerName = "goldShop";
        PrefabMgr.instance.loadPrefab("prefab/goldShop/" + layerName, (prefab: cc.Prefab) => {
            if (prefab) {
                if (this.node.getChildByName(layerName)) {
                    return;
                }
                
                const node = cc.instantiate(prefab);
                node.zIndex = 1000;
                node.name = layerName;
                node.parent = this.node;
                node.getComponent(GoldShop)!.formMain = fromMain;
            }
        });
    }

    private openTaskLayer(fromMain: boolean) {
        const layerName = "taskLayer";
        PrefabMgr.instance.loadPrefab("prefab/task/" + layerName, (prefab: cc.Prefab) => {
            if (prefab && !this.node.getChildByName(layerName)) {
                const node = cc.instantiate(prefab);
                node.name = layerName;
                node.zIndex = 10001;
                node.parent = this.node;
                node.getComponent(TaskLayer)!.formMain = fromMain;
            }
        });
    }

    private closeTaskLayer() {
        const node = this.node.getChildByName("taskLayer");
        if (node) {
            node.destroy();
        }
    }

    private addLoadingLayer(callback: Function) {
        if (!this.node.getChildByName("LayerLoading") && this.loadingPre) {
            const node = cc.instantiate(this.loadingPre);
            node.name = "LayerLoading";
            node.zIndex = 10001;
            node.parent = this.node;
            node.getComponent(LayerLoading)!.setCallFunc(callback);
        }
    }

    private removeLoadingLayer() {
        const node = this.node.getChildByName("LayerLoading");
        if (node) {
            node.getComponent(LayerLoading)!.remove();
        }
    }

    private openGameBoxLayer() {
        const layerName = "gameBoxLayer";
        PrefabMgr.instance.loadPrefab("prefab/gameBox/" + layerName, (prefab: cc.Prefab) => {
            if (prefab && !this.node.getChildByName(layerName)) {
                const node = cc.instantiate(prefab);
                node.name = layerName;
                node.zIndex = 10001;
                node.parent = this.node;
            }
        });
    }

    private openUnLockShareLayer() {
        const layerName = "shareUnLockLayer";
        PrefabMgr.instance.loadPrefab("prefab/" + layerName, (prefab: cc.Prefab) => {
            if (prefab && !this.node.getChildByName(layerName)) {
                const node = cc.instantiate(prefab);
                node.name = layerName;
                node.zIndex = 1;
                node.parent = this.node;
            }
        });
    }

    private openCommonRewardUI(type: number, num: number, doubleFlag: boolean) {
        const isDouble = !doubleFlag;
        const nodeName = "doubleToolNode";
        
        PrefabMgr.instance.loadPrefab("prefab/" + nodeName, (prefab: cc.Prefab) => {
            if (prefab) {
                const node = cc.instantiate(prefab);
                node.name = nodeName;
                node.position = cc.Vec2.ZERO;
                node.parent = this.node;
                node.zIndex = 2000;
                node.getComponent(DoubleGetManager)!.initDoubleNode(type, num, null, isDouble);
                this.doubleNode = node;
            }
        });
    }

    private unLoadStartLayer() {
        PrefabMgr.instance.unLoadStartPres();
    }

    private loadWuJingPres(callback?: Function) {
        PrefabMgr.instance.loadWuJingPres(() => {
            callback && callback();
        });
    }

    private unloadWuJingPres() {
        PrefabMgr.instance.unloadWuJingPres();
    }

    private loadStage(callback?: Function) {
        PrefabMgr.instance.loadStage(() => {
            callback && callback();
        });
    }

    private unloadMap() {
        PrefabMgr.instance.unloadMap();
    }

    private unloadStage() {
        PrefabMgr.instance.unloadStage();
    }

    private onKeyDown(event: EventKeyboard) {
        switch (event.keyCode) {
            case cc.macro.KEY.back:
                console.log("key back!!!!");
                break;
        }
        return true;
    }
}