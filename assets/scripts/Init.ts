import { CommonUtils } from './CommonUtils';
import { HttpUtils } from './HttpUtils';

export class Init {
    public static initialize(): void {
        (window as any)._G = {};
        (window as any)._G.CmnUtils = CommonUtils;
        (window as any)._G.Http = HttpUtils;
    }
}