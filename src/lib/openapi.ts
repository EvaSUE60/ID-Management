/**
 * OpenAPI 3.1 description of the authentication & access-control API.
 *
 * Served as JSON from `GET /api/openapi` and rendered by Swagger UI at `/docs`.
 * Kept hand-written (rather than generated from annotations) so the contract
 * stays readable in one place.
 */

const errorResponse = {
  type: "object",
  properties: {
    success: { type: "boolean", example: false },
    error: {
      type: "object",
      properties: {
        code: { type: "string", example: "FORBIDDEN" },
        message: { type: "string" },
        details: {},
      },
    },
  },
} as const;

function ok(dataSchema: object) {
  return {
    type: "object",
    properties: {
      success: { type: "boolean", example: true },
      data: dataSchema,
    },
  };
}

const sessionUser = {
  type: "object",
  properties: {
    staffId: { type: "string" },
    fullName: { type: "string" },
    accessLevel: {
      type: "string",
      enum: ["superadmin", "admin_hr", "staff", "verifier"],
    },
    regionId: { type: "string" },
    roleId: { type: "string" },
    permissions: { type: "array", items: { type: "string" } },
  },
} as const;

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "EvaSUE Ethiopia — Staff ID Management API",
    version: "1.0.0",
    description:
      "Authentication and role-based access control endpoints. Log in via " +
      "`POST /api/auth/login` first — the session cookie is set automatically " +
      'and Swagger sends it on subsequent "Try it out" calls.',
  },
  servers: [{ url: "/", description: "This server" }],
  tags: [
    { name: "Authentication", description: "Login, logout, session" },
    { name: "Staff", description: "Admin-created staff accounts" },
    { name: "Catalog", description: "Regions and job roles" },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "evasue_session",
        description:
          "HttpOnly session cookie issued by /api/auth/login. Set by the " +
          "browser automatically; you do not paste it here.",
      },
    },
    responses: {
      Unauthenticated: {
        description: "No valid session",
        content: { "application/json": { schema: errorResponse } },
      },
      Forbidden: {
        description: "Authenticated but lacking the required permission",
        content: { "application/json": { schema: errorResponse } },
      },
      ValidationError: {
        description: "Request body failed validation",
        content: { "application/json": { schema: errorResponse } },
      },
    },
  },
  security: [{ cookieAuth: [] }],
  paths: {
    "/api/auth/signup": {
      post: {
        tags: ["Authentication"],
        summary: "Self-register and start a session",
        description:
          "Public, rate-limited registration. Always creates a `staff`-level, " +
          "active account and logs the user in — any `accessLevel` in the body " +
          "is ignored. Pick a regionId/roleId from GET /api/regions and " +
          "GET /api/roles.",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: [
                  "fullName",
                  "phone",
                  "regionId",
                  "roleId",
                  "password",
                  "consentGiven",
                ],
                properties: {
                  fullName: { type: "string", example: "Sara Tesfaye" },
                  phone: { type: "string", example: "+251911556677" },
                  email: {
                    type: "string",
                    format: "email",
                    example: "sara@evasue.org.et",
                  },
                  regionId: { type: "string" },
                  roleId: { type: "string" },
                  department: { type: "string" },
                  password: { type: "string", minLength: 10 },
                  photoUrl: { type: "string", format: "uri" },
                  consentGiven: { type: "boolean", enum: [true] },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Account created; session cookie set",
            content: { "application/json": { schema: ok(sessionUser) } },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "409": {
            description: "Phone or email already registered",
            content: { "application/json": { schema: errorResponse } },
          },
          "429": {
            description: "Too many attempts — rate limited",
            content: { "application/json": { schema: errorResponse } },
          },
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Authenticate and start a session",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["identifier", "password"],
                properties: {
                  identifier: {
                    type: "string",
                    description: "Email address or phone number",
                    example: "root@evasue.org.et",
                  },
                  password: { type: "string", example: "SuperSecret123" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Logged in; session cookie set",
            content: { "application/json": { schema: ok(sessionUser) } },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": {
            description: "Incorrect credentials",
            content: { "application/json": { schema: errorResponse } },
          },
          "403": {
            description: "Account is no longer active",
            content: { "application/json": { schema: errorResponse } },
          },
          "429": {
            description: "Too many attempts — rate limited",
            content: { "application/json": { schema: errorResponse } },
          },
        },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["Authentication"],
        summary: "End the current session",
        responses: {
          "200": {
            description: "Logged out",
            content: {
              "application/json": {
                schema: ok({
                  type: "object",
                  properties: { loggedOut: { type: "boolean" } },
                }),
              },
            },
          },
          "401": { $ref: "#/components/responses/Unauthenticated" },
        },
      },
    },
    "/api/auth/session": {
      get: {
        tags: ["Authentication"],
        summary: "Get the current authenticated user",
        responses: {
          "200": {
            description: "Current user",
            content: { "application/json": { schema: ok(sessionUser) } },
          },
          "401": { $ref: "#/components/responses/Unauthenticated" },
        },
      },
    },
    "/api/auth/change-password": {
      post: {
        tags: ["Authentication"],
        summary: "Change your password (invalidates the current session)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["currentPassword", "newPassword"],
                properties: {
                  currentPassword: { type: "string" },
                  newPassword: {
                    type: "string",
                    minLength: 10,
                    description: "At least 10 characters",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Password changed; re-authentication required",
            content: {
              "application/json": {
                schema: ok({
                  type: "object",
                  properties: {
                    passwordChanged: { type: "boolean" },
                    reauthenticationRequired: { type: "boolean" },
                  },
                }),
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": {
            description: "Current password incorrect / not authenticated",
            content: { "application/json": { schema: errorResponse } },
          },
        },
      },
    },
    "/api/staff": {
      post: {
        tags: ["Staff"],
        summary: "Register a new staff member and provision their login",
        description:
          "Requires the `staff:create` permission (Admin HR or Superadmin). " +
          "Only a Superadmin may grant the `superadmin` access level.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: [
                  "fullName",
                  "phone",
                  "regionId",
                  "roleId",
                  "password",
                  "consentGiven",
                ],
                properties: {
                  fullName: { type: "string", example: "Abebe Kebede" },
                  phone: { type: "string", example: "+251911223344" },
                  email: {
                    type: "string",
                    format: "email",
                    example: "abebe@evasue.org.et",
                  },
                  regionId: {
                    type: "string",
                    description: "A regions._id (see GET /api/regions)",
                  },
                  roleId: {
                    type: "string",
                    description: "A roles._id (see GET /api/roles)",
                  },
                  department: { type: "string", example: "Youth Media Unit" },
                  password: { type: "string", minLength: 10 },
                  accessLevel: {
                    type: "string",
                    enum: ["superadmin", "admin_hr", "staff", "verifier"],
                    default: "staff",
                  },
                  employmentStatus: {
                    type: "string",
                    enum: ["active", "on_leave", "exited"],
                    default: "active",
                  },
                  photoUrl: { type: "string", format: "uri" },
                  joinDate: { type: "string", format: "date" },
                  consentGiven: {
                    type: "boolean",
                    enum: [true],
                    description: "Must be true — consent to store personal data",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Staff account created",
            content: {
              "application/json": {
                schema: ok({
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    fullName: { type: "string" },
                    phone: { type: "string" },
                    email: { type: ["string", "null"] },
                    regionId: { type: "string" },
                    roleId: { type: "string" },
                    accessLevel: { type: "string" },
                    employmentStatus: { type: "string" },
                  },
                }),
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/Unauthenticated" },
          "403": { $ref: "#/components/responses/Forbidden" },
          "409": {
            description: "Phone or email already registered",
            content: { "application/json": { schema: errorResponse } },
          },
        },
      },
    },
    "/api/regions": {
      get: {
        tags: ["Catalog"],
        summary: "List the 10 regions",
        responses: {
          "200": {
            description: "Regions",
            content: {
              "application/json": {
                schema: ok({
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      name: { type: "string" },
                      code: { type: "string" },
                    },
                  },
                }),
              },
            },
          },
          "401": { $ref: "#/components/responses/Unauthenticated" },
        },
      },
      post: {
        tags: ["Catalog"],
        summary: "Add a region (Superadmin)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "code"],
                properties: {
                  name: { type: "string", example: "New Region" },
                  code: { type: "string", example: "NR" },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Created" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/Unauthenticated" },
          "403": { $ref: "#/components/responses/Forbidden" },
          "409": { description: "Duplicate name or code" },
        },
      },
    },
    "/api/roles": {
      get: {
        tags: ["Catalog"],
        summary: "List job roles",
        parameters: [
          {
            name: "includeInactive",
            in: "query",
            schema: { type: "boolean" },
            description: "Include retired roles",
          },
        ],
        responses: {
          "200": {
            description: "Roles",
            content: {
              "application/json": {
                schema: ok({
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      name: { type: "string" },
                      category: { type: "string" },
                      isActive: { type: "boolean" },
                    },
                  },
                }),
              },
            },
          },
          "401": { $ref: "#/components/responses/Unauthenticated" },
        },
      },
      post: {
        tags: ["Catalog"],
        summary: "Add a role to the catalog (Superadmin)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "category"],
                properties: {
                  name: { type: "string", example: "Prayer Coordinator" },
                  category: { type: "string", example: "Campus & Ministry" },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Created" },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/Unauthenticated" },
          "403": { $ref: "#/components/responses/Forbidden" },
          "409": { description: "Duplicate role name" },
        },
      },
    },
  },
} as const;
