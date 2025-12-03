const { ccclass, property } = cc._decorator;

class GmBindFunc {
    public func: Function | null = null;
    public target: any = null;

    public callFunc(param: any): void {
        if (this.target != null) {
            this.func!.call(this.target, param);
        } else {
            this.func!.call(this, param);
        }
    }
}

export class GmBindData {
    private _observeFuncs: GmBindFunc[] = [];
    private _key: string;
    private _val: any;

    public static notifyEnable: boolean = true;

    constructor(key: string, val: any) {
        this._key = key;
        this._val = val;
    }

    public get val(): any {
        return this._val;
    }

    public set val(value: any) {
        this._val = value;
        this.notifyObserveFunc(value);
    }

    public get key(): string {
        return this._key;
    }

    public bindObserveFunc(func: Function, target: any): void {
        if (func != null) {
            const bindFunc = new GmBindFunc();
            bindFunc.func = func;
            bindFunc.target = target;
            this._observeFuncs.push(bindFunc);
        }
    }

    public unBindObserveFunc(func: Function): boolean {
        if (func == null) {
            return false;
        }

        let result = false;
        for (let i = this._observeFuncs.length - 1; i >= 0; i--) {
            if (this._observeFuncs[i].func === func) {
                this._observeFuncs.splice(i, 1);
                result = true;
            }
        }
        return result;
    }

    public unBindAllObserveFunc(): void {
        this._observeFuncs = [];
    }

    private notifyObserveFunc(value: any): void {
        if (GmBindData.notifyEnable) {
            for (const func of this._observeFuncs) {
                if (func) {
                    func.callFunc(value);
                }
            }
        }
    }
}