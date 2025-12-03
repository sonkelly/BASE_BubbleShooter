const { ccclass, property } = cc._decorator;
import { PaoPaoManager } from "./PaoPaoManager";
import { StageConfigManager } from "./StageConfigManager";
import { GameCfg } from "./GameCfg";
import GameLogic from "./GameLogic";
import StageGameLogic from "./StageGameLogic";
import { PrefabMgr } from "./PrefabMgr";
@ccclass
export class PaoPao extends cc.Component {
    @property(cc.MotionStreak)
    motionStreak: cc.MotionStreak = null;

    @property(cc.Sprite)
    sp: cc.Sprite = null;

    @property(cc.Node)
    aniNode: cc.Node = null;

    private _coord: cc.Vec2 = new cc.Vec2();
    private _itemid: number = 0;
    private _tm: number = 0;

    onLoad() {}

    reset() {
        if (this.sp.node.opacity < 255) {
            this.sp.node.opacity = 255;
            this.sp.node.scale = 1;
        }
        this._tm = 0;
    }

    start() {}

    setCoord(x: number, y: number) {
        this._coord = new cc.Vec2(x, y);
    }

    setTex(tex: cc.SpriteFrame) {
        if (!tex) {
            console.error("tex is error ! tex :", tex);
            console.error("id:" + this._itemid);
            return;
        }
        this.sp.spriteFrame = tex;
    }

    hideTex() {
        this.sp.node.opacity = 0;
    }

    getCfg() {
        const debug = GameCfg?.debug === 1;
        const map = debug ? PaoPaoManager.instance.getMap() : StageConfigManager.instance.getMap();
        const col = debug ? PaoPaoManager.instance.getCol() : StageConfigManager.instance.getCol();
        
        let leftTop = null;
        let left = null;
        let leftBottom = null;
        let rightTop = null;
        let right = null;
        let rightBottom = null;

        if (map && map[this._coord.x].length === col) {
            if (this._coord.x - 1 >= 0 && this._coord.y - 1 >= 0) {
                leftTop = { x: this._coord.x - 1, y: this._coord.y - 1 };
            }
            if (this._coord.y - 1 >= 0) {
                left = { x: this._coord.x, y: this._coord.y - 1 };
            }
            if (this._coord.y - 1 >= 0) {
                leftBottom = { x: this._coord.x + 1, y: this._coord.y - 1 };
            }
            if (this._coord.x - 1 >= 0 && this._coord.y < col - 1) {
                rightTop = { x: this._coord.x - 1, y: this._coord.y };
            }
            if (this._coord.y + 1 < col) {
                right = { x: this._coord.x, y: this._coord.y + 1 };
            }
            if (this._coord.y < col - 1) {
                rightBottom = { x: this._coord.x + 1, y: this._coord.y };
            }
        } else {
            if (this._coord.x - 1 >= 0) {
                leftTop = { x: this._coord.x - 1, y: this._coord.y };
            }
            if (this._coord.y - 1 >= 0) {
                left = { x: this._coord.x, y: this._coord.y - 1 };
            }
            leftBottom = { x: this._coord.x + 1, y: this._coord.y };
            if (this._coord.x - 1 >= 0 && this._coord.y + 1 < col) {
                rightTop = { x: this._coord.x - 1, y: this._coord.y + 1 };
            }
            if (this._coord.y + 1 < col - 1) {
                right = { x: this._coord.x, y: this._coord.y + 1 };
            }
            if (this._coord.y + 1 < col) {
                rightBottom = { x: this._coord.x + 1, y: this._coord.y + 1 };
            }
        }

        return {
            coord: this._coord,
            leftTop,
            left,
            leftBottom,
            rightTop,
            right,
            rightBottom
        };
    }

    eliminate(callback?: (itemId: number) => void) {
        cc.tween(this.sp.node)
            .to(0.2, { opacity: 0 })
            .call(() => {
                callback && callback(this._itemid);
            })
            .start();

        this.node.name = "-1";
        this.aniNode.active = true;
        
        const animation = this.aniNode.getComponent(cc.Animation);
        if (animation) {
            animation.play();
            animation.on(cc.Animation.EventType.FINISHED, () => {
                this.aniNode.active = false;
                this.node.stopAllActions();
                animation.off(cc.Animation.EventType.FINISHED);
                this.dty();
            }, this);
        }
    }

    rm(callback?: () => void) {
        this.node.name = "-1";
        this.node.stopAllActions();
        
        cc.tween(this.sp.node)
            .to(0.1, { scale: 0 })
            .call(() => {
                this.sp.node.stopAllActions();
                this.sp.node.opacity = 0;
                this.dty();
                callback && callback();
            })
            .start();
    }

    hide(callback?: () => void) {
        this.node.name = "-1";
        this.node.stopAllActions();
        this.sp.node.stopAllActions();
        this.sp.node.opacity = 0;
        this.dty();
        callback && callback();
    }

    scaleRm(callback?: () => void) {
        this.node.name = "-1";
        this.node.stopAllActions();
        
        cc.tween(this.sp.node)
            .to(0.3, { scale: 1.3 })
            .call(() => {
                this.sp.node.stopAllActions();
                this.sp.node.opacity = 0;
                this.dty();
                callback && callback();
            })
            .start();
    }

    scaleMin() {
        cc.tween(this.sp.node)
            .to(0.5, { scale: 0 })
            .start();
    }

    ef() {
        this.sp.node.scale = 0;
        cc.tween(this.sp.node)
            .to(0.1, { scale: 1 })
            .start();
    }

    dty() {
        this.removeTarget();
        const debug = GameCfg?.debug === 1;
        if (debug) {
            PaoPaoManager.instance.destroyPaoPao(this.node);
        } else {
            StageConfigManager.instance.destroyPaoPao(this.node);
        }
    }

    setMotionStreak(fadeTime: number, minSeg: number, stroke: number, texture: any) {
        this.motionStreak.fadeTime = fadeTime;
        this.motionStreak.minSeg = minSeg;
        this.motionStreak.stroke = stroke;
        this.motionStreak.texture = texture;
    }

    setId(id: number) {
        this._itemid = id;
        const debug = GameCfg?.debug === 1;
        const gameLogic = debug ? GameLogic : StageGameLogic;
        
        if (gameLogic.isTargetBullet(id)) {
            this.addTarget();
        }
        this.showShader();
    }

    showShader() {
        const debug = GameCfg?.debug === 1;
        const gameLogic = debug ? GameLogic : StageGameLogic;
        
        if (gameLogic.isIceBullet(this._itemid)) {
            PrefabMgr.instance.loadPrefab("Effect/bingqiu_ef", () => {});
            const shaderComp = this.sp.node.getComponent("ShaderComponent");
            if (shaderComp) {
                shaderComp.enabled = true;
            }
        } else {
            const shaderComp = this.sp.node.getComponent("ShaderComponent");
            if (shaderComp) {
                shaderComp.enabled = false;
            }
        }
    }

    getId(): number {
        return this._itemid;
    }

    isGift(): boolean {
        const debug = GameCfg?.debug === 1;
        const gameLogic = debug ? GameLogic : StageGameLogic;
        return gameLogic.isGift(this._itemid);
    }

    isIceBullet(): boolean {
        const debug = GameCfg?.debug === 1;
        const gameLogic = debug ? GameLogic : StageGameLogic;
        return !!gameLogic.isIceBullet(this._itemid);
    }

    isTargetBullet(): boolean {
        const debug = GameCfg?.debug === 1;
        const gameLogic = debug ? GameLogic : StageGameLogic;
        return !!gameLogic.isTargetBullet(this._itemid);
    }

    addTarget() {
        const self = this;
        PrefabMgr.instance.loadPrefab("prefab/Stage/bulletRabbit", (prefab: any) => {
            self.removeTarget();
            const targetNode = cc.instantiate(prefab);
            targetNode.name = "tgt";
            targetNode.position = new cc.Vec2(0, 0);
            targetNode.parent = self.node;
            self.sp.node.active = false;
        });
    }

    removeTarget() {
        const targetNode = this.node.getChildByName("tgt");
        if (targetNode) {
            targetNode.destroy();
            this.sp.node.active = true;
        }
    }
}