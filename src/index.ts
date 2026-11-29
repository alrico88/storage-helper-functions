import LZString from "lz-string";

/**
 * Minimal storage interface, implemented by `localStorage` and `sessionStorage`
 */
export interface StorageProvider {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Format of the stored data
 */
export type StorageFormat = "text" | "json";

/**
 * StorageHelper class
 *
 * @export
 * @class StorageHelper
 */
export default class StorageHelper {
  provider: StorageProvider;

  compressed: boolean;

  /**
   * Creates an instance of StorageHelper.
   * @param {(localStorage|sessionStorage)} storageProvider Storage provider, localStorage or sessionStorage
   * @param {boolean} [compressed=false] Option to use compression for strings
   * @memberof StorageHelper
   */
  constructor(storageProvider: StorageProvider, compressed = false) {
    this.provider = storageProvider;
    this.compressed = compressed;
  }

  /**
   * Checks if selected format is JSON
   *
   * @static
   * @private
   * @param {('text'|'json')} format Input format
   * @returns {boolean} Whether it is JSON
   * @memberof StorageHelper
   */
  static isJSONSelected(format: StorageFormat): boolean {
    return format === "json";
  }

  /**
   * Parses JSON string to JSON object
   *
   * @private
   * @param {string} jsonString The JSON string representation
   * @returns {any} The parsed JSON content
   * @memberof StorageHelper
   */
  parseJSON(jsonString: string): any {
    const toParse = this.compressed ? LZString.decompress(jsonString) : jsonString;
    return JSON.parse(toParse);
  }

  /**
   * Converts JSON to string representation
   *
   * @private
   * @param {any} json JSON to convert to string
   * @returns {string} JSON string representation
   * @memberof StorageHelper
   */
  stringifyJSON(json: any): string {
    const str = JSON.stringify(json);
    return this.compressed ? LZString.compress(str) : str;
  }

  /**
   * Stores data to storageProvider
   *
   * @param {string} key Key used to identify saved item
   * @param {(string|object)} data Data to save
   * @param {('text'|'json')} [format="text"] Data format
   * @returns {void}
   * @memberof StorageHelper
   */
  store(key: string, data: any, format: StorageFormat = "text"): void {
    const dataToStore = StorageHelper.isJSONSelected(format) ? this.stringifyJSON(data) : data;
    this.provider.setItem(key, dataToStore);
  }

  /**
   * Gets key from storageProvider
   *
   * @param {string} key Key to retrieve from storage
   * @param {('text'|'json')} [format="text"] Format of stored data
   * @returns {any} - The value of said key
   * @memberof StorageHelper
   */
  get(key: string, format: StorageFormat = "text"): any {
    const data = this.provider.getItem(key);

    let toReturn = null;

    if (StorageHelper.isJSONSelected(format)) {
      try {
        toReturn = this.parseJSON(data as string);
      } catch {
        toReturn = null;
      }
    } else {
      toReturn = data;
    }

    return toReturn;
  }
}
