import { NextResponse } from "next/server";
import { openApiDocument } from "@/src/lib/openapi";

/** Serves the OpenAPI spec consumed by Swagger UI at /docs. */
export function GET() {
  return NextResponse.json(openApiDocument);
}
