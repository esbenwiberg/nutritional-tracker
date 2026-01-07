import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { HealthCheckResponse } from '../types/index.js';

export async function healthCheck(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  context.log('Health check function processed a request.');

  const response: HealthCheckResponse = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      database: 'not_checked', // Will be implemented when database service is added
      storage: 'not_checked',  // Will be implemented when storage service is added
    },
  };

  return {
    status: 200,
    jsonBody: response,
    headers: {
      'Content-Type': 'application/json',
    },
  };
}

app.http('healthCheck', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'health',
  handler: healthCheck,
});
