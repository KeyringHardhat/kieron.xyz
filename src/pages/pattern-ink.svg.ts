import type { APIRoute } from 'astro';
import { patternSvg } from '../lib/pattern';

export const GET: APIRoute = () =>
  new Response(patternSvg('ink'), { headers: { 'Content-Type': 'image/svg+xml' } });
