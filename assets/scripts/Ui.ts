import { PrefabMgr } from './PrefabMgr';
import { GameCfg } from './GameCfg';
import { PaoPaoUtil } from './PaoPaoUtil';
import { AudioMgr } from './AudioMgr';
import { PaoPaoManager } from './PaoPaoManager';
import { Events } from './Events';
import { PaoTa } from './PaoTa';

const { ccclass, property } = cc._decorator;

@ccclass
export class Ui extends cc.Component {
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

    public setPaoPaoAltas(altas: any): void {
        this._paopaoAltas = altas;
        if (this.paoTa) {
            const paoTaComp = this.paoTa.getComponent(PaoTa);
            if (paoTaComp) {
                paoTaComp.setPaoPaoAltas(altas);
            }
        }
    }

    start(): void {
        this._selected = {};
        this.freshPropNum();
        this.addEvents();
    }

    addEvents(): void {
        cc.director.on(Events.FRESH_PROP_NUM, this.freshPropNum, this);
        cc.director.on(Events.RESTART, this.resetPropsSelected, this);
    }

    onDestroy(): void {
        cc.director.targetOff(this);
    }

    touchBegin(event: EventTouch): void {
        if (this.paoTa) {
            const paoTaComp = this.paoTa.getComponent(PaoTa);
            if (paoTaComp) {
                paoTaComp.touchBegin(event);
            }
        }
    }

    touchMove(event: EventTouch): void {
        if (this.paoTa) {
            const paoTaComp = this.paoTa.getComponent(PaoTa);
            if (paoTaComp) {
                paoTaComp.touchMove(event);
            }
        }
    }

    touchEnd(event: EventTouch): void {
        if (this.paoTa) {
            const paoTaComp = this.paoTa.getComponent(PaoTa);
            if (paoTaComp) {
                paoTaComp.touchEnd(event);
            }
        }
    }

    touchCancel(event: EventTouch): void {
        if (this.paoTa) {
            const paoTaComp = this.paoTa.getComponent(PaoTa);
            if (paoTaComp) {
                paoTaComp.touchCancel(event);
            }
        }
    }

    onPropsClick(event: any, propId: string): void {
        if (PaoPaoManager.instance.getEliMutex() || 
            (this.paoTa && this.paoTa.getComponent(PaoTa)?.getStatus() !== "normal")) {
            return;
        }

        const id = typeof propId === 'string' ? parseInt(propId) : propId;
        
        this.switchSelected(id);
        AudioMgr.instance.playEffect("btn.mp3");

        if (!PaoPaoManager.instance.isGuide(propId)) {
            const customEvent = new cc.Event.EventCustom(Events.OPEN_GUIDE_LAYER);
            (customEvent as any).setUserData(id);
            cc.director.dispatchEvent(customEvent);
        }
    }

    switchSelected(propId: number): void {
        if (this.getSelected(propId)) {
            this.setSelected(propId, false);
        } else {
            if (PaoPaoManager.instance.getPropsNum(propId) <= 0) {
                this.doPropNoEnough(propId);
                return;
            }

            this.setSelected(propId, true);
            
            console.log("===>propid: " + propId);
            console.log("===>PaoPaoManager.instance.propId: ", PaoPaoManager.instance.propId);

            for (const key in PaoPaoManager.instance.propId) {
                const currentPropId = PaoPaoManager.instance.propId[key];
                console.log("===>propid: " + currentPropId);
                if (propId !== currentPropId) {
                    this.setSelected(currentPropId, false);
                }
            }
        }

        if (this.paoTa) {
            const paoTaComp = this.paoTa.getComponent(PaoTa);
            if (paoTaComp) {
                const isSelected = this.getSelected(propId) ? "true" : "false";
                console.log("switchSelected : " + isSelected);
                paoTaComp.switchProps(propId, this.getSelected(propId));
            }
        }
    }

    setSelected(propId: number, selected: boolean): void {
        const key = "" + propId;
        if (this._selected[key] !== selected) {
            this._selected[key] = selected;
            const index = propId - PaoPaoManager.instance.propId.BOMB;
            
            if (index >= 0 && index < this.propBtns.length) {
                if (selected) {
                    PrefabMgr.instance.loadPrefab("Effect/choose_ef", (prefab: any) => {
                        if (prefab) {
                            const effect = cc.instantiate(prefab);
                            effect.name = "choose_ef";
                            const icon = this.propBtns[index].getChildByName("icon");
                            if (icon) {
                                effect.parent = icon;
                                effect.setPosition(effect.position.x, 5);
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
        return !!this._selected["" + propId];
    }

    resetPropsSelected(): void {
        for (const key in PaoPaoManager.instance.propId) {
            const propId = (PaoPaoManager.instance.propId as any)[key];
            this.setSelected(propId, false);
        }
    }

    doPropNoEnough(propId: number): void {
        const customEvent = new cc.Event.EventCustom(Events.OPEN_PROP_SHOP);
        (customEvent as any).setUserData(propId);
        this._eventTarget.emit(Events.OPEN_PROP_SHOP, customEvent);
    }

    share(force: boolean): void {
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

    getSuccess(): void {
        PaoPaoManager.instance.addProp(this._preGetPropId, 1);
        PaoPaoManager.instance.usePropRewardNum(this._preGetPropId);
        PaoPaoManager.instance.changeMetexByModule("PropGet" + this._preGetPropId);
    }

    freshPropNum(): void {
        const propData = PaoPaoManager.instance.getPropData();
        for (const propIdStr in propData) {
            const propId = parseInt(propIdStr);
            const index = propId - PaoPaoManager.instance.propId.BOMB;
            const count = PaoPaoManager.instance.getPropsNum(propId);

            if (index < 0 || index >= this.propNums.length) {
                console.error("idx: " + index);
                return;
            }

            if (index < 0 || index >= this.propBtns.length) {
                console.error("idx: " + index);
                return;
            }

            const numBg = this.propBtns[index].getChildByName("numBg");
            if (count < 1) {
                this.propNums[index].string = ":";
            } else {
                if (numBg) {
                    numBg.active = true;
                }
                this.propNums[index].string = count.toString();
            }
        }
    }

    onCardShopBtnCallfunc(): void {
        // 空实现
    }

    onTurnTableBtnCallfunc(): void {
        const customEvent = new cc.Event.EventCustom(Events.OPEN_TURN_TABLE);
        this._eventTarget.emit(Events.OPEN_TURN_TABLE, customEvent);
        AudioMgr.instance.playEffect("btn.mp3");
    }
}