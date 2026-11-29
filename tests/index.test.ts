import { beforeEach, describe, expect, test } from "vite-plus/test";
import LZString from "lz-string";
import StorageHelper, { type StorageProvider } from "../src/index.ts";

class MemoryStorage implements StorageProvider {
  readonly items = new Map<string, string>();

  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.items.set(key, String(value));
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
});

describe("constructor", () => {
  test("Should store the provider and default to no compression", () => {
    const helper = new StorageHelper(storage);
    expect(helper.provider).toBe(storage);
    expect(helper.compressed).toBe(false);
  });

  test("Should enable compression when requested", () => {
    expect(new StorageHelper(storage, true).compressed).toBe(true);
  });
});

describe("isJSONSelected", () => {
  test("Should only be true for the json format", () => {
    expect(StorageHelper.isJSONSelected("json")).toBe(true);
    expect(StorageHelper.isJSONSelected("text")).toBe(false);
  });
});

describe("text format", () => {
  test("Should store and retrieve strings as-is by default", () => {
    const helper = new StorageHelper(storage);
    helper.store("greeting", "hello world");
    expect(storage.items.get("greeting")).toBe("hello world");
    expect(helper.get("greeting")).toBe("hello world");
  });

  test("Should not compress text even when compression is enabled", () => {
    const helper = new StorageHelper(storage, true);
    helper.store("greeting", "hello world", "text");
    expect(storage.items.get("greeting")).toBe("hello world");
    expect(helper.get("greeting", "text")).toBe("hello world");
  });

  test("Should return null for a missing key", () => {
    expect(new StorageHelper(storage).get("missing")).toBeNull();
  });
});

describe("json format", () => {
  const data = { name: "Alberto", tags: ["a", "b"], nested: { count: 3, active: true } };

  test("Should store JSON as a string and parse it back", () => {
    const helper = new StorageHelper(storage);
    helper.store("user", data, "json");
    expect(storage.items.get("user")).toBe(JSON.stringify(data));
    expect(helper.get("user", "json")).toStrictEqual(data);
  });

  test("Should compress JSON with lz-string when compression is enabled", () => {
    const helper = new StorageHelper(storage, true);
    helper.store("user", data, "json");
    const raw = storage.items.get("user");
    expect(raw).toBe(LZString.compress(JSON.stringify(data)));
    expect(raw).not.toBe(JSON.stringify(data));
    expect(helper.get("user", "json")).toStrictEqual(data);
  });

  test("Should round-trip primitives and arrays", () => {
    const helper = new StorageHelper(storage);
    for (const value of [42, "text", false, null, [1, 2, 3]]) {
      helper.store("value", value, "json");
      expect(helper.get("value", "json")).toStrictEqual(value);
    }
  });

  test("Should return null when stored data is not valid JSON", () => {
    storage.setItem("broken", "{not json");
    expect(new StorageHelper(storage).get("broken", "json")).toBeNull();
  });

  test("Should return null when compressed data cannot be decompressed into JSON", () => {
    storage.setItem("broken", "plain text");
    expect(new StorageHelper(storage, true).get("broken", "json")).toBeNull();
  });

  test("Should return null for a missing key", () => {
    expect(new StorageHelper(storage).get("missing", "json")).toBeNull();
    expect(new StorageHelper(storage, true).get("missing", "json")).toBeNull();
  });

  test("Should read data written uncompressed only when compression is disabled", () => {
    new StorageHelper(storage).store("user", data, "json");
    expect(new StorageHelper(storage, true).get("user", "json")).toBeNull();
  });
});
