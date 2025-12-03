const { ccclass, property } = cc._decorator;

@ccclass
export class LayerLoading extends cc.Component {
    @property(cc.ProgressBar)
    progress: cc.ProgressBar | null = null;

    @property(cc.Node)
    bj_guoduye: cc.Node | null = null;

    @property([cc.Node])
    showNodes: cc.Node[] = [];

    private transTime: number = 0;
    private delayTime: number = 0;
    private mainSz: number = 0;
    private per: number = 0;
    private status: string = "normal";
    private _cf: Function | null = null;

    start() {
        this.transTime = 1 / 3;
        this.delayTime = 0.2;
        this.mainSz = 1920;
        this.per = this.mainSz / this.transTime;
        this.status = "normal";
        // Platform.instance.closeBannerAd();
    }

    setCallFunc(t: Function) {
        this._cf = t;
    }

    remove() {
        this.hideProgress();
    }

    showProgress() {
        if (this.progress && this.progress.node) {
            this.progress.node.active = true;
            this.progress.progress = 0;
        }
        if (this.bj_guoduye) {
            this.bj_guoduye.active = true;
        }
    }

    hideProgress() {
        if (this.progress && this.progress.node && this.progress.node.active) {
            this.progress.node.active = false;
        }
        if (this.bj_guoduye) {
            this.bj_guoduye.active = false;
        }
    }

    loading() {
        console.log("loading~~~~~~~~~~~~~~~~~~~~~~~~~~");
        const t = Math.floor(4 * Math.random());
        for (let e = 0; e < this.showNodes.length; e++) {
            this.showNodes[e].active = e === t;
        }
        this.status = "wait";
        this.showProgress();
    }

    setPercent(t: number) {
        if (this.progress) {
            this.progress.progress = t;
        }
        console.log("setPercent    per = ", t);
        if (t >= 1) {
            this.remove();
        }
    }

    update() {
        // Update logic here
    }
}