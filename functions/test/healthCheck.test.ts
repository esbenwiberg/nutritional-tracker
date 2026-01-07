import { HttpRequest, InvocationContext } from '@azure/functions';
import { healthCheck } from '../src/functions/healthCheck';

describe('healthCheck function', () => {
  let mockContext: InvocationContext;
  let mockRequest: HttpRequest;

  beforeEach(() => {
    mockContext = {
      log: jest.fn(),
      trace: jest.fn(),
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    } as unknown as InvocationContext;

    mockRequest = {
      method: 'GET',
      url: 'http://localhost:7071/api/health',
      headers: new Headers(),
      query: new URLSearchParams(),
      params: {},
    } as unknown as HttpRequest;
  });

  it('should return a healthy status', async () => {
    const response = await healthCheck(mockRequest, mockContext);

    expect(response.status).toBe(200);
    expect(response.jsonBody).toBeDefined();
    expect((response.jsonBody as { status: string }).status).toBe('healthy');
  });

  it('should include a timestamp', async () => {
    const response = await healthCheck(mockRequest, mockContext);
    const body = response.jsonBody as { timestamp: string };

    expect(body.timestamp).toBeDefined();
    expect(new Date(body.timestamp)).toBeInstanceOf(Date);
  });

  it('should include version information', async () => {
    const response = await healthCheck(mockRequest, mockContext);
    const body = response.jsonBody as { version: string };

    expect(body.version).toBe('1.0.0');
  });

  it('should include services status', async () => {
    const response = await healthCheck(mockRequest, mockContext);
    const body = response.jsonBody as { services: { database: string; storage: string } };

    expect(body.services).toBeDefined();
    expect(body.services.database).toBeDefined();
    expect(body.services.storage).toBeDefined();
  });

  it('should log the request', async () => {
    await healthCheck(mockRequest, mockContext);

    expect(mockContext.log).toHaveBeenCalledWith(
      'Health check function processed a request.'
    );
  });

  it('should return JSON content type', async () => {
    const response = await healthCheck(mockRequest, mockContext);

    expect(response.headers).toBeDefined();
    const headers = response.headers as Record<string, string>;
    expect(headers['Content-Type']).toBe('application/json');
  });
});
