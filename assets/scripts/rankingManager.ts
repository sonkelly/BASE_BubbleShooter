const { ccclass, property } = cc._decorator;

@ccclass
export class RankingManager {
    private static _instance: RankingManager;
    private _jsonAssets: cc.JsonAsset[] = [];
    private rankMap: Map<number, any> | null = null;
    private rankData: any[] | null = null;
    private _confs: any;

    public static get instance(): RankingManager {
        if (!this._instance) {
            this._instance = new RankingManager();
        }
        return this._instance;
    }

    public init(): void {
        cc.loader.loadResDir("data", cc.JsonAsset, this.onLoaded.bind(this));
    }

    private onLoaded(error: Error | null, assets: cc.JsonAsset[]): void {
        if (error) {
            console.log(error);
        } else {
            this._jsonAssets = assets;
            this.initConfig();
        }
    }

    private getRes(name: string): cc.JsonAsset | null {
        if (this._jsonAssets.length) {
            for (let i = 0; i < this._jsonAssets.length; ++i) {
                if (this._jsonAssets[i].name === name) {
                    return this._jsonAssets[i];
                }
            }
        }
        return null;
    }

    private initConfig(): void {
        const listRes = this.getRes("list");
        if (!listRes) return;

        const jsonData = listRes.json;
        this._confs = jsonData;
        this.rankMap = new Map();

        for (const key in jsonData) {
            const item = jsonData[key];
            item.Ranking = parseInt(key);
            const rankMeta = this.getRankMeta(item.Ranking);
            this.rankMap.set(item.Ranking, rankMeta);
        }

        if (this.signisNewDay("rank")) {
            this.randomRankScore();
            this.OnSignDay("rank");
        }
    }

    private getRankMeta(ranking: number): any {
        const conf = this._confs[ranking];
        return {
            Ranking: conf.Ranking,
            Name: conf.Name,
            Score: conf.Score,
            Photo: conf.Photo,
            onlyID: conf.onlyID
        };
    }

    private createRankMeta(): any[] {
        const result: any[] = [];
        this.rankMap!.forEach((value) => {
            result.push(value);
        });
        return result;
    }

    public randomRankScore(): any[] {
        const rankMeta = this.createRankMeta();
        this.rankData = [];

        for (let i = 0; i < rankMeta.length; i++) {
            const randomScore = this.getRandomNumber(1000, 5000);
            const item: any = {};
            item.onlyID = rankMeta[i].onlyID;
            item.Score = item.onlyID !== 0 ? rankMeta[i].Score + randomScore : 0;
            this.rankData.push(item);
        }

        this.setRankData(this.rankData);
        return this.rankData;
    }

    private getRandomNumber(min: number, max: number): number {
        const range = max - min;
        const random = Math.random();
        return min + Math.round(random * range);
    }

    private setRankData(data: any[]): void {
        cc.sys.localStorage.setItem("rankData", JSON.stringify(data));
    }

    public getRankData(): any[] {
        const data = cc.sys.localStorage.getItem("rankData");
        return data ? JSON.parse(data) : this.randomRankScore();
    }

    public setRandomRankScore(): any[] {
        const rankData = this.getRankData();
        const rankMeta = this.createRankMeta();

        for (let i = 0; i < rankData.length; i++) {
            for (let j = 0; j < rankMeta.length; j++) {
                if (rankData[i].onlyID === rankMeta[j].onlyID) {
                    rankMeta[j].Score = rankData[i].Score;
                }
            }
        }
        return rankMeta;
    }

    private signisNewDay(key: string): boolean {
        const storedDate = cc.sys.localStorage.getItem("present" + key);
        const currentDate = this.signGetTime();
        return storedDate === null || storedDate === "" || currentDate !== storedDate;
    }

    private OnSignDay(key: string): void {
        const currentDate = this.signGetTime();
        cc.sys.localStorage.setItem("present" + key, currentDate);
    }

    private signGetTime(): number {
        const now = new Date();
        return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    }

    public getUserPhoto(callback: (photo: any) => void): void {
        callback(null);
    }

    public getUserName(): string {
        return "me";
    }
}