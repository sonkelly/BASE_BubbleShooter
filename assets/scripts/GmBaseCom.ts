import { GmBindData } from "./GmBindData";
import { GmFindData } from "./GmFindData";
import { GmSyntaxData } from "./GmSyntaxData";
import { GmObserveCom } from "./GmObserveCom";
import { GmBinderTool } from "./GmBinderTool";

const { ccclass, property, executeInEditMode, requireComponent } = cc._decorator;

@ccclass
@executeInEditMode
@requireComponent(GmObserveCom)
export class GmBaseCom extends cc.Component {
    @property
    public more_enable: boolean = false;

    @property
    public listenercontrol_enable: boolean = false;

    @property
    public modifycontrol_enable: boolean = false;

    @property
    public propertycontrol_enable: boolean = false;

    @property
    public modifycontrol_enable_show: boolean = true;

    @property
    public dynamic_find: boolean = false;

    @property
    public compare_index: string = "gm_index";

    @property
    public compare_len: string = "gm_len";

    @property
    public compare_com: string = "gm_com";

    @property
    public rtfilter_val: string = "gm_filterVal";

    @property
    public rtlistener_val: string = "gm_listenerVal";

    @property({ type: GmFindData })
    public find_data: GmFindData = new GmFindData();

    @property({ type: GmSyntaxData })
    public syntaxData: GmSyntaxData = new GmSyntaxData();

    @property({ type: GmSyntaxData })
    public msyntaxData: GmSyntaxData = new GmSyntaxData();

    public com: any = null;
    public coms: any[] = [];
    public com_type: any = null;
    public node_event: string | null = null;
    public filter_val: any = null;

    onLoad() {
        const observeCom = this.node.getComponent(GmObserveCom);
        observeCom.registerComListener((event: any, data: any) => {
            this.listenerFunc(event, data);
        });
        this.initComs();
    }

    initComs() {
        this.com = null;
        this.coms = [];

        if (this.more_enable) {
            const nodes = this.find_data.findNodes(this.node);
            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                if (node) {
                    if (this.com_type === "cc.Node") {
                        this.coms.push(node);
                    } else {
                        const component = node.getComponent(this.com_type);
                        this.coms.push(component);
                    }
                }
            }
        } else {
            if (this.com_type === "cc.Node") {
                this.com = this.node;
            } else {
                this.com = this.node.getComponent(this.com_type);
            }
        }

        if (this.node_event) {
            if (this.more_enable) {
                for (let i = 0; i < this.coms.length; i++) {
                    const component = this.coms[i];
                    if (component) {
                        component.node.on(this.node_event, () => {
                            this.eventCallBack(i);
                        }, this);
                    }
                }
            } else {
                if (this.com) {
                    this.com.node.on(this.node_event, () => {
                        this.eventCallBack(0);
                    }, this);
                }
            }
        }
    }

    eventCallBack(index: number) {
        GmBindData.notifyEnable = true;
    }

    comListenerFunc(event: any, data: any, result: any, index: number) {
        // To be implemented by derived classes
    }

    listenerFunc(event: any, data: any) {
        this.filter_val = data;
        
        if (this.dynamic_find) {
            this.initComs();
        }

        const compareMap = new Map();
        compareMap.set(this.compare_index, 0);
        compareMap.set(this.compare_len, this.coms.length);

        const returnMap = new Map();
        returnMap.set(this.rtfilter_val, data);

        const isArray = data instanceof Array;

        if (this.more_enable) {
            for (let i = 0; i < this.coms.length; i++) {
                const component = this.coms[i];
                if (component) {
                    compareMap.set(this.compare_index, i);
                    
                    if (this.listenercontrol_enable) {
                        GmBindData.notifyEnable = false;
                        const result = GmBinderTool.syntax(
                            component,
                            this.syntaxData.syntax_prop_str,
                            data,
                            this.syntaxData.returntype_val,
                            compareMap,
                            returnMap
                        );
                        this.comListenerFunc(event, data, result, i);
                    } else {
                        if (isArray) {
                            if (i < data.length) {
                                this.comListenerFunc(event, data, data[i], i);
                            }
                        } else {
                            this.comListenerFunc(event, data, data, i);
                        }
                    }
                }
            }
        } else {
            if (this.listenercontrol_enable) {
                GmBindData.notifyEnable = false;
                const result = GmBinderTool.syntax(
                    this.com,
                    this.syntaxData.syntax_prop_str,
                    data,
                    this.syntaxData.returntype_val,
                    compareMap,
                    returnMap
                );
                this.comListenerFunc(event, data, result, 0);
            } else {
                this.comListenerFunc(event, data, data, 0);
            }
        }
    }

    setSyntaxPropStrByIndex(index: number, value: string) {
        if (index === 0) {
            this.syntaxData.syntax_prop_str = value;
        } else {
            this.msyntaxData.syntax_prop_str = value;
        }
    }

    setReturnTypeStrByIndex(index: number, value: string) {
        if (index === 0) {
            this.syntaxData.returntype_val = value;
        } else {
            this.msyntaxData.returntype_val = value;
        }
    }
}