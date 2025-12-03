import { AudioMgr } from './AudioMgr';
import { PrefabMgr } from './PrefabMgr';
import { TaskManager2 } from './TaskManager2';
import { Events } from './Events';

const { ccclass, property } = cc._decorator;

interface TaskData {
    infoStr: string;
    rewardId: string;
    rewardNum: number;
    cNum: number;
    targetNum: number;
    isGet: number;
    sceneType: string;
}

@ccclass
export class TaskItem2 extends cc.Component {
    @property(cc.Sprite)
    barSp: cc.Sprite | null = null;
    
    @property(cc.Sprite)
    itemSp: cc.Sprite | null = null;
    
    @property(cc.Label)
    rewardNum: cc.Label | null = null;
    
    @property(cc.Label)
    targetLb: cc.Label | null = null;
    
    @property(cc.Label)
    infoLael: cc.Label | null = null;
    
    @property(cc.SpriteAtlas)
    uiAtlas: cc.SpriteAtlas | null = null;
    
    @property(cc.Node)
    goBtnNode: cc.Node | null = null;
    
    @property(cc.Node)
    getBtnNode: cc.Node | null = null;
    
    @property(cc.Node)
    haveGetBtnNode: cc.Node | null = null;
    
    @property(cc.Node)
    taskLayer: cc.Node | null = null;

    private data: TaskData | null = null;

    start(): void {}

    setData(data: TaskData, taskLayer: cc.Node): void {
        this.data = data;
        this.taskLayer = taskLayer;
        
        if (this.infoLael) this.infoLael.string = data.infoStr;
        
        if (this.itemSp && this.uiAtlas) {
            const spriteFrame = this.uiAtlas.getSpriteFrame(`ui_zhuanpan_dj_${data.rewardId}`);
            if (spriteFrame) {
                this.itemSp.spriteFrame = spriteFrame;
            }
        }
        
        if (this.barSp) {
            this.barSp.fillRange = data.cNum / data.targetNum;
        }
        
        if (this.targetLb) {
            this.targetLb.string = `${data.cNum}/${data.targetNum}`;
        }
        
        if (this.rewardNum) {
            this.rewardNum.string = `:${data.rewardNum}`;
        }
        
        if (this.goBtnNode && this.getBtnNode && this.haveGetBtnNode) {
            this.goBtnNode.active = false;
            this.getBtnNode.active = false;
            this.haveGetBtnNode.active = false;
            
            if (data.isGet === 1) {
                this.haveGetBtnNode.active = true;
            } else if (data.cNum >= data.targetNum) {
                this.getBtnNode.active = true;
            } else {
                this.goBtnNode.active = true;
            }
        }
    }

    goBtnClikc(): void {
        AudioMgr.instance.playEffect("btn.mp3");
        
        const closeEvent = new cc.Event.EventCustom(Events.CLOSE_TASK_LAYER);
        cc.director.dispatchEvent(closeEvent);
        
        if (!this.data) return;
        
        switch (this.data.sceneType) {
            case "game":
                const openEvent = new cc.Event.EventCustom(Events.OPEN_STAGE_MAP_LAYER);
                cc.director.dispatchEvent(openEvent);
                break;
                
            case "turntable":
                const circleNode = "circleNode";
                PrefabMgr.instance.loadPrefab(`prefab/${circleNode}`, (prefab: any) => {
                    if (!prefab) return;
                    
                    if (this.node.getChildByName(circleNode)) return;
                    
                    const node = cc.instantiate(prefab);
                    node.zIndex = 1000;
                    node.name = circleNode;
                    
                    const canvas = cc.director.getScene()?.getChildByName('cc.Canvas');
                    if (canvas) {
                        node.parent = canvas;
                    }
                    
                    const turnPlateManager = node.getComponent("TurnPlateManager");
                    if (turnPlateManager) {
                        turnPlateManager.initTurnPlateManager();
                        turnPlateManager.bindStarGameScene(this);
                        turnPlateManager.formMain = true;
                    }
                    
                    // Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开转盘界面", "");
                });
                break;
        }
    }

    getBtnClikc(): void {
        AudioMgr.instance.playEffect("btn.mp3");
        
        if (!this.data) return;
        
        this.data.isGet = 1;
        TaskManager2.instance.saveTaskList();
        this.setData(this.data, this.taskLayer!);
        
        const doubleToolNode = "doubleToolNode";
        PrefabMgr.instance.loadPrefab(`prefab/${doubleToolNode}`, (prefab: any) => {
            if (!prefab) return;
            
            const node = cc.instantiate(prefab);
            node.zIndex = 90000;
            node.name = doubleToolNode;
            node.position = cc.Vec2.ZERO;
            
            if (this.taskLayer) {
                node.parent = this.taskLayer;
            }
            
            const doubleGetManager = node.getComponent("DoubleGetManager");
            if (doubleGetManager && this.data) {
                doubleGetManager.initDoubleNode(this.data.rewardId, this.data.rewardNum, () => {});
            }
        });
    }
}