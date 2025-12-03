const { ccclass, property } = cc._decorator;
import { StageConfigManager } from "./StageConfigManager";
import { Platform } from "./Platform";
import { AudioMgr } from "./AudioMgr";
import { Events } from "./Events";
@ccclass
export class StageBtn extends cc.Component {
    @property(cc.Sprite)
    spriteFrame: cc.Sprite | null = null;

    @property(cc.Sprite)
    spriteRedFrame: cc.Sprite | null = null;

    @property(cc.Node)
    starContainer: cc.Node | null = null;

    @property([cc.Node])
    starNodes: cc.Node[] = [];

    @property(cc.Label)
    stageLabel: cc.Label | null = null;

    @property(cc.SpriteAtlas)
    uiAtlas: cc.SpriteAtlas | null = null;

    @property(cc.Font)
    fontPass: cc.Font | null = null;

    @property(cc.Font)
    fontCur: cc.Font | null = null;

    @property(cc.Font)
    fontUnlock: cc.Font | null = null;

    private _status: string = '';
    private _starNum: number = 0;
    private curLevel: number = 0;

    start() {}

    setStatus(level: number, status: string, starCount: number) {
        if (this.spriteRedFrame && this.spriteRedFrame.node) {
            this.spriteRedFrame.node.active = false;
        }

        this._status = status;
        this._starNum = 0;

        if (status === 'unLock') {
            if (this.starContainer) this.starContainer.active = false;
            if (this.stageLabel && this.fontUnlock) this.stageLabel.font = this.fontUnlock;
            if (this.spriteFrame && this.uiAtlas) {
                this.spriteFrame.spriteFrame = this.uiAtlas.getSpriteFrame('ui_guanqia_guanqiadian01');
            }
        } else if (status === 'newLock') {
            if (this.starContainer) this.starContainer.active = false;
            if (this.stageLabel && this.fontCur) this.stageLabel.font = this.fontCur;
            if (this.spriteFrame && this.uiAtlas) {
                this.spriteFrame.spriteFrame = this.uiAtlas.getSpriteFrame('ui_guanqia_guanqiadian03');
            }
        } else {
            for (let i = 1; i <= this.starNodes.length; i++) {
                const starNode = this.starNodes[i - 1];
                if (starNode) {
                    starNode.active = true;
                    if (i > starCount) {
                        const icon = starNode.getChildByName('icon');
                        if (icon) icon.active = false;
                    }
                }
            }

            if (this.starContainer) this.starContainer.active = true;
            if (this.stageLabel && this.fontPass) this.stageLabel.font = this.fontPass;
            if (this.spriteFrame && this.uiAtlas) {
                this.spriteFrame.spriteFrame = this.uiAtlas.getSpriteFrame('ui_guanqia_guanqiadian02');
            }
            this._starNum = starCount;
            if (this.spriteRedFrame && this.spriteRedFrame.node) {
                this.spriteRedFrame.node.active = starCount < 3;
            }
        }

        if (this.stageLabel) {
            this.stageLabel.string = level.toString();
        }
        this.curLevel = level;
    }

    onStageBtnCallfunc() {
        // Note: StageConfigManager and platform references need to be properly imported/defined
        if (StageConfigManager.instance.isManager() || (console.log('it is not manager'), this._status !== 'unLock')) {
            const level = parseInt(this.stageLabel?.string || '0');
            
            if (StageConfigManager.instance.isUnLockStage(level) || StageConfigManager.instance.isManager()) {
                if (StageConfigManager.instance.getStagesCount() < level && !StageConfigManager.instance.isManager()) {
                    Platform.instance.showToast('Coming soon！');
                } else {
                    StageConfigManager.instance.setLevel(level);
                    StageConfigManager.instance.reset();
                    const event = new cc.Event.EventCustom(Events.OPEN_STAGE_GAME_BEGIN);
                    cc.director.dispatchEvent(event);
                    
                    // Note: AudioMgr reference needs to be properly imported/defined
                    AudioMgr.instance.playEffect('btn.mp3');
                }
            }
        }
    }
}