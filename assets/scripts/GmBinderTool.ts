import { GmBindData } from './GmBindData';
import { GmBinder } from './GmBinder';
import { Interpreter } from './eval5';

export class GmBinderTool {
    
    public static format(template: string, e: any, defaultValue: any, additionalVars?: Map<string, any> | null): any {
        if (!template) return defaultValue;
        
        if (additionalVars === undefined) {
            additionalVars = null;
        }

        const bindDataMap = GmBinder.getBindDataMap();
        const sortedEntries = Array.from(bindDataMap.entries());
        sortedEntries.sort((a, b) => b[0].length - a[0].length);

        const keys: string[] = [];
        const values: any[] = [];

        for (const [key, bindData] of sortedEntries) {
            keys.push(key);
            values.push(bindData.val);
        }

        additionalVars?.forEach((value, key) => {
            keys.push(key);
            values.push(value);
        });

        const interpreter = new Interpreter(window, {
            rootContext: this
        });

        return template.replace(/\$\{([^}]*)\}/g, (match: string, expression: string) => {
            for (let i = 0; i < keys.length; i++) {
                let value = values[i];
                value = typeof keys[i] === 'string' ? `'${values[i]}'` : values[i];
                expression = expression.replace(new RegExp(keys[i], 'g'), value);
            }
            return interpreter.evaluate(expression);
        });
    }

    public static syntax(
        gmCom: any, 
        expression: string, 
        defaultValue: any, 
        returnType: string, 
        additionalVars?: Map<string, any> | null,
        customReplaces?: Map<string, any> | null,
        componentProperties: any[] = []
    ): any {
        if (additionalVars === undefined) additionalVars = null;
        if (customReplaces === undefined) customReplaces = null;
        if (componentProperties === undefined) componentProperties = [];

        if (!expression) return defaultValue;

        let processedExpression = expression.replace(/[\r\n]/g, "").replace(/let /g, "var ");

        GmBinder.getBindDataMap().forEach((bindData, key) => {
            processedExpression = processedExpression.replace(
                new RegExp(key + "\\.val", "g"), 
                `GMB#${key}#GME`
            );
        });

        additionalVars?.forEach((value, key) => {
            processedExpression = typeof value === 'string' 
                ? processedExpression.replace(new RegExp(key, "g"), `'${value}'`)
                : processedExpression.replace(new RegExp(key, "g"), value);
        });

        customReplaces?.forEach((value, key) => {
            processedExpression = processedExpression.replace(new RegExp(key, "g"), value);
        });

        const context = {
            GmBinder: GmBinder,
            cc: cc,
            gm_com: gmCom
        };

        if (componentProperties.length > 0) {
            const prefix = gmCom instanceof cc.Node ? "gm_com." : "gm_com.node.";
            
            for (const prop of componentProperties) {
                let replacement: string;
                if (prop.com === "cc.Node") {
                    replacement = prefix + prop.com_property;
                } else {
                    replacement = prefix + `getComponent(${prop.com}).${prop.com_property}`;
                }
                processedExpression = processedExpression.replace(
                    new RegExp(prop.com_compare_property, "g"), 
                    replacement
                );
            }
        }

        processedExpression = processedExpression.replace(/GMB#/g, "GmBinder.getBindDataByKey('")
            .replace(/#GME/g, "').val");
        
        processedExpression = `(function(){${processedExpression}})()`;

        const interpreter = new Interpreter(window, {
            rootContext: context
        });

        let result: any;
        try {
            result = interpreter.evaluate(processedExpression);
            GmBindData.notifyEnable = true;
        } catch (error) {
            console.log(error);
        }

        return this.parseType(returnType, result);
    }

    public static parseType(type: string, value: any): any {
        switch (type) {
            case "boolean":
                value = value !== "false" && Boolean(value);
                break;
            case "number":
                value = Number(value);
                break;
            case "void":
                value = undefined;
                break;
            case "color":
                const colorStr = value.replace(/ /g, "")
                    .replace("rgba", "")
                    .replace("(", "")
                    .replace(")", "");
                const components = colorStr.split(",");
                value = new cc.Color(
                    parseInt(components[0]),
                    parseInt(components[1]),
                    parseInt(components[2]),
                    parseInt(components[3])
                );
                break;
        }
        return value;
    }

    public static executeNodeFunc(targetData: any, params: any[] = []): void {
        if (!targetData.target || !isValid(targetData.target)) return;

        const component = targetData.target.getComponent(targetData.select_com);
        if (!component || !isValid(component)) return;

        const func = component[targetData.select_func];
        if (typeof func === 'function') {
            if (targetData.custom_val !== null && targetData.custom_val !== "") {
                params.push(targetData.custom_val);
            }
            func.apply(component, params);
        }
    }
}