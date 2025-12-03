export class GameSDK {
    private static _instance: GameSDK;
    public static get instance(): GameSDK {
        if (!this._instance) {
            this._instance = new GameSDK();
        }
        return this._instance;
    }

    private callBacks: { [key: string]: Function } = {};

    public callNative(method: string, data?: any): void {
        // Native call implementation
    }

    public nativeCallback(event: string, data: string): void {
        const callback = this.callBacks[event];
        if (callback) {
            callback(JSON.parse(data));
        }
    }

    public registerCallback(event: string, callback: Function): void {
        this.callBacks[event] = callback;
    }

    public setOnInitCB(callback: Function): void {
        this.registerCallback("onInit", callback);
    }

    public setOnRoomInfoCB(callback: Function): void {
        this.registerCallback("onRoomInfo", callback);
    }

    public setOnReadyCB(callback: Function): void {
        this.registerCallback("onReady", callback);
    }

    public setOnStartCB(callback: Function): void {
        this.registerCallback("onStart", callback);
    }

    public setOnMessageCB(callback: Function): void {
        this.registerCallback("onMessage", callback);
    }

    public setOnFinishCB(callback: Function): void {
        this.registerCallback("onFinish", callback);
    }

    public setOnAudioCB(callback: Function): void {
        this.registerCallback("onAudio", callback);
    }

    public setOnResumeCB(callback: Function): void {
        this.registerCallback("onResume", callback);
    }

    public setOnPauseCB(callback: Function): void {
        this.registerCallback("onPause", callback);
    }

    public setOnPayCB(callback: Function): void {
        this.registerCallback("onPay", callback);
    }

    public init(gameId: string): void {
        const data = { gameId };
        this.callNative("init", data);
    }

    public quit(reason: string): void {
        const data = { reason };
        this.callNative("quit", data);
    }

    public getRoomInfo(): void {
        this.callNative("getRoomInfo");
    }

    public finish(result: any): void {
        const data = { result };
        this.callNative("finish", data);
    }

    public setOrientation(orientation: string): void {
        const data = { orientation };
        this.callNative("setOrientation", data);
    }

    public setAudio(enable: boolean, volume: number): void {
        const data = { enable, volume };
        this.callNative("setAudio", data);
    }

    public setMic(enable: boolean, volume: number): void {
        const data = { enable, volume };
        this.callNative("setMic", data);
    }

    public setLoadProgress(progress: number): void {
        const data = { progress };
        this.callNative("setLoadProgress", data);
    }

    public hideLoadProgress(): void {
        this.callNative("hideLoadProgress", {});
    }

    public ready(userData: any): void {
        const data = { userData };
        this.callNative("ready", data);
    }

    public broadcast(message: string, includeMe: number = 0): void {
        const data = { message, includeMe };
        this.callNative("broadcast", data);
    }

    public gameOver(result: any): void {
        const data = { result };
        this.callNative("gameOver", data);
    }

    public pay(orderId: string, goodsName: string, goodsDesc: string, orderAmount: number, extension: any, notifyURL: string): void {
        const data = {
            orderId,
            goodsName,
            goodsDesc,
            orderAmount,
            extension,
            notifyURL
        };
        this.callNative("pay", data);
    }
}