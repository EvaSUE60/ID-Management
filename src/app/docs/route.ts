/**
 * Swagger UI for manual endpoint testing, served at /docs.
 *
 * The UI assets load from a CDN; the spec is local (`/api/openapi`). The
 * request interceptor forces same-origin credentials so that after you call
 * `POST /api/auth/login` here, the session cookie rides along on every
 * subsequent "Try it out" request.
 */

const SWAGGER_VERSION = "5.17.14";

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>EvaSUE ID Management — API Docs</title>
    <link
      rel="stylesheet"
      href="https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui.css"
    />
    <style>
      body { margin: 0; background: #fafafa; }
    </style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui-bundle.js" crossorigin></script>
    <script>
      window.addEventListener("load", function () {
        window.ui = SwaggerUIBundle({
          url: "/api/openapi",
          dom_id: "#swagger-ui",
          deepLinking: true,
          persistAuthorization: true,
          requestInterceptor: function (req) {
            // Send the httpOnly session cookie on same-origin requests.
            req.credentials = "include";
            return req;
          },
        });
      });
    </script>
  </body>
</html>`;

export function GET() {
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
