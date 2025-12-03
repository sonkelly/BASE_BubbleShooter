import { StageConfigManager } from "./StageConfigManager";

const { ccclass, property } = cc._decorator;

@ccclass
export class BulletRabbit extends cc.Component {
    
    private _aniTimer: number | null = null;

    start() {
        this.createTimer();
        this.addListener();
    }

    onDestroy() {}

    private createTimer(): void {
        this.scheduleOnce(() => {
            const anim = this.node.getComponent(cc.Animation);
            if (anim) {
                anim.play('rabbitCry');
            }
        }, StageConfigManager.instance.random(5, 10));
    }

    private addListener(): void {
        const anim = this.node.getComponent(cc.Animation);
        if (anim) {
            anim.on(cc.Animation.EventType.FINISHED, () => {
                if (anim.defaultClip && anim.defaultClip.name === 'rabbitCry') {
                    anim.play();
                    this.createTimer();
                }
            }, this);
        }
    }
}