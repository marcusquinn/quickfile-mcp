import { createRequire } from "node:module";
import { getApiClient } from "../../src/api/client";
import {
  allTools,
  handleToolCall,
  requiresConfirmation,
  restTools,
} from "../../src/tools";
import { restOperationCount, restSchemaVersion } from "../../src/tools/rest";

jest.mock("../../src/api/client", () => ({
  getApiClient: jest.fn(),
  QuickFileApiError: class QuickFileApiError extends Error {},
}));

describe("generated REST v2 operations", () => {
  const request = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (getApiClient as jest.Mock).mockReturnValue({ request });
    request.mockResolvedValue({ count: 0, data: [] });
  });

  it("covers every published operation with unique tool names", () => {
    expect(restSchemaVersion).toBe("v2");
    expect(restOperationCount).toBe(79);
    expect(restTools).toHaveLength(79);
    expect(new Set(restTools.map((tool) => tool.name)).size).toBe(79);
    expect(allTools).toHaveLength(118);
    expect(new Set(allTools.map((tool) => tool.name)).size).toBe(118);
  });

  it("includes schema areas that were absent from curated tools", () => {
    const names = new Set(restTools.map((tool) => tool.name));
    expect(names.has("quickfile_rest_client_new_dd_collection")).toBe(true);
    expect(names.has("quickfile_rest_documents_general")).toBe(true);
    expect(names.has("quickfile_rest_inventory_post")).toBe(true);
    expect(names.has("quickfile_rest_journal_post")).toBe(true);
    expect(names.has("quickfile_rest_ledgers_search")).toBe(true);
    expect(names.has("quickfile_rest_projects_create")).toBe(true);
    expect(names.has("quickfile_rest_purchase_orders_post")).toBe(true);
  });

  it("classifies generated reads and writes fail closed", () => {
    expect(requiresConfirmation("quickfile_rest_ledgers_search")).toBe(false);
    expect(requiresConfirmation("quickfile_rest_journal_post")).toBe(true);

    const readTool = allTools.find(
      (tool) => tool.name === "quickfile_rest_ledgers_search",
    );
    const writeTool = allTools.find(
      (tool) => tool.name === "quickfile_rest_journal_post",
    );
    expect(readTool?.annotations?.readOnlyHint).toBe(true);
    expect(readTool?.inputSchema.required).not.toContain("confirmed");
    expect(writeTool?.annotations?.readOnlyHint).toBe(false);
    expect(writeTool?.inputSchema.required).toContain("confirmed");
  });

  it("requires confirmation for published send and estimate actions", () => {
    for (const name of [
      "quickfile_rest_estimate_change_status",
      "quickfile_rest_estimate_convert_to_invoice",
      "quickfile_rest_invoice_batch_send",
      "quickfile_rest_invoice_send_single",
    ]) {
      expect(requiresConfirmation(name)).toBe(true);
      const tool = allTools.find((candidate) => candidate.name === name);
      expect(tool?.inputSchema.required).toContain("confirmed");
    }
  });

  it("maps exact query fields to a GET request", async () => {
    await handleToolCall("quickfile_rest_ledgers_search", {
      account: "business",
      query: { nominal_code: 4000, limit: 10 },
    });

    expect(request).toHaveBeenCalledWith("/ledgers", {
      method: "GET",
      query: { nominal_code: 4000, limit: 10 },
    });
  });

  it("maps path parameters and bodies to a PUT request", async () => {
    const body = { first_name: "Alex" };
    await handleToolCall("quickfile_rest_client_contact_update", {
      account: "business",
      confirmed: true,
      pathParams: { id: 7, contactId: 9 },
      body,
    });

    expect(request).toHaveBeenCalledWith("/clients/7/contacts/9", {
      method: "PUT",
      body,
    });
  });

  it("builds multipart form data for general document uploads", async () => {
    await handleToolCall("quickfile_rest_documents_general", {
      account: "business",
      confirmed: true,
      formData: {
        file: {
          fileName: "evidence.txt",
          fileData: Buffer.from("evidence").toString("base64"),
          mimeType: "text/plain",
        },
        collection_name: "Records",
      },
    });

    const options = request.mock.calls[0][1] as { form: FormData };
    expect(request.mock.calls[0][0]).toBe("/documents/general");
    expect(options.form.get("collection_name")).toBe("Records");
    expect((options.form.get("file") as File).name).toBe("evidence.txt");
  });
});

interface GeneratedManifest {
  source: string;
  schemaVersion: string;
  operationCount: number;
  operationsSha256: string;
  operations: Array<{
    name: string;
    operationId: string;
    method: string;
    path: string;
    inputSchema: {
      properties: Record<string, unknown>;
      required: string[];
    };
  }>;
}

const loadModule = createRequire(__filename);
const { buildManifest } = loadModule(
  "../../scripts/generate-rest-operations.cjs",
) as {
  buildManifest: (schema: Record<string, unknown>) => GeneratedManifest;
};

function createBaseSchema(): Record<string, unknown> {
  return {
    swagger: "2.0",
    info: { version: "v2" },
    paths: {
      "/ledgers": {
        get: {
          operationId: "LedgersSearch",
          tags: ["Ledgers"],
          summary: "Search ledgers",
          parameters: [],
        },
      },
    },
  };
}

describe("REST OpenAPI generator manifest validation", () => {
  it("accepts a Swagger 2.0 v2 schema with no host field", () => {
    const manifest = buildManifest(createBaseSchema());

    expect(manifest.schemaVersion).toBe("v2");
    expect(manifest.operationCount).toBe(1);
    expect(manifest.operations[0]?.name).toBe("quickfile_rest_ledgers_search");
  });

  it("accepts a schema with the expected QuickFile beta API host", () => {
    const manifest = buildManifest({
      ...createBaseSchema(),
      host: "api-beta.quickfile.co.uk",
    });

    expect(manifest.operationCount).toBe(1);
  });

  it("rejects a schema with an unexpected host", () => {
    expect(() =>
      buildManifest({
        ...createBaseSchema(),
        host: "api.example.com",
      }),
    ).toThrow("Unexpected QuickFile API host: api.example.com");

    expect(() =>
      buildManifest({
        ...createBaseSchema(),
        host: "",
      }),
    ).toThrow("Unexpected QuickFile API host: ");
  });

  it("rejects schemas with unexpected swagger or API version", () => {
    expect(() =>
      buildManifest({
        ...createBaseSchema(),
        swagger: "3.0",
      }),
    ).toThrow("Expected the QuickFile Swagger 2.0 v2 schema");

    expect(() =>
      buildManifest({
        ...createBaseSchema(),
        info: { version: "v1" },
      }),
    ).toThrow("Expected the QuickFile Swagger 2.0 v2 schema");
  });

  it("restores multipart formData parameters for host-less upload operations when omitted", () => {
    const manifest = buildManifest({
      swagger: "2.0",
      info: { version: "v2" },
      paths: {
        "/documents/general": {
          post: {
            operationId: "DocumentsGeneral",
            tags: ["Documents"],
            summary: "Upload general document",
          },
        },
      },
    });

    const op = manifest.operations[0];
    expect(op?.name).toBe("quickfile_rest_documents_general");
    expect(op?.inputSchema.required).toEqual(["formData"]);
    expect(op?.inputSchema.properties.formData).toMatchObject({
      type: "object",
      required: ["file"],
      additionalProperties: false,
      properties: {
        file: {
          type: "object",
          required: ["fileName", "fileData"],
          additionalProperties: false,
          properties: {
            fileName: { type: "string", minLength: 1 },
            fileData: { type: "string", minLength: 1 },
            mimeType: { type: "string" },
          },
        },
        collection_name: {
          type: "string",
        },
      },
    });
  });
});
