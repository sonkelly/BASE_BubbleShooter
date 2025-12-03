import { GameCfg } from './GameCfg';

export class StoreMgr {
    private static _instance: StoreMgr;
    
    public static getInstance(): StoreMgr {
        if (!this._instance) {
            this._instance = new StoreMgr();
        }
        return this._instance;
    }

    private isWxEnv(): boolean {
        return cc.sys.platform === cc.sys.WECHAT_GAME;
    }

    public saveEnterNum(): void {
        const num = this.getEnterNum() + 1;
        this.save({
            key: "enterNum",
            data: num.toString()
        });
    }

    public getEnterNum(): number {
        return parseInt(this.get("enterNum", "0"));
    }

    public saveGiftGet(id: number): void {
        this.save({
            key: "giftGet" + id,
            data: "true"
        });
    }

    public getGiftGet(id: number): string {
        const key = "giftGet" + id;
        return this.get(key, "");
    }

    public saveCurrScore(score: number): void {
        this.save({
            key: "currScore" + GameCfg.debug,
            data: score.toString()
        });
    }

    public getCurrScore(): string {
        const key = "currScore" + GameCfg.debug;
        return this.get(key, "");
    }

    public saveCurrMap(map: number): void {
        this.save({
            key: "currMap" + GameCfg.debug,
            data: map.toString()
        });
    }

    public getCurrMap(): string {
        const key = "currMap" + GameCfg.debug;
        return this.get(key, "");
    }

    public saveHighestScore(score: number): void {
        this.save({
            key: "highestScore" + GameCfg.debug,
            data: score.toString()
        });
    }

    public getHighestScore(): string {
        const key = "highestScore" + GameCfg.debug;
        return this.get(key, "0");
    }

    public saveCurrStep(step: number): void {
        this.save({
            key: "curStep" + GameCfg.debug,
            data: step.toString()
        });
    }

    public getCurrStep(): string {
        const key = "curStep" + GameCfg.debug;
        return this.get(key, "0");
    }

    public savePaoTaPaoPao(value: number): void {
        this.save({
            key: "paoTaPaoPao" + GameCfg.debug,
            data: value.toString()
        });
    }

    public getPaoTaPaoPao(): string {
        const key = "paoTaPaoPao" + GameCfg.debug;
        return this.get(key, "1");
    }

    public saveHeZiPaoPao(value: number): void {
        this.save({
            key: "heZiPaoPao" + GameCfg.debug,
            data: value.toString()
        });
    }

    public getHeZiPaoPao(): string {
        const key = "heZiPaoPao" + GameCfg.debug;
        return this.get(key, "1");
    }

    public saveDiamondNum(num: number): void {
        this.save({
            key: "diamondNum",
            data: num.toString()
        });
    }

    public getDiamondNum(): string {
        return this.get("diamondNum", "0");
    }

    public saveFuCardNum(num: number): void {
        this.save({
            key: "fuCardNum" + GameCfg.debug,
            data: num.toString()
        });
    }

    public getFuCardNum(): string {
        const key = "fuCardNum" + GameCfg.debug;
        return this.get(key, "0");
    }

    public savePropNum(type: number, num: number): void {
        this.save({
            key: "propNum1" + type,
            data: num.toString()
        });
    }

    public getPropNum(type: number): string {
        const key = "propNum1" + type;
        return this.get(key, "1");
    }

    public saveCurrTotalRow(row: number): void {
        this.save({
            key: "currTotalRow" + GameCfg.debug,
            data: row.toString()
        });
    }

    public getCurrTotalRow(): string {
        const key = "currTotalRow" + GameCfg.debug;
        return this.get(key, "0");
    }

    public saveCurrRelifeNum(num: number): void {
        this.save({
            key: "currRelifeNum" + GameCfg.debug,
            data: num.toString()
        });
    }

    public getCurrRelifeNum(): string {
        const key = "currRelifeNum" + GameCfg.debug;
        return this.get(key, "3");
    }

    public saveDangerousTipScore(score: number): void {
        this.save({
            key: "dangerousTipScore" + GameCfg.debug,
            data: score.toString()
        });
    }

    public getDangerousTipScore(): string {
        const key = "dangerousTipScore" + GameCfg.debug;
        return this.get(key, "0");
    }

    public savePropsRewardNum(type: number, num: number): void {
        this.save({
            key: "propsRewardNum" + type + GameCfg.debug,
            data: num.toString()
        });
    }

    public getPropsRewardNum(type: number): string {
        const key = "propsRewardNum" + type + GameCfg.debug;
        return this.get(key, "2");
    }

    public saveCurrCombCount(count: number): void {
        this.save({
            key: "currCombCount" + GameCfg.debug,
            data: count.toString()
        });
    }

    public getCurrCombCount(): string {
        const key = "currCombCount" + GameCfg.debug;
        return this.get(key, "0");
    }

    public saveLongLineCount(count: number): void {
        this.save({
            key: "longLineCount" + GameCfg.debug,
            data: count.toString()
        });
    }

    public getLongLineCount(): string {
        const key = "longLineCount" + GameCfg.debug;
        return this.get(key, "0");
    }

    public hasSave(): boolean {
        const key = "hasSave" + GameCfg.debug;
        return this.get(key, "false") === "true";
    }

    public setSave(hasSave: boolean): void {
        this.save({
            key: "hasSave" + GameCfg.debug,
            data: hasSave ? "true" : "false"
        });
    }

    public saveAudio(enabled: boolean): void {
        this.save({
            key: "paopaoAudio" + GameCfg.debug,
            data: enabled ? "true" : "false"
        });
    }

    public getAudio(): boolean {
        const key = "paopaoAudio" + GameCfg.debug;
        return this.get(key, "true") === "true";
    }

    public saveLastUpdateTime(type: string, time: string): void {
        this.save({
            key: "lastUpdateTime" + type + GameCfg.debug,
            data: time
        });
    }

    public getLastUpdateTime(type: string): string {
        const key = "lastUpdateTime" + type + GameCfg.debug;
        return this.get(key, "");
    }

    public saveLeftTimes(type: string, times: number): void {
        this.save({
            key: "leftTimes" + type + GameCfg.debug,
            data: times.toString()
        });
    }

    public getFirstSignFlag(): boolean {
        const key = "FirstSign" + GameCfg.debug;
        return this.get(key, "true") === "true";
    }

    public saveFirstSignFlag(isFirst: boolean): void {
        this.save({
            key: "FirstSign" + GameCfg.debug,
            data: isFirst ? "true" : "false"
        });
    }

    public getLeftTimes(type: string): string {
        const key = "leftTimes" + type + GameCfg.debug;
        return this.get(key, "0");
    }

    public saveCanGetFuCardsToday(num: number): void {
        this.save({
            key: "canGetCardToday" + GameCfg.debug,
            data: num.toString()
        });
    }

    public getCanGetFuCardsToday(): string {
        const key = "canGetCardToday" + GameCfg.debug;
        return this.get(key, "0");
    }

    public saveGuideHasFinished(type: string, finished: boolean): void {
        const value = finished ? "true" : "false";
        this.save({
            key: "guideHasFinish" + type + GameCfg.debug,
            data: value
        });
    }

    public getGuideHasFinished(type: string): boolean {
        const key = "guideHasFinish" + type + GameCfg.debug;
        return this.get(key, "false") === "true";
    }

    public saveAddMiniNodeFinished(finished: boolean): void {
        const value = finished ? "true" : "false";
        this.save({
            key: "addMiniFinish" + GameCfg.debug,
            data: value
        });
    }

    public getAddMiniNodeHasFinished(): boolean {
        const key = "addMiniFinish" + GameCfg.debug;
        return this.get(key, "false") === "true";
    }

    public saveAddGameDays(): void {
        let days = parseInt(this.getGameDays()) + 1;
        if (days > 7) {
            days = days % 7 === 0 ? 7 : days % 7;
        }
        this.save({
            key: "GameDays" + GameCfg.debug,
            data: days.toString()
        });
    }

    public getGameDays(): string {
        const key = "GameDays" + GameCfg.debug;
        return this.get(key, "0");
    }

    public saveTaskList(taskList: any[]): void {
        this.save({
            key: "TaskList" + GameCfg.debug,
            data: JSON.stringify(taskList)
        });
    }

    public getTaskList(): any[] {
        const key = "TaskList" + GameCfg.debug;
        return JSON.parse(this.get(key, "[]"));
    }

    public saveStageInfo(stage: string, info: any): void {
        this.save({
            key: "StageInfo" + stage,
            data: JSON.stringify(info)
        });
    }

    public getStageInfo(stage: string): any {
        const key = "StageInfo" + stage;
        const data = this.get(key, "");
        let result = "";
        if (data !== "") {
            result = JSON.parse(data);
        }
        return result;
    }

    public saveMapLastPositionY(y: number): void {
        this.save({
            key: "MapLastPosY",
            data: y.toString()
        });
    }

    public getMapLastPositionY(): number | null {
        const data = this.get("MapLastPosY", "");
        let result: number | null = null;
        if (data !== "") {
            result = parseFloat(data);
        }
        return result;
    }

    public saveShopItemFirstBuy(id: number): void {
        this.save({
            key: "ShopItemFirstBuy" + id,
            data: "true"
        });
    }

    public getShopItemFirstBuy(id: number): boolean {
        const key = "ShopItemFirstBuy" + id;
        return this.get(key, "") === "true";
    }

    public hasUnLockChange(): boolean {
        const key = "hasUnLockChange" + GameCfg.debug;
        return this.get(key, "false") === "true";
    }

    public setUnLockChange(hasChange: boolean): void {
        this.save({
            key: "hasUnLockChange" + GameCfg.debug,
            data: hasChange ? "true" : "false"
        });
    }

    private save(data: { key: string, data: string }): void {
        if (this.isWxEnv()) {
            try {
                (window as any).wx.setStorageSync(data.key, data.data);
            } catch (e) {
                console.warn(`obj: [${JSON.stringify(data)}] save failed!`);
            }
        } else {
            cc.sys.localStorage.setItem(data.key, data.data);
        }
    }

    private get(key: string, defaultValue: string): string {
        if (this.isWxEnv()) {
            try {
                return (window as any).wx.getStorageSync(key) || defaultValue;
            } catch (e) {
                return defaultValue;
            }
        }
        return cc.sys.localStorage.getItem(key) || defaultValue;
    }

    public saveUserId(userId: string): void {
        this.save({
            key: "userId" + GameCfg.debug,
            data: userId
        });
    }

    public getUserId(): string {
        const key = "userId" + GameCfg.debug;
        return this.get(key, "");
    }
}