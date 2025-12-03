export class PrefabMgr {
    
    private static _instance: PrefabMgr = new PrefabMgr();

    public static get instance(): PrefabMgr {
        return PrefabMgr._instance;
    }

    private _prefab: { [key: string]: cc.Prefab } = {};
    private _times: number = 1;
    private _data: { [key: string]: cc.JsonAsset } = {};
    private _paths: { [key: string]: string } = {};
    private loadingPre: cc.Prefab | null = null;

    private readonly o: string[] = [
        "prefab/startLayer", "prefab/task/taskLayer", "prefab/task/taskItem", 
        "prefab/signNode", "prefab/circleNode", "prefab/doubleToolNode"
    ];

    private readonly n: string[] = [
        "prefab/point", "prefab/pauseLayer", "prefab/paopao", "prefab/paopaoRing", 
        "prefab/bombScore", "Effect/bingqiu_ef", "Effect/choose_ef", "Effect/jiguangpao_ef", 
        "Effect/moliqiu_ef", "Effect/xiaochu_ef", "Effect/xiaoyihang_ef", 
        "Effect/zhandan_ball_ef", "Effect/zhandan_ef", "prefab/goldShop/goldShop", 
        "prefab/goldShop/goldShopItem"
    ];

    private readonly a: string[] = [
        "prefab/comboRewardLayer", "prefab/dangerousLayer", "prefab/gameLayer", 
        "prefab/giftLayer", "prefab/guideLayer", "prefab/popLayer", "prefab/prop", 
        "prefab/recoverLifeLayer", "prefab/resultLayer", "prefab/prop"
    ];

    private readonly r: string[] = [
        "prefab/Stage/stageMapItem1", "prefab/Stage/stageMapItem2", 
        "prefab/Stage/stageMapLayer", "prefab/Stage/stageReward", "prefab/guideLayer"
    ];

    private readonly s: string[] = [
        "prefab/Stage/stageGameBegin", "prefab/Stage/stageGameFailResult", 
        "prefab/Stage/stageGameLayer", "prefab/Stage/stageGameWinResult", 
        "prefab/Stage/target", "prefab/Stage/bulletRabbit", 
        "prefab/Stage/stageAddFiveStepBtnLayer", "Effect/guanka_WIN_ef", 
        "Effect/guanka_kaishi_ef", "Effect/xingxing_chuxian_ef", 
        "Effect/xingxing_ef", "Effect/gqms_xingxing"
    ];

    public setLoadingPre(prefab: cc.Prefab): void {
        this.loadingPre = prefab;
    }

    public loadStartPres(callback?: () => void): void {
        this.addLoading(this.o, callback);
    }

    public unLoadStartPres(): void {
        this.o.forEach(path => {
            this.unloadPrefab(path);
        });
    }

    public loadWuJingPres(callback?: () => void): void {
        const paths: string[] = [...this.n, ...this.a];
        this.addLoading(paths, callback);
    }

    public unloadWuJingPres(): void {
        this.a.forEach(path => {
            this.unloadPrefab(path);
        });
    }

    public loadStage(callback?: () => void): void {
        const paths: string[] = [...this.r, ...this.s];
        console.log("loadStage xxxxxxxxxxxxxxxxxxxxxxxxxxx");
        this.addLoading(paths, callback);
    }

    public unloadMap(): void {
        this.r.forEach(path => {
            this.unloadPrefab(path);
        });
    }

    public unloadStage(): void {
        const paths: string[] = [...this.r, ...this.s];
        paths.forEach(path => {
            this.unloadPrefab(path);
        });
    }

    private addLoading(paths: string[], callback?: () => void): void {
        console.log("addLoading xxxxxxxxxxxxxxxxxxxxxxxxxxx");
        const scene = cc.director.getScene();
        if (!scene) return;

        const canvas = scene.getChildByName("Canvas");
        if (!canvas) return;

        let loadingNode = canvas.getChildByName("LayerLoading");
        
        if (!loadingNode && this.loadingPre) {
            loadingNode = cc.instantiate(this.loadingPre);
            loadingNode.name = "LayerLoading";
            loadingNode.parent = canvas;
            loadingNode.zIndex = 10001;
        }

        if (loadingNode) {
            const layerLoading = loadingNode.getComponent("LayerLoading");
            if (layerLoading && layerLoading.loading) {
                layerLoading.loading();
            }
        }

        let loadedCount = 0;
        const totalCount = paths.length;
        const pathList = [...paths];

        this.loadPrefabs(pathList, () => {
            loadedCount++;
            if (loadingNode) {
                const layerLoading = loadingNode.getComponent("LayerLoading");
                if (layerLoading && layerLoading.setPercent) {
                    layerLoading.setPercent(loadedCount / totalCount);
                }
            }
            if (loadedCount === totalCount && callback) {
                callback();
            }
        });
    }

    private loadPrefabs(paths: string[], callback?: () => void): void {
        if (paths.length === 0) {
            callback && callback();
            return;
        }

        const currentPath = paths.shift();
        if (!currentPath) {
            this.loadPrefabs(paths, callback);
            return;
        }

        this.loadPrefab(currentPath, () => {
            callback && callback();
            this.loadPrefabs(paths, callback);
        });
    }

    public loadPrefab(path: string, callback?: (prefab: cc.Prefab | null) => void): void {
        const name = this.getName(path);
        
        if (this._prefab[name]) {
            callback && callback(this._prefab[name]);
            return;
        }

        // Note: In Cocos Creator 3.x, use cc.resources.load instead of cc.loader.loadRes
        cc.resources.load(path, cc.Prefab, (err: Error | null, prefab: cc.Prefab) => {
            if (err) {
                error(err.message || err.toString());
                this._times++;
                if (this._times > 3) {
                    this._times = 1;
                    callback && callback(null);
                } else {
                    this.loadPrefab(name, callback);
                }
                return;
            }

            this._prefab[name] = prefab;
            this._paths[name] = path;
            console.log(`加载预制体: ${path}`);
            callback && callback(this._prefab[name]);
        });
    }

    public loadJson(path: string, callback?: (data: cc.JsonAsset | null) => void): void {
        if (this._data[path]) {
            callback && callback(this._data[path]);
            return;
        }

        // Note: In Cocos Creator 3.x, use cc.resources.load instead of cc.loader.loadRes
        cc.resources.load(path, cc.JsonAsset, (err: Error | null, jsonAsset: cc.JsonAsset) => {
            if (err) {
                error(err.message || err.toString());
                callback && callback(null);
            } else {
                this._data[path] = jsonAsset;
                callback && callback(this._data[path]);
            }
        });
    }

    public unloadPrefab(path: string): void {
        const name = this.getName(path);
        if (this._prefab[name]) {
            // Note: In Cocos Creator 3.x, use cc.resources.release instead
            cc.resources.release(this._paths[name]);
            delete this._prefab[name];
            delete this._paths[name];
        }
    }

    private getName(path: string): string {
        const lastSlashIndex = path.lastIndexOf("/");
        return lastSlashIndex >= 0 ? path.substring(lastSlashIndex + 1) : path;
    }

    public getPath(name: string): string {
        return this._paths[name] || "";
    }

    public getPrefab(name: string): cc.Prefab | null {
        return this._prefab[name] || null;
    }
}