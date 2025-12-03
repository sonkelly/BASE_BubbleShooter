import { AudioMgr } from './AudioMgr';
import { PrefabMgr } from './PrefabMgr';
import { DataManager2 } from './DataManager2';
import { Platform } from './Platform';

const { ccclass, property } = cc._decorator;

@ccclass
export class GameStageShopItem extends cc.Component {
    @property(cc.Sprite)
    itemSp: cc.Sprite | null = null;

    @property(cc.SpriteAtlas)
    uiAtlas: cc.SpriteAtlas | null = null;

    @property(cc.Node)
    videoBtnNode: cc.Node | null = null;

    @property(cc.Node)
    unVideoBtnNode: cc.Node | null = null;

    @property(cc.Node)
    lightBgNode: cc.Node | null = null;

    private data: any = null;

    onLoad() {
        if (this.lightBgNode) {
            this.lightBgNode.runAction(cc.sequence(cc.fadeIn(.5), cc.fadeOut(.5)).repeatForever())
        }
    }

    start() {
        // start method implementation
    }

    setData(data: any) {
        this.data = data;
        if (this.itemSp && this.uiAtlas) {
            const spriteFrame = this.uiAtlas.getSpriteFrame(`ui_zhuanpan_dj_100${data.index}`);
            if (spriteFrame) {
                this.itemSp.spriteFrame = spriteFrame;
            }
        }
        this.flushUI();
    }

    controlLightNode(active: boolean) {
        if (this.lightBgNode) {
            this.lightBgNode.active = active;
        }
    }

    flushUI() {
        if (this.videoBtnNode && this.unVideoBtnNode && this.data) {
            const isPropGet = DataManager2.instance.propGetList[this.data.index];
            this.videoBtnNode.active = !isPropGet;
            this.unVideoBtnNode.active = isPropGet;
        }
    }

    videoBtnClick() {
        AudioMgr.instance.playEffect('btn.mp3');
        Platform.instance.createRewardedVideoAd('', (success: boolean) => {
            if (success && this.data) {
                DataManager2.instance.propGetList[this.data.index] = true;
                this.flushUI();
                
                // Firebase event tracking
                const firebaseEvents: { [key: number]: string } = {
                    1: 'Crossboardrocket_ad',
                    2: 'Verticalrocket_ad', 
                    3: 'Rainball_ad',
                    4: 'Bomb_ad'
                };
                
                const eventName = firebaseEvents[this.data.index];
                if (eventName && window.firebaseSdkManager) {
                    window.firebaseSdkManager.event(eventName, 1);
                }
                
                // Load prefab
                const prefabName = 'doubleToolNode';
                PrefabMgr.instance.loadPrefab(`prefab/${prefabName}`, (prefab: any) => {
                    if (prefab) {
                        const node = cc.instantiate(prefab);
                        node.name = prefabName;
                        node.position = new cc.Vec2(0, 0);
                        node.parent = cc.Canvas.instance.node;
                        node.zIndex = 1000;
                        
                        const doubleGetManager = node.getComponent('DoubleGetManager');
                        if (doubleGetManager) {
                            doubleGetManager.initDoubleNode(1000 + this.data.index, 1, null, false);
                        }
                    }
                });
            }
        });
    }
}