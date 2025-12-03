import { PrefabMgr } from './PrefabMgr';

const { ccclass, property } = cc._decorator;

@ccclass
export class PopLayer extends cc.Component {
    
    private _yesBtnCallfunc: (() => void) | null = null;
    private _noBtnCallfunc: (() => void) | null = null;
    
    @property(cc.Label)
    private desc: cc.Label | null = null;

    start(): void {
        // Initialization code if needed
    }

    onDestroy(): void {
        PrefabMgr.instance.unloadPrefab(this.node.name);
    }

    onYesBtnCallfunc(): void {
        this._yesBtnCallfunc && this._yesBtnCallfunc();
    }

    setYesBtnCallfunc(callback: () => void): void {
        this._yesBtnCallfunc = callback;
    }

    onNoButtonCallfunc(): void {
        this._noBtnCallfunc && this._noBtnCallfunc();
    }

    setNoBtnCallfunc(callback: () => void): void {
        this._noBtnCallfunc = callback;
    }

    setDesc(text: string): void {
        if (text && text !== "" && this.desc) {
            this.desc.string = text;
        }
    }
}