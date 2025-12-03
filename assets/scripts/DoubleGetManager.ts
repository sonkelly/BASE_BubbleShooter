import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { PrefabMgr } from './PrefabMgr';
import { AudioMgr } from './AudioMgr';
import { PaoPaoManager } from './PaoPaoManager';
import { StageConfigManager } from './StageConfigManager';
import { Platform } from './Platform';
import { TurnPlateManager } from './TurnPlateManager';

const { ccclass, property } = cc._decorator;

@ccclass
export class DoubleGetManager extends cc.Component {
    @property(cc.Sprite)
    toolSp: cc.Sprite | null = null;

    @property(cc.Label)
    toolNumLabel: cc.Label | null = null;

    @property(cc.Button)
    videoBtn: cc.Button | null = null;

    @property
    baseUrl: string = "images/paopao/";

    @property
    toolNum: number = 0;

    @property
    toolType: number = 0;

    @property(cc.SpriteAtlas)
    paopaoAltas: cc.SpriteAtlas | null = null;

    @property(cc.Animation)
    guangAni: cc.Animation | null = null;

    @property(cc.Node)
    turntableBtnNode: cc.Node | null = null;

    private clickDoubleFlag: boolean = false;
    private closeCB: (() => void) | null = null;

    onLoad() {
        if (this.guangAni) {
            this.guangAni.on('finished', this.onGuangFinished, this);
        }
    }

    onGuangFinished() {
        if (this.guangAni) {
            this.guangAni.play('gongxihuode_loop__ef');
        }
    }

    initDoubleNode(t: number, e: number, i: () => void, o: boolean = true, n: boolean = false) {
        this.clickDoubleFlag = false;
        this.closeCB = i;
        this.toolNum = e;
        this.toolType = t;
        
        if (this.videoBtn) {
            this.videoBtn.enabled = true;
        }
        
        if (this.turntableBtnNode) {
            this.turntableBtnNode.active = n;
        }

        let a = "";
        if (t === PaoPaoManager.instance.propId.BOMB) {
            a = "ui_zhuanpan_dj_1001";
        } else if (t === PaoPaoManager.instance.propId.COLOR) {
            a = "ui_zhuanpan_dj_1002";
        } else if (t === PaoPaoManager.instance.propId.ARROW) {
            a = "ui_zhuanpan_dj_1003";
        } else if (t === PaoPaoManager.instance.propId.ROWELI) {
            a = "ui_zhuanpan_dj_1004";
        } else if (t === PaoPaoManager.instance.propId.Gold) {
            a = "tb_jb04";
            if (this.toolNumLabel) {
                this.toolNumLabel.node.position.y -= 30;
            }
            if (this.toolSp) {
                this.toolSp.node.setScale(1, 1);
            }
        }

        if (this.toolSp && this.paopaoAltas) {
            this.toolSp.spriteFrame = this.paopaoAltas.getSpriteFrame(a);
        }

        if (this.toolNumLabel) {
            this.toolNumLabel.string = ":" + parseInt(e.toString());
        }

        console.log("initDoubleNode type = num = ", t, e);

        if (this.videoBtn) {
            this.videoBtn.node.active = o;
        }
    }

    closeBtnClick() {
        this.node.destroy();
        if (this.closeCB) {
            this.closeCB();
        }
        AudioMgr.instance.playEffect("btn.mp3");
    }

    getBtnAsw() {
        console.log("getBtnAsw type = num = ", this.toolType, this.toolNum);
        
        // SDK toast message
        // sdk.showToast("奖励已送达!", 3000);
        
        if (this.videoBtn) {
            this.videoBtn.enabled = true;
        }

        if (this.toolType === PaoPaoManager.instance.propId.Gold) {
            StageConfigManager.instance.addDiamond(this.toolNum);
            if (this.clickDoubleFlag) {
                Platform.instance.logEvent(Platform.instance.LogEventType.GetCurrency, "获得了双倍金币", this.toolNum.toString());
            } else {
                Platform.instance.logEvent(Platform.instance.LogEventType.GetCurrency, "获得了金币", this.toolNum.toString());
            }
        } else {
            const parent = this.node.parent;
            if (parent && parent.getComponent(TurnPlateManager)) {
                const turnPlateManager = parent.getComponent(TurnPlateManager);
                if (turnPlateManager && turnPlateManager.circleNode) {
                    turnPlateManager.circleNode.rotation = 0;
                }
                PaoPaoManager.instance.addProp(this.toolType, this.toolNum);
            } else if (parent && (parent.getComponent("taskLayer") || parent.getComponent("InitScene"))) {
                PaoPaoManager.instance.addProp(this.toolType, this.toolNum);
            } else if (parent) {
                PaoPaoManager.instance.addProp(this.toolType, this.toolNum);
            } else {
                if (this.toolSp) {
                    const worldPos = this.toolSp.node.parent!.parent!.worldPosition;
                    // Custom event dispatch logic would need to be adapted
                    // This is a simplified version
                    cc.director.emit('REWARD_PROP_BY_ID', {
                        position: worldPos,
                        propId: this.toolType,
                        propCount: this.toolNum
                    });
                }
            }

            const propNames: { [key: number]: string } = {
                1001: "炸弹",
                101: "炸弹",
                1002: "魔力球",
                102: "魔力球",
                103: "激光球",
                1003: "激光球",
                1004: "消一行",
                104: "消一行"
            };

            if (this.clickDoubleFlag) {
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "获得了双倍道具", propNames[this.toolType] || "");
            } else {
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "获得了道具", propNames[this.toolType] || "");
            }
        }

        this.node.destroy();
        if (this.closeCB) {
            this.closeCB();
        }
        AudioMgr.instance.playEffect("btn.mp3");
    }

    doubleGetAsw() {
        AudioMgr.instance.playEffect("btn.mp3");
        
        // Firebase event
        // window.firebaseSdkManager.event("Spindouble_click", 1);
        
        Platform.instance.createRewardedVideoAd("", (success: boolean) => {
            if (success) {
                this.toolNum *= 2;
                if (this.toolNumLabel) {
                    this.toolNumLabel.string = ":" + parseInt(this.toolNum.toString());
                    
                    const scale1 = new cc.Vec3(1.5, 1.5, 1);
                    const scale2 = new cc.Vec3(1, 1, 1);
                    
                    // cc.Action sequence implementation would need to be adapted
                    // This is a simplified version
                    setTimeout(() => {
                        this.getBtnAsw();
                    }, 600);
                }
                
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "有效视频观看", "奖励翻倍");
                this.clickDoubleFlag = true;
            }
        }, () => {});
    }

    openLuckyNode() {
        AudioMgr.instance.playEffect("btn.mp3");
        const nodeName = "circleNode";
        
        PrefabMgr.instance.loadPrefab("prefab/" + nodeName, (prefab: cc.Node | null) => {
            if (prefab) {
                if (this.node.getChildByName(nodeName)) {
                    return;
                }
                
                const node = cc.instantiate(prefab);
                node.zIndex = 90000;
                node.name = nodeName;
                node.parent = this.node;
                
                const turnPlateManager = node.getComponent(TurnPlateManager);
                if (turnPlateManager) {
                    turnPlateManager.initTurnPlateManager();
                    turnPlateManager.bindStarGameScene(this);
                    // turnPlateManager.formMain = true;
                }
                
                Platform.instance.logEvent(Platform.instance.LogEventType.SelectContent, "打开转盘界面", "");
            }
        });
    }

    share(t: boolean) {
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic((success: boolean) => {
                if (success) {
                    if (this.videoBtn) {
                        this.videoBtn.node.active = false;
                        this.videoBtn.interactable = false;
                    }
                    
                    this.toolNum *= 2;
                    if (this.toolNumLabel) {
                        this.toolNumLabel.string = ":" + parseInt(this.toolNum.toString());
                        
                        // cc.Action sequence implementation would need to be adapted
                        setTimeout(() => {
                            this.getBtnAsw();
                        }, 1900);
                    }
                } else {
                    console.error("分享失败");
                    PaoPaoUtil.instance.showModal(() => {
                        this.share(true);
                    });
                }
            }, t);
        } else {
            console.error("目前状态不能share");
            Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    start() {
        PaoPaoUtil.instance.createVedio(GameCfg.videoIdArr[9]);
    }

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }
}