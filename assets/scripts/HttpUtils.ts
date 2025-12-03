export class HttpUtils {
    public static post(url: string, data: any, callback: (success: boolean, response: string) => void): void {
        console.log("POST url: " + url);
        console.log("POST data: ", data);
        
        const xhr = new XMLHttpRequest();
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                if (xhr.status >= 200 && xhr.status <= 207) {
                    callback(true, xhr.responseText);
                } else {
                    callback(false, xhr.responseText);
                }
            }
        };
        xhr.open("POST", url, true);
        xhr.setRequestHeader("Content-Type", "application/json;charset=utf-8");
        xhr.send(data);
    }

    public static get(url: string, callback: (success: boolean, response: any) => void): void {
        console.log("GET url: " + url);
        
        const xhr = new XMLHttpRequest();
        xhr.ontimeout = function() {
            callback(false, "timeout");
        };
        xhr.onerror = function() {
            callback(false, "neterror");
        };
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                if (xhr.status >= 200 && xhr.status <= 207) {
                    callback(true, xhr);
                } else {
                    callback(false, "status error:" + xhr.status);
                }
            }
        };
        xhr.open("GET", url, true);
        if (cc.sys.isNative) {
            xhr.setRequestHeader("Accept-Encoding", "gzip,deflate");
        }
        xhr.timeout = 3000;
        xhr.send();
    }
}