const { ccclass, property } = cc._decorator;

@ccclass("GmPropertyItemData")
export class GmPropertyItemData {
    @property()
    public com: string = "";

    @property()
    public com_property: string = "";

    @property()
    public com_compare_property: string = "";

    @property()
    public com_propertys: string[] = [];

    @property({
        type: cc.Node
    })
    public node: cc.Node = null;
}

@ccclass
export class GmPropertyData extends cc.Component {
    @property({
        type: [GmPropertyItemData]
    })
    public datas: GmPropertyItemData[] = [];

    @property
    public coms: string[] = [];

    public init(t: cc.Node): void {
        this.node = t;
        const e = t.getComponents(cc.Component);
        this.coms = ["cc.Node"];
        
        for (let i = 0; i < e.length; i++) {
            const n = e[i];
            const a = cc.js.getClassName(n);
            this.coms.push(a);
        }
    }

    public addItemData(): void {
        const t = new GmPropertyItemData();
        t.node = this.node;
        this.datas.push(t);
    }

    public removeItemData(t: number): void {
        this.datas.splice(t, 1);
    }

    public removeAllItemData(): void {
        this.datas = [];
    }

    public setItemComSelect(t: number, e: string): void {
        this.datas[t].com = e;
        this.datas[t].com_compare_property = "";
        
        let i: any;
        if (e === "cc.Node") {
            i = this.node;
        } else {
            i = this.node!.getComponent(e);
        }
        
        this.datas[t].com_propertys = [];
        for (const o in i) {
            if (typeof i[o] !== "function" && !o.startsWith("_")) {
                this.datas[t].com_propertys.push(o);
            }
        }
    }

    public setItemPropertySelect(t: number, e: string): void {
        const i = this.datas[t];
        i.com_property = e;
        const o = i.com.replace(".", "_");
        i.com_compare_property = "gm_" + o + "_" + e;
    }
}