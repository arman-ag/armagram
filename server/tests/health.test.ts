import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Health', () => {
  it('returns ok status', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  it('allows configured CORS origins', async () => {
    const response = await request(app).get('/api/v1/health').set('Origin', 'http://localhost:3000');
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  it('allows localhost dev origins on any port outside production', async () => {
    const response = await request(app).get('/api/v1/health').set('Origin', 'http://localhost:3002');
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3002');
  });

  it('does not allow unknown remote origins', async () => {
    const response = await request(app).get('/api/v1/health').set('Origin', 'https://evil.example.com');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers CORS preflight requests for the dev origin', async () => {
    const response = await request(app)
      .options('/api/v1/ai/chat')
      .set('Origin', 'http://localhost:3002')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3002');
    expect(response.headers['access-control-allow-headers']).toContain('authorization');
  });
});
