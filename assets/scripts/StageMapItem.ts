import { StageMapGift } from './StageMapGift';
const { ccclass, property } = cc._decorator;

@ccclass
export class StageMapItem extends cc.Component {
    @property(StageMapGift)
    mapGift: StageMapGift | null = null;

    start(): void {
    }

    flushGift(t: any, e: any): void {
        if (this.mapGift) {
            this.mapGift.flush(t, e);
        }
    }
}