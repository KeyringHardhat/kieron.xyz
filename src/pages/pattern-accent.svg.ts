import type { APIRoute } from 'astro';
import { patternSvg } from '../lib/pattern';

export const GET: APIRoute = () =>
  new Response(patternSvg('accent'), { headers: { 'Content-Type': 'image/svg+xml' } });
