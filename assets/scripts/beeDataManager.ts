import { Bee } from './bee';

const { ccclass, property } = cc._decorator;

export enum BeeType {
    none = -1,
    bee_1 = 0,
    bee_2 = 1
}

@ccclass
export class BeeDataManager extends cc.Component {
    
    private static _instance: BeeDataManager;
    public static get instance(): BeeDataManager {
        return BeeDataManager._instance;
    }

    @property(cc.Prefab)
    bee_1: cc.Prefab | null = null;

    @property(cc.Prefab)
    bee_2: cc.Prefab | null = null;

    @property(cc.Node)
    laya: cc.Node | null = null;

    private curHaveBees: any[] = [];

    onLoad(): void {
        BeeDataManager._instance = this;
        this.init();
    }

    start(): void {}

    onDisable(): void {
        BeeDataManager._instance = null as any;
    }

    private init(): void {
        this.getBeesData();
        this.getBeeId();
        this.createBeeByData();
    }

    private createBeeByData(): void {
        const beesData = this.getBeesData();
        
        switch (beesData.length) {
            case 0:
                this.createBee().then(() => {
                    this.createBee();
                });
                break;
            case 1:
                this.getBeePropertyByData(beesData).then(() => {
                    this.createBee();
                });
                break;
            case 2:
                this.getBeePropertyByData(beesData);
                break;
        }
    }

    private async getBeePropertyByData(data: any[]): Promise<void> {
        for (let i = 0; i < data.length; i++) {
            const beeData: any = {};
            beeData.id = data[i].id;
            beeData.score = data[i].score;
            beeData.time = data[i].time;
            beeData.type = data[i].type;
            
            this.setBeeId(beeData.id);
            this.createBeeByType(beeData);
        }
    }

    private async createBee(): Promise<void> {
        if (this.curHaveBees.length >= 2) return;

        const delayTime = this.getRandomNumber(10, 40);
        this.scheduleOnce(() => {
            this.getBeeDataByRandom();
        }, delayTime);
    }

    private Event(): void {
        cc.director.on("createNewBee", () => {
            this.getBeeDataByRandom();
        }, this);
    }

    private getBeeDataByRandom(): void {
        const time = this.getRandomNumber(120, 180);
        const typeIndex = this.getRandomNumber(0, 1);
        const score = typeIndex === BeeType.bee_1 ? 3000 : 5000;
        
        const beeData: any = {};
        const beeId = this.getBeeId() + 1;
        
        beeData.id = beeId;
        beeData.time = time;
        beeData.score = score;
        beeData.type = typeIndex;
        
        this.curHaveBees.push(beeData);
        this.setBeeId(beeId);
        this.setBeesData(this.curHaveBees);
        this.createBeeByType(beeData);
    }

    private createBeeByType(beeData: any): void {
        if (!this.laya) return;

        switch (beeData.type) {
            case BeeType.bee_1:
                if (this.bee_1) {
                    const bee = cc.instantiate(this.bee_1);
                    const beeComponent = bee.getComponent(Bee);
                    if (beeComponent) {
                        beeComponent.initProperty(beeData);
                    }
                    bee.parent = this.laya;
                    this.setPosAndDir(BeeType.bee_1, bee);
                }
                break;
            case BeeType.bee_2:
                if (this.bee_2) {
                    const bee = cc.instantiate(this.bee_2);
                    const beeComponent = bee.getComponent(Bee);
                    if (beeComponent) {
                        beeComponent.initProperty(beeData);
                    }
                    bee.parent = this.laya;
                    this.setPosAndDir(BeeType.bee_2, bee);
                }
                break;
        }
    }

    private setPosAndDir(type: BeeType, bee: cc.Node): void {
        switch (type) {
            case BeeType.bee_1:
                bee.scaleX = .5;
                break;
            case BeeType.bee_2:
                bee.scaleX = -.5
                break;
        }
    }

    private getBeeId(): number {
        const beeId = cc.sys.localStorage.getItem("beeId");
        if (beeId) {
            return JSON.parse(beeId);
        }
        cc.sys.localStorage.setItem("beeId", JSON.stringify(0));
        return 0;
    }

    private setBeeId(id: number): void {
        cc.sys.localStorage.setItem("beeId", JSON.stringify(id));
    }

    private getBeesData(): any[] {
        const beesData = cc.sys.localStorage.getItem("curHaveBees");
        if (beesData) {
            return JSON.parse(beesData);
        }
        cc.sys.localStorage.setItem("curHaveBees", JSON.stringify(this.curHaveBees));
        return this.curHaveBees;
    }

    private setBeesData(data: any[]): void {
        cc.sys.localStorage.setItem("curHaveBees", JSON.stringify(data));
    }

    public getRandomNumber(min: number, max: number): number {
        const range = max - min;
        const random = Math.random();
        return min + Math.round(random * range);
    }
}