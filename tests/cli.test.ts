import { describe, expect, it } from "vitest";
import { createProgram } from "../src/program.js";

describe("cli", () => {
  it("prints help", async () => {
    expect(createProgram().helpInformation()).toContain("TweetVid MCP server");
  });
});
