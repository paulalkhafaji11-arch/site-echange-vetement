API Documentation
-----------------

The project includes a minimal OpenAPI spec at `src/docs/openapi.yaml` describing core endpoints for V1 (auth, items, exchanges, reviews).

To view the spec locally with Swagger UI:

1. Install `swagger-ui-express`:

```bash
npm install swagger-ui-express yamljs
```

2. Mount it in `src/app.js` (example):

```js
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const openapi = YAML.load('./src/docs/openapi.yaml');
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));
```

3. Start the app and open `http://localhost:3000/docs`.

Notes
- The spec is intentionally minimal; update schemas and paths as the API evolves.
- For production, protect the `/docs` route or generate a static API site.
