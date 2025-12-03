const { ccclass, property } = cc._decorator;

@ccclass("GmFindNodeData")
export class GmFindNodeData {
    @property()
    public uuid: string = "";

    @property({ type: cc.Node })
    public target: cc.Node | null = null;
}

@ccclass("GmFindNameData")
export class GmFindNameData {
    @property()
    public name: string = "";
}

@ccclass("GmFindComPathData")
export class GmFindComPathData {
    @property()
    public path: string = "";
}

@ccclass("GmFindComGPathData")
export class GmFindComGPathData {
    @property()
    public path: string = "";
}

@ccclass
export class GmFindData extends cc.Component {
    @property
    public find_type: string = "ChildIndex";

    @property({ type: [GmFindNodeData] })
    public find_nodes: GmFindNodeData[] = [];

    @property({ type: [GmFindNameData] })
    public find_names: GmFindNameData[] = [];

    @property({ type: [GmFindComPathData] })
    public find_compaths: GmFindComPathData[] = [];

    @property({ type: [GmFindComGPathData] })
    public find_comgpaths: GmFindComGPathData[] = [];

    @property
    public find_nameindex_prename: string = "";

    @property
    public find_nameindex_num: number = 0;

    public setFindTypeStr(type: string): void {
        this.find_type = type;
    }

    public addFindNode(): void {
        const nodeData = new GmFindNodeData();
        this.find_nodes.push(nodeData);
    }

    public removeAllFindNode(): void {
        this.find_nodes = [];
    }

    public setFindNode(index: number, uuid: string): void {
        this.find_nodes[index].uuid = uuid;
        this.find_nodes[index].target = this.findNodeByUuid(uuid);
    }

    public removeFindNode(index: number): void {
        this.find_nodes.splice(index, 1);
    }

    public addFindName(): void {
        const nameData = new GmFindNameData();
        this.find_names.push(nameData);
    }

    public removeAllFindName(): void {
        this.find_names = [];
    }

    public setFindName(index: number, name: string): void {
        this.find_names[index].name = name;
    }

    public removeFindName(index: number): void {
        this.find_names.splice(index, 1);
    }

    public addFindComPath(): void {
        const pathData = new GmFindComPathData();
        this.find_compaths.push(pathData);
    }

    public removeAllFindComPath(): void {
        this.find_compaths = [];
    }

    public setFindComPath(index: number, path: string): void {
        this.find_compaths[index].path = path;
    }

    public removeFindComPath(index: number): void {
        this.find_compaths.splice(index, 1);
    }

    public addFindComGPath(): void {
        const pathData = new GmFindComGPathData();
        this.find_comgpaths.push(pathData);
    }

    public removeAllFindComGPath(): void {
        this.find_comgpaths = [];
    }

    public setFindComGPath(index: number, path: string): void {
        this.find_comgpaths[index].path = path;
    }

    public removeFindComGPath(index: number): void {
        this.find_comgpaths.splice(index, 1);
    }

    public setFindNameIndex(prename: string): void {
        this.find_nameindex_prename = prename;
    }

    public setFindNameIndexNum(num: number): void {
        this.find_nameindex_num = num;
    }

    public findNodes(parent: cc.Node): cc.Node[] {
        const result: cc.Node[] = [];

        switch (this.find_type) {
            case "Nodes":
                for (const nodeData of this.find_nodes) {
                    if (nodeData.target) {
                        result.push(nodeData.target);
                    }
                }
                break;

            case "ChildIndex":
                result.push(...parent.children);
                break;

            case "ChildName":
                for (const nameData of this.find_names) {
                    const child = parent.getChildByName(nameData.name);
                    if (child) {
                        result.push(child);
                    }
                }
                break;

            case "ChildNameIndex":
                for (let i = 0; i < this.find_nameindex_num; i++) {
                    const child = parent.getChildByName(this.find_nameindex_prename + i);
                    if (child) {
                        result.push(child);
                    }
                }
                break;

            case "ComPathByNode":
                for (const pathData of this.find_compaths) {
                    const node = cc.Node.find(pathData.path, parent);
                    if (node) {
                        result.push(node);
                    }
                }
                break;

            case "ComPathGlobal":
                for (const pathData of this.find_comgpaths) {
                    const node = cc.Node.find(pathData.path);
                    if (node) {
                        result.push(node);
                    }
                }
                break;
        }

        return result;
    }

    private findNodeByUuid(uuid: string): cc.Node | null {
        // 在Cocos Creator中通过UUID查找节点
        // 这里需要根据实际项目情况实现
        return null;
    }
}