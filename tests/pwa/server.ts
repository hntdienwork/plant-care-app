import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, resolve } from 'node:path';
import { headerRulesFor, rewriteFor, type VercelRoutes } from '../../tools/pwa/vercel-routes.ts';

const ROOT = resolve(import.meta.dirname, '../..');
const vercel = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')) as VercelRoutes;

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

export type BuildName = 'release' | 'next' | 'next-schema';
const buildDir = (name: BuildName) =>
  name === 'release' ? join(ROOT, 'dist') : join(process.env['PWA_BUILDS']!, name);

export interface Reply {
  status?: number;
  type?: string;
  body?: string;
  headers?: Record<string, string>;
}

/**
 * Server tĩnh theo cách của Vercel: có file thì trả file, không thì xét `rewrites`, còn lại là 404; `headers` theo
 * đường dẫn. Mỗi test một cổng nên mỗi test một origin, SW và dữ liệu không lẫn nhau.
 */
export class StaticServer {
  /** Mọi đường dẫn đã được xin. */
  readonly requests: string[] = [];
  /** Thay câu trả lời của một request, để giả sự cố. Trả null thì xử lý bình thường. */
  override: (path: string, request: IncomingMessage) => Reply | null = () => null;
  /** Ghi đè header của mọi câu trả lời. */
  extraHeaders: Record<string, string> = {};
  private build: BuildName = 'release';
  private server: Server | null = null;
  private port = 0;

  get url() {
    return `http://localhost:${this.port}`;
  }

  /** "Deploy" một bản build khác trên cùng địa chỉ. */
  deploy(build: BuildName) {
    this.build = build;
  }

  async start() {
    const server = createServer((request, response) => {
      const path = decodeURIComponent(new URL(request.url!, this.url).pathname);
      this.requests.push(path);
      const reply = this.override(path, request) ?? this.reply(path);
      const headers = {
        'Content-Type': reply.type ?? 'text/plain',
        ...reply.headers,
        ...this.extraHeaders,
      };
      response.writeHead(reply.status ?? 200, headers).end(reply.body);
    });
    await new Promise<void>((done, fail) => {
      server.once('error', fail);
      server.listen(this.port, 'localhost', done);
    });
    this.port = (server.address() as AddressInfo).port;
    this.server = server;
  }

  async stop() {
    const { server } = this;
    if (!server) return;
    this.server = null;
    await new Promise((done) => {
      server.close(done);
      server.closeAllConnections();
    });
  }

  private reply(
    path: string,
  ): { status?: number; type?: string; body?: Buffer | string } & Pick<Reply, 'headers'> {
    const headers = Object.fromEntries(
      headerRulesFor(vercel, path).flatMap((rule) => rule.headers.map((h) => [h.key, h.value])),
    );
    const file = [path, rewriteFor(vercel, path)]
      .filter((candidate) => candidate !== null)
      .map((candidate) => join(buildDir(this.build), candidate))
      .find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
    if (file === undefined) return { status: 404, body: 'NOT_FOUND', headers };
    return { type: TYPES[extname(file)]!, body: readFileSync(file), headers };
  }
}
