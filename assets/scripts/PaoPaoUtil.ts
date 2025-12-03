import { GameCfg } from './GameCfg';
import { SDK } from './sdk';

const { ccclass, property } = cc._decorator;

@ccclass
export class PaoPaoUtil extends cc.Component {
    
    private static _instance: PaoPaoUtil;
    
    public static get instance(): PaoPaoUtil {
        if (!this._instance) {
            this._instance = new PaoPaoUtil();
        }
        return this._instance;
    }

    paoPao_changePic(sprite: any, path: string, callback?: (success: boolean) => void): void {
        cc.loader.loadRes(path, cc.SpriteFrame, (err: any, spriteFrame: cc.SpriteFrame) => {
            if (!err) {
                sprite.spriteFrame = spriteFrame;
                if (callback && sprite.node) {
                    sprite.node.active = true;
                }
            } else {
                console.log("changePic err = ", err);
            }
        });
    }

    getLocalDataInt(key: string, defaultValue: number): number {
        const value = cc.sys.localStorage.getItem(key);
        if (typeof value === 'number' && isNaN(value) || 
            value === null || 
            value === undefined || 
            value === "" || 
            value === "NaN" || 
            value === "undefined") {
            return defaultValue;
        }
        return parseInt(value as string);
    }

    getLocalDataString(key: string, defaultValue: string): string {
        const value = cc.sys.localStorage.getItem(key);
        if (typeof value === 'number' && isNaN(value) || 
            value === null || 
            value === undefined || 
            value === "undefined" || 
            value === "" || 
            value === "NaN") {
            return defaultValue;
        }
        return value!.toString();
    }

    setLocalData(key: string, value: any): void {
        cc.sys.localStorage.setItem(key, value);
    }

    gotoMiniGame(): void {
        // Implementation depends on specific mini-game platform
    }

    showModal(): void {
        // Implementation depends on specific platform
    }

    getLocalTime(): number {
        const date = new Date();
        return Math.floor(date.getTime() / 1000);
    }

    changeBannerId(): void {
        // Implementation depends on ad platform
    }

    showBannerAdd(): void {
        // Implementation depends on ad platform
    }

    hideBannerAdd(): void {
        SDK.hideBanner();
    }

    bannerIsShow(): boolean {
        return false;
    }

    createVedio(callback: Function): void {
        SDK.createVideo(callback);
    }

    showVideo(callback: (success: boolean) => void): void {
        callback(true);
    }

    showTips(text: string, duration?: number): void {
        duration = duration || 3000;
        SDK.showToast(text, duration);
    }

    refreshPlate(): void {
        if (this.jundgeNewDay()) {
            GameCfg.plateNum = 0;
            GameCfg.plateDoubleNum = 0;
            GameCfg.isFirstInStar = true;
            GameCfg.isFirstSignOpen = true;
            this.setLocalData(GameCfg.plateNumRecord, GameCfg.plateNum);
            this.setLocalData(GameCfg.plateDoubleNumRecord, GameCfg.plateDoubleNum);
            GameCfg.YCXPropFreeNum = 1;
            this.setLocalData(GameCfg.YCXPropRecord, GameCfg.YCXPropFreeNum);
        } else {
            GameCfg.plateNum = this.getLocalDataInt(GameCfg.plateNumRecord, 0);
            GameCfg.plateDoubleNum = this.getLocalDataInt(GameCfg.plateDoubleNumRecord, 0);
            GameCfg.isFirstInStar = false;
            GameCfg.isFirstSignOpen = false;
            GameCfg.YCXPropFreeNum = this.getLocalDataInt(GameCfg.YCXPropRecord, 0);
        }
        GameCfg.totalPlateNum = this.getLocalDataInt(GameCfg.totalPlateNumRecord, 0);
    }

    jundgeNewDay(): boolean {
        const date = new Date();
        let month: string | number = date.getMonth() + 1;
        let day: string | number = date.getDate();

        if (month >= 1 && month <= 9) {
            month = "0" + month;
        }
        if (day >= 0 && day <= 9) {
            day = "0" + day;
        }

        GameCfg.currentdate = date.getFullYear() + "-" + month + "-" + day;
        console.log("jundgeNewDay = ", GameCfg.currentdate);

        const savedDay = this.getLocalDataString("day", "");
        if (GameCfg.currentdate !== savedDay) {
            this.setLocalData("day", GameCfg.currentdate);
            return true;
        }
        return false;
    }

    judgeSignDay(): void {
        const currentDay = this.getLocalDataString("day", "");
        const signDayRecord = this.getLocalDataString(GameCfg.signDayRecord, "");
        const signRecord = this.getLocalDataString(GameCfg.singRecord, "").split(",");
        
        console.log("judgeSignDay dayStr = ", signRecord);

        for (let i = 0; i < signRecord.length; i++) {
            GameCfg.signDay[i] = parseInt(signRecord[i]);
        }

        console.log("judgeSignDay = gameConfig.signDay", GameCfg.signDay);
        console.log("recordDay = ,firstSignDay = ", currentDay, signDayRecord);
        console.log("gameConfig.currentdate = ", GameCfg.currentdate);

        if (currentDay === "" || signDayRecord === "") {
            GameCfg.signDay = [1, 0, 0, 0, 0, 0, 0];
            this.setLocalData(GameCfg.signDayRecord, GameCfg.currentdate);
            this.setLocalData(GameCfg.singRecord, this.numToString(GameCfg.signDay));
            this.setLocalData("day", GameCfg.currentdate);
            console.log("recordDay = null ", this.getLocalDataString(GameCfg.singRecord, "").split(","));
        } else if (GameCfg.currentdate !== signDayRecord) {
            const dayDifference = this.datedifference(GameCfg.currentdate, signDayRecord);
            console.log("tempDay = ", dayDifference);

            if (dayDifference < 7) {
                if (GameCfg.signDay[dayDifference] === 0) {
                    GameCfg.signDay[dayDifference] = 1;
                    for (let i = 0; i < dayDifference; i++) {
                        if (GameCfg.signDay[i] === 1) {
                            GameCfg.signDay[i] = 0;
                        }
                    }
                }
            } else {
                GameCfg.signDay = [1, 0, 0, 0, 0, 0, 0];
                this.setLocalData(GameCfg.signDayRecord, GameCfg.currentdate);
            }
            this.setLocalData(GameCfg.singRecord, this.numToString(GameCfg.signDay));
            console.log("judgeSignDay last gameConfig.signDay= ", GameCfg.signDay);
        }
    }

    datedifference(date1: string, date2: string): number {
        const time1 = Date.parse(date1);
        const time2 = Date.parse(date2);
        const diff = Math.abs(time2 - time1);
        return Math.floor(diff / 86400000);
    }

    changeSignDayState(index: number): void {
        GameCfg.signDay[index] = 2;
        console.log("changeSignDayState gameConfig.signDay = gameConfig.singRecord = ", GameCfg.signDay, GameCfg.singRecord);
        this.setLocalData(GameCfg.singRecord, this.numToString(GameCfg.signDay));
        console.log("changeSignDayState gameConfig.signDay = ", this.getLocalDataString(GameCfg.singRecord, ""));
    }

    numToString(arr: number[]): string {
        return arr.join(",");
    }

    requestMidasPayment(productId: string, callback?: (success: boolean) => void): void {
        callback && callback(true);
    }

    getMenuButtonInfo(): any {
        return sdk.getMenuButtonBoundingClientRect();
    }

    getSystemInfo(): any {
        return sdk.cc.sys;
    }

    getTaskInfo(): void {
        // Implementation depends on task system
    }

    isIphoneX(): boolean {
        return sdk.isIphoneX();
    }
}