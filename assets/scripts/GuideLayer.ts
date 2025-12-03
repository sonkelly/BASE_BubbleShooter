const { ccclass, property } = cc._decorator;

@ccclass
export class GuideLayer extends cc.Component {
    @property({ type: cc.Sprite })
    guide_bg_1: cc.Sprite | null = null;

    @property({ type: cc.Node })
    guide_prop: cc.Node | null = null;

    @property({ type: cc.Node })
    guide_prop_1001: cc.Node | null = null;

    @property({ type: cc.Node })
    guide_prop_1002: cc.Node | null = null;

    @property({ type: cc.Node })
    guide_prop_1003: cc.Node | null = null;

    @property({ type: cc.Node })
    guide_prop_1004: cc.Node | null = null;

    @property({ type: cc.Node })
    mask: cc.Node | null = null;

    private _guideId: number = 0;

    start() {}

    onDestroy() {
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }

    showGuideFist() {
        if (this.mask) {
            const blockInput = this.mask.getComponent(cc.BlockInputEvents);
            if (blockInput) {
                blockInput.enabled = false;
            }
        }
        
        if (this.guide_prop) {
            this.guide_prop.active = false;
        }
        
        if (this.guide_bg_1 && this.guide_bg_1.node) {
            this.guide_bg_1.node.active = true;
        }
        
        this._guideId = 1;
    }

    getGuideID(): number {
        return this._guideId;
    }

    showPropGuide(guideId: number) {
        if (this.guide_prop) {
            this.guide_prop.active = true;
        }
        
        if (this.guide_bg_1 && this.guide_bg_1.node) {
            this.guide_bg_1.node.active = false;
        }
        
        const propNode = this[`guide_prop_${guideId}` as keyof this] as cc.Node | null;
        if (propNode) {
            propNode.active = true;
        }
        
        this._guideId = guideId;
    }

    onCloseBtnCallFunc() {
        PaoPaoManager.instance.finishGuide(this._guideId);
        this.node.destroy();
        AudioMgr.instance.playEffect("btn.mp3");
    }
}