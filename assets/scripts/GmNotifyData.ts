const { ccclass, property, executeInEditMode, inspector } = cc._decorator;

@ccclass
export class GmNotifyData extends cc.Component {
    @property
    public node_uuid: string = "";

    @property
    public coms: string[] = [];

    @property
    public select_com: string = "";

    @property
    public funces: string[] = [];

    @property
    public select_func: string = "";

    @property
    public custom_val: string = "";

    @property({ type: cc.Node })
    public target: cc.Node | null = null;

    public setNotifyNodeUuid(uuid: string): void {
        this.node_uuid = uuid;
        
        if (uuid !== "") {
            const node = this.node.scene.getChildByUuid(uuid);
            if (node) {
                this.target = node;
                const components = node.getComponents(cc.Component);
                this.coms = [];
                
                for (const component of components) {
                    const className = component.constructor.name;
                    this.coms.push(className);
                }
            }
        }
    }

    public setNotifySelectCom(componentName: string): void {
        this.select_com = componentName;
        
        if (this.target) {
            const component = this.target.getComponent(componentName);
            if (component) {
                this.funces = [];
                
                for (const key in component) {
                    if (typeof (component as any)[key] === 'function' && 
                        !key.startsWith('_')) {
                        this.funces.push(key);
                    }
                }
            }
        }
    }

    public setNotifySelectFunc(funcName: string): void {
        this.select_func = funcName;
    }
}