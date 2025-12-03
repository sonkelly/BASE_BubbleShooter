export class CommonUtils {
    public static format(text: string, ...args: any[]): string {
        let result = text;
        if (args.length > 0) {
            for (let index in args) {
                const value = args[index];
                if (value != null && value.length !== 0) {
                    const regex = new RegExp("\\{" + index + "\\}", "g");
                    result = result.replace(regex, value);
                }
            }
        }
        return result;
    }

    public static shuffle<T>(array: T[]): void {
        const length = array.length;
        for (let i = 0; i < length - 1; i++) {
            const randomIndex = Math.floor(Math.random() * (length - i));
            const temp = array[randomIndex];
            array[randomIndex] = array[length - i - 1];
            array[length - i - 1] = temp;
        }
    }

    public static getRandom(min: number, max: number = 1): number {
        Math.random();
        Math.random();
        Math.random();
        return Math.floor(Math.random() * (max - min + 1) + min);
    }

    public static getValueByWeight(weightString: string): number {
        const weightPairs = weightString.split("|");
        const weights: string[][] = [];
        
        for (let i = 0; i < weightPairs.length; i++) {
            const pair = weightPairs[i].split(",");
            weights.push(pair);
        }

        const randomValue = Math.floor(Math.random() * 100);
        let accumulatedWeight = 0;

        for (let i = 0; i < weights.length; i++) {
            const weightPair = weights[i];
            const value = parseInt(weightPair[0]);
            const weight = parseInt(weightPair[1]);

            if (i === 0) {
                if (randomValue >= 0 && randomValue <= weight) {
                    return value;
                }
                accumulatedWeight += weight;
            } else if (i === weights.length - 1) {
                if (randomValue > 100 - weight && randomValue <= 100) {
                    return value;
                }
            } else {
                if (randomValue > accumulatedWeight && randomValue <= accumulatedWeight + weight) {
                    return value;
                }
                accumulatedWeight += weight;
            }
        }
        return -1;
    }

    public static getRandomString(length: number = 32): string {
        const chars = "ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678";
        const charsLength = chars.length;
        let result = "";
        
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * charsLength));
        }
        return result;
    }
}