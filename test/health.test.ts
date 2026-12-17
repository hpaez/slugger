import { describe, expect, it } from "vitest";
import app from "../src/index";

describe("GET /healthz", () => {
  it("reports the service as up", async () => {
    const res = await app.request("/healthz");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });
});
