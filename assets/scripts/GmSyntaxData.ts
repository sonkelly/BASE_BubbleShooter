const { ccclass, property } = cc._decorator;

@ccclass
export class GmSyntaxData extends cc.Component {
    @property
    public syntax_prop_str: string = "";

    @property
    public returntype_val: string = "string";
}