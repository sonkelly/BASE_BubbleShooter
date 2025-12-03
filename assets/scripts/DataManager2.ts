import { TaskManager2 } from "./TaskManager2";
import { StageConfigManager } from "./StageConfigManager";
import { GmBinder } from "./GmBinder"; 

export class DataManager2 {
    private static _instance: DataManager2;
    public static get instance(): DataManager2 {
        if (!this._instance) {
            this._instance = new DataManager2();
        }
        return this._instance;
    }

    public dateStr: any = null;
    public turntableTimes: any = null;
    public turntableGapTime: any = null;
    private dataVersion: number = 1;
    public propGetList: any = {};
    public turntableCoinNum: number = 10;

    public init(): void {
        this.dateStr = GmBinder.createBinder("dateStr", this.getItem("dateStr", "", "String"), (value: any) => {
            this.setItem("dateStr", value, "String");
        });

        this.turntableTimes = GmBinder.createBinder("turntableTimes", this.getItem("turntableTimes", 5, "Number"), (value: any) => {
            this.setItem("turntableTimes", value, "Number");
        });

        this.turntableGapTime = GmBinder.createBinder("turntableGapTime", this.getItem("turntableGapTime", -1, "Number"), (value: any) => {
            this.setItem("turntableGapTime", value, "Number");
        });

        this.isNewDay();
    }

    public isTurntableRedDotShow(): boolean {
        return StageConfigManager.instance.getDiamondCount() >= this.turntableCoinNum || 
               (this.turntableTimes.val > 0 && this.turntableGapTime.val <= 0);
    }

    public isTaskRedDotShow(): boolean {
        return TaskManager2.instance.isTaskRedDotShow();
    }

    public isNewDay(): void {
        let isNew = false;
        const currentDate = this.formatDate(new Date(), "yyyy-M-d");
        
        if (this.dateStr.val.length <= 0) {
            isNew = true;
        } else {
            console.log(currentDate);
            if (this.dateStr.val !== currentDate) {
                isNew = true;
            }
        }

        if (isNew) {
            this.dateStr.val = currentDate;
            this.turntableTimes.val = 5;
            TaskManager2.instance.reSet();
        }
    }

    public setItem(key: string, value: any, type: string): void {
        const strValue = this.valueToStr(value, type);
        cc.sys.localStorage.setItem(key + this.dataVersion, strValue);
    }

    public getItem(key: string, defaultValue: any, type: string): any {
        const stored = cc.sys.localStorage.getItem(key + this.dataVersion);
        if (stored === "" || stored === null || stored === "NaN") {
            return defaultValue;
        }
        return this.strToValue(stored, type);
    }

    private valueToStr(value: any, type: string): string {
        switch (type) {
            case "Boolean":
                return value ? "true" : "false";
            case "Number":
                return value.toString();
            case "String":
                return value;
            case "Json":
                return JSON.stringify(value);
            default:
                return "";
        }
    }

    private strToValue(str: string, type: string): any {
        switch (type) {
            case "Boolean":
                return str === "true";
            case "Number":
                return Number(str);
            case "String":
                return str;
            case "Json":
                return JSON.parse(str);
            default:
                return null;
        }
    }

    private createBinder(name: string, initialValue: any, setter: (value: any) => void): any {
        let value = initialValue;
        return {
            get val(): any {
                return value;
            },
            set val(newValue: any) {
                if (value !== newValue) {
                    value = newValue;
                    setter(newValue);
                }
            }
        };
    }

    private formatDate(date: Date, format: string): string {
        const patterns: { [key: string]: string } = {
            "Y+": date.getFullYear().toString(),
            "M+": (date.getMonth() + 1).toString(),
            "d+": date.getDate().toString(),
            "h+": date.getHours().toString(),
            "m+": date.getMinutes().toString(),
            "s+": date.getSeconds().toString()
        };

        let result = format;
        for (const pattern in patterns) {
            const regex = new RegExp("(" + pattern + ")");
            const match = regex.exec(result);
            if (match) {
                const value = patterns[pattern];
                result = result.replace(match[1], match[1].length === 1 ? value : value.padStart(match[1].length, "0"));
            }
        }
        return result;
    }
}

// Extend Date prototype (optional, not recommended in cc.TypeScript)
declare global {
    interface Date {
        format(format?: string): string;
    }
}

Date.prototype.format = function(format?: string): string {
    return DataManager2.instance.formatDate(this, format || "YY-MM-dd hh:mm:ss");
};

// Global access
(window as any).DataManager2 = DataManager2.instance.instance;