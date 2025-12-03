import { GmBindData } from './GmBindData';

export class GmBinder {
    private static gmBindDataMap: Map<string, GmBindData> = new Map();

    public static createBinder(key: string, value: any, observeFunc?: Function | null, target?: any | null, type?: string | null): GmBindData {
        if (type === undefined) type = null;
        if (observeFunc === undefined) observeFunc = null;
        if (target === undefined) target = null;
        
        if (type && value !== undefined) {
            value = this.convertToByType(type, value);
        }

        let bindData: GmBindData | null = null;
        if (this.isInGmBindDataMap(key)) {
            bindData = this.getBindDataByKey(key);
        } else {
            bindData = new GmBindData(key, value);
            this.gmBindDataMap.set(key, bindData);
        }

        if (bindData) {
            bindData.bindObserveFunc(observeFunc, target);
            bindData.val = value;
        }

        return bindData!;
    }

    public static getBindDataMap(): Map<string, GmBindData> {
        return this.gmBindDataMap;
    }

    public static convertToByType(type: string, value: any): any {
        switch (type) {
            case "string":
                return value.toString();
            case "int":
                return parseInt(value);
            case "float":
                return parseFloat(value);
            case "bool":
                return value === "true";
        }
        return value;
    }

    public static isInGmBindDataMap(key: string): boolean {
        return this.gmBindDataMap.has(key);
    }

    public static getBindDataByKey(key: string): GmBindData | null {
        return this.isInGmBindDataMap(key) ? this.gmBindDataMap.get(key)! : null;
    }

    public static bindObserveFuncByKey(key: string, observeFunc: Function, target?: any | null): boolean {
        if (target === undefined) target = null;
        
        if (this.isInGmBindDataMap(key)) {
            this.gmBindDataMap.get(key)!.bindObserveFunc(observeFunc, target);
            return true;
        }
        return false;
    }

    public static removeBindDataBykey(key: string): boolean {
        return this.isInGmBindDataMap(key) && this.gmBindDataMap.delete(key);
    }

    public static getBindDataValBykey(key: string): any {
        if (this.isInGmBindDataMap(key)) {
            return this.getBindDataByKey(key)!.val;
        }
        return undefined;
    }

    public static unBindObserveFuncByKey(key: string, observeFunc: Function): boolean {
        if (this.isInGmBindDataMap(key)) {
            return this.getBindDataByKey(key)!.unBindObserveFunc(observeFunc);
        }
        return false;
    }

    public static unBindAllObserveFuncByKey(key: string): void {
        if (this.isInGmBindDataMap(key)) {
            this.getBindDataByKey(key)!.unBindAllObserveFunc();
        }
    }
}

// Global registration
if (typeof window !== 'undefined') {
    (window as any).gmbinder = {
        GmBinder: GmBinder
    };
}