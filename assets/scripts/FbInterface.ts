import FBAdManager from './FBAdManager';

export class FbInterface {
    public static initialize(): void {
        window.FBAdManager = FBAdManager;
    }
}