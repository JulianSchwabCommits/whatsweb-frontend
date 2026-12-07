// Same-origin API: hand /api/* (including the WebSocket) to the whatsweb-backend Worker.
interface Context {
  request: Request;
  env: { BACKEND: { fetch(request: Request): Promise<Response> } };
}

export const onRequest = ({ request, env }: Context) => env.BACKEND.fetch(request);
