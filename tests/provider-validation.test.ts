import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseProviderInput } from "../lib/provider-validation";

describe("provider request validation", () => {
  it("accepts valid provider data and nullable optional fields", () => {
    assert.deepEqual(
      parseProviderInput({
        name: "Jio",
        slug: "jio",
        logoUrl: "/logos/jio.svg",
        description: "Mobile network",
        isActive: true,
      }),
      {
        success: true,
        data: {
          name: "Jio",
          slug: "jio",
          logoUrl: "/logos/jio.svg",
          description: "Mobile network",
          isActive: true,
        },
      },
    );
    assert.deepEqual(parseProviderInput({ logoUrl: null }), {
      success: true,
      data: { logoUrl: null },
    });
  });

  it("rejects malformed, unsupported, or unsafe provider values", () => {
    assert.equal(parseProviderInput({ name: "Jio" }).success, true);
    assert.equal(parseProviderInput({ name: "J" }).success, false);
    assert.equal(parseProviderInput({ slug: "Airtel" }).success, false);
    assert.equal(parseProviderInput({ logoUrl: "javascript:alert(1)" }).success, false);
    assert.equal(parseProviderInput({ isActive: "false" }).success, false);
    assert.equal(parseProviderInput({ name: "Jio", role: "ADMIN" }).success, false);
  });
});
