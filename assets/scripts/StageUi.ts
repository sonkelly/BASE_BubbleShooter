import { PrefabMgr } from './PrefabMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { AudioMgr } from './AudioMgr';
import { StageConfigManager } from './StageConfigManager';
import { PaoPaoManager } from './PaoPaoManager';
import { Events } from './Events';
import { StagePaoTa } from './StagePaoTa';

const { ccclass, property } = cc._decorator;

@ccclass
export class StageUi extends cc.Component {
    @property({ type: cc.Node })
    paoTa: cc.Node | null = null;

    @property({ type: [cc.Label] })
    propNums: cc.Label[] = [];

    @property({ type: [cc.Node] })
    propBtns: cc.Node[] = [];

    @property({ type: cc.Button })
    shopBtn: cc.Button | null = null;

    private _paopaoAltas: any = null;
    private _selected: { [key: string]: boolean } = {};
    private _preGetPropId: number = 0;

    setPaoPaoAltas(atlas: any) {
        this._paopaoAltas = atlas;
        if (this.paoTa) {
            const stagePaoTa = this.paoTa.getComponent(StagePaoTa);
            if (stagePaoTa) {
                stagePaoTa.setPaoPaoAltas(atlas);
            }
        }
    }

    start() {
        this._selected = {};
        this.freshPropNum();
        this.addEvents();
    }

    addEvents() {
        cc.director.on(Events.FRESH_PROP_NUM, this.freshPropNum, this);
        cc.director.on(Events.RESTART, this.resetPropsSelected, this);
    }

    onDestroy() {
        cc.director.targetOff(this);
    }

    touchBegin(event: any) {
        if (this.paoTa) {
            const stagePaoTa = this.paoTa.getComponent(StagePaoTa);
            if (stagePaoTa) {
                stagePaoTa.touchBegin(event);
            }
        }
    }

    touchMove(event: any) {
        if (this.paoTa) {
            const stagePaoTa = this.paoTa.getComponent(StagePaoTa);
            if (stagePaoTa) {
                stagePaoTa.touchMove(event);
            }
        }
    }

    touchEnd(event: any) {
        if (this.paoTa) {
            const stagePaoTa = this.paoTa.getComponent(StagePaoTa);
            if (stagePaoTa) {
                stagePaoTa.touchEnd(event);
            }
        }
    }

    touchCancel(event: any) {
        if (this.paoTa) {
            const stagePaoTa = this.paoTa.getComponent(StagePaoTa);
            if (stagePaoTa) {
                stagePaoTa.touchCancel(event);
            }
        }
    }

    setMotionStreakEnable(enable: boolean) {
        if (this.paoTa) {
            const stagePaoTa = this.paoTa.getComponent(StagePaoTa);
            if (stagePaoTa) {
                stagePaoTa.setMotionStreakEnable(enable);
            }
        }
    }

    onPropsClick(event: any, propId: string) {
        if (StageConfigManager.instance.getEliMutex() || 
            (this.paoTa && this.paoTa.getComponent(StagePaoTa)?.getStatus() !== "normal")) {
            return;
        }

        const id = parseInt(propId);
        this.switchSelected(id);
        AudioMgr.instance.playEffect("btn.mp3");

        let guideId = 1001;
        switch (id) {
            case 101:
                guideId = 1001;
                break;
            case 102:
                guideId = 1002;
                break;
            case 103:
                guideId = 1003;
                break;
            case 104:
                guideId = 1004;
                break;
        }

        if (!PaoPaoManager.instance.isGuide(guideId)) {
            const customEvent = new cc.Event.EventCustom(Events.OPEN_GUIDE_LAYER);
            (customEvent as any).setUserData(guideId);
            cc.director.dispatchEvent(customEvent);
        }
    }

    switchSelected(propId: number) {
        if (this.getSelected(propId)) {
            this.setSelected(propId, false);
        } else {
            if (StageConfigManager.instance.getPropsNum(propId) <= 0) {
                this.doPropNoEnough(propId);
                return;
            }
            
            this.setSelected(propId, true);
            console.log("===>propid: " + propId);
            
            for (const key in StageConfigManager.instance.propId) {
                const otherPropId = (StageConfigManager.instance.propId as any)[key];
                console.log("===>propid: " + otherPropId);
                if (propId !== otherPropId) {
                    this.setSelected(otherPropId, false);
                }
            }
        }

        if (this.paoTa) {
            const stagePaoTa = this.paoTa.getComponent(StagePaoTa);
            if (stagePaoTa) {
                const isSelected = this.getSelected(propId);
                console.log("switchSelected : " + isSelected);
                stagePaoTa.switchProps(propId, isSelected);
            }
        }
    }

    setSelected(propId: number, selected: boolean) {
        const key = propId.toString();
        if (this._selected[key] !== selected) {
            this._selected[key] = selected;
            const index = propId - StageConfigManager.instance.propId.BOMB;
            
            if (index >= 0 && index < this.propBtns.length) {
                if (selected) {
                    PrefabMgr.instance.loadPrefab("Effect/choose_ef", (prefab: any) => {
                        if (prefab) {
                            const effect = cc.instantiate(prefab);
                            effect.name = "choose_ef";
                            const icon = this.propBtns[index].getChildByName("icon");
                            if (icon) {
                                effect.parent = icon;
                                effect.position.set(effect.position.x, 5, 0);
                            }
                        }
                    });
                } else {
                    const icon = this.propBtns[index].getChildByName("icon");
                    if (icon) {
                        const effect = icon.getChildByName("choose_ef");
                        if (effect) {
                            effect.destroy();
                        }
                    }
                }
            }
        }
    }

    getSelected(propId: number): boolean {
        return this._selected[propId.toString()] || false;
    }

    resetPropsSelected() {
        for (const key in StageConfigManager.instance.propId) {
            const propId = (StageConfigManager.instance.propId as any)[key];
            this.setSelected(propId, false);
        }
    }

    doPropNoEnough(propId: number) {
        const customEvent = new cc.Event.EventCustom(Events.OPEN_PROP_SHOP);
        (customEvent as any).setUserData(propId);
        cc.director.dispatchEvent(customEvent);
    }

    share(force: boolean) {
        if (GameCfg.shareState) {
            PaoPaoUtil.instance.getSharePic((success: boolean) => {
                if (success) {
                    this.getSuccess();
                } else {
                    console.error("分享失败");
                    PaoPaoUtil.instance.showModal(() => {
                        this.share(true);
                    });
                }
            }, force);
        } else {
            console.error("目前状态不能share");
            // Platform.instance.showToast("Insufficient number of times, please come back tomorrow!");
        }
    }

    getSuccess() {
        StageConfigManager.instance.addProp(this._preGetPropId, 1);
        StageConfigManager.instance.usePropRewardNum(this._preGetPropId);
        StageConfigManager.instance.changeMetexByModule("PropGet" + this._preGetPropId);
    }

    freshPropNum() {
        for (const key in StageConfigManager.instance.propNum) {
            const propId = parseInt(key);
            const index = propId - StageConfigManager.instance.propId.BOMB;
            const count = StageConfigManager.instance.getPropsNum(propId);
            
            if (index < 0 || index >= this.propNums.length) {
                console.error("idx: " + index);
                return;
            }
            
            if (index < 0 || index >= this.propBtns.length) {
                console.error("idx: " + index);
                return;
            }
            
            const numBg = this.propBtns[index].getChildByName("numBg");
            if ((StageConfigManager.instance.propNum as any)[propId] < 1) {
                this.propNums[index].string = ":";
            } else {
                if (numBg) {
                    numBg.active = true;
                }
                this.propNums[index].string = count.toString();
            }
        }
    }

    onCardShopBtnCallfunc() {
        // Implementation for card shop button
    }

    onTurnTableBtnCallfunc() {
        const customEvent = new cc.Event.EventCustom(Events.OPEN_TURN_TABLE);
        cc.director.dispatchEvent(customEvent);
        AudioMgr.instance.playEffect("btn.mp3");
    }
}