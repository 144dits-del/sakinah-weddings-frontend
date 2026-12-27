// Owner-only invitation storage and publication. Guests read through the
// sakinah_published_invitation database function, never through this endpoint.
// Every write validates the Supabase user and preserves existing checkout invitations.

import { createClient } from 'npm:@supabase/supabase-js@2';
import { publicWedding, reservedSlugs } from '../_shared/publication.ts';
const origin = Deno.env.get('SAKINAH_APP_ORIGIN');
const validSlug = (s: unknown): s is string => typeof s === 'string' && s.length >= 3 && s.length <= 63 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const validWedding = (v: unknown, slug: string): boolean => {
  if (!object(v) || v.subdomain !== slug || JSON.stringify(v).length > 65536) return false;
  for (const key of ['groom', 'bride', 'akad', 'resepsi']) if (!object(v[key])) return false;
  for (const key of ['groom', 'bride']) for (const field of ['fullName', 'nickname', 'father', 'mother'])
    if (typeof (v[key] as Record<string, unknown>)[field] !== 'string' || ((v[key] as Record<string, string>)[field]).length > 500) return false;
  for (const key of ['akad', 'resepsi']) for (const field of ['date', 'start', 'end', 'venue'])
    if (typeof (v[key] as Record<string, unknown>)[field] !== 'string' || ((v[key] as Record<string, string>)[field]).length > 500) return false;
  return typeof v.religion === 'string' && v.religion.length <= 500 && typeof v.timezone === 'string' && v.timezone.length <= 100;
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const publicKey = Deno.env.get('SUPABASE_ANON_KEY')!;
const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
const cors = { 'Access-Control-Allow-Origin': origin || '', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS', Vary: 'Origin' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (!origin || req.headers.get('origin') !== origin) return reply({ error: 'Origin not allowed' }, 403);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (!['GET', 'POST', 'PATCH'].includes(req.method)) return reply({ error: 'Method not allowed' }, 405);

  const path = new URL(req.url).pathname.split('/').filter(Boolean);
  const root = path.indexOf('sakinah-invitations');
  const parts = root < 0 ? [] : path.slice(root + 1);
  if (parts[0] !== 'invitations' || parts.length > 3) return reply({ error: 'Not found' }, 404);
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return reply({ error: 'Authentication required' }, 401);
  const scoped = createClient(supabaseUrl, publicKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user }, error: authError } = await scoped.auth.getUser(token);
  if (authError || !user || user.is_anonymous) return reply({ error: 'Authentication required' }, 401);
  if (req.method === 'GET' && parts.length === 1) {
    const { data, error } = await scoped.from('sakinah_invitations').select('id,owner_id,slug,wedding_data,published_at,created_at').order('created_at', { ascending: false }).limit(50);
    return error ? reply({ error: 'Read unavailable' }, 503) : reply({ invitations: data });
  }
  const slug = parts[1];
  if (parts.length > 1 && !validSlug(slug)) return reply({ error: 'Invalid slug' }, 400);
  if (parts.length === 3) {
    if (req.method !== 'POST' || !['publish', 'unpublish'].includes(parts[2])) return reply({ error: 'Not found' }, 404);
    let published: { published_at: string | null; published_data: unknown } = { published_at: null, published_data: null };
    if (parts[2] === 'publish') {
      if (reservedSlugs.has(slug)) return reply({ error: 'Alamat ini dipakai oleh aplikasi dan tidak bisa dipublikasikan.' }, 409);
      const { data: draft, error } = await admin.from('sakinah_invitations').select('wedding_data').eq('slug', slug).eq('owner_id', user.id).maybeSingle();
      if (error) return reply({ error: 'Read unavailable' }, 503);
      if (!draft) return reply({ error: 'Not found' }, 404);
      const copy = publicWedding(draft.wedding_data, slug);
      if (!copy) return reply({ error: 'Lengkapi nama kedua mempelai sebelum publikasi.' }, 400);
      published = { published_at: new Date().toISOString(), published_data: copy };
    }
    const { data, error } = await admin.from('sakinah_invitations').update(published).eq('slug', slug).eq('owner_id', user.id)
      .select('id,owner_id,slug,wedding_data,published_at,published_data,created_at').maybeSingle();
    return error ? reply({ error: 'Unable to change publication' }, 503) : data ? reply({ invitation: data }) : reply({ error: 'Not found' }, 404);
  }
  if (req.method === 'GET' && slug) {
    const { data, error } = await scoped.from('sakinah_invitations').select('id,owner_id,slug,wedding_data,published_at,published_data,created_at').eq('slug', slug).eq('owner_id', user.id).maybeSingle();
    return error ? reply({ error: 'Read unavailable' }, 503) : data ? reply({ invitation: data }) : reply({ error: 'Not found' }, 404);
  }
  if ((req.method === 'POST' && parts.length === 1) || (req.method === 'PATCH' && slug)) {
    let body: unknown;
    try {
      const text = await req.text();
      if (new TextEncoder().encode(text).length > 65536) return reply({ error: 'Payload too large' }, 413);
      body = JSON.parse(text);
    } catch { return reply({ error: 'Invalid JSON' }, 400); }
    if (!object(body) || Object.keys(body).length !== (slug ? 1 : 2) ||
      (!slug && !validSlug(body.slug)) || !('wedding_data' in body) ||
      !validWedding(body.wedding_data, slug || body.slug as string)) return reply({ error: 'Invalid invitation data' }, 400);
    const target = slug || body.slug as string;
    if (req.method === 'POST') {
      if (reservedSlugs.has(target)) return reply({ error: 'Alamat ini dipakai oleh aplikasi. Pilih nama lain di Pengaturan Umum.' }, 409);
      // A checkout invitation already owns its ID. Never overwrite or delete it here.
      const { data: existing, error } = await admin.from('sakinah_invitations').select('id').eq('slug', target).maybeSingle();
      if (error) return reply({ error: 'Storage unavailable' }, 503);
      if (existing) return reply({ error: 'Slug already exists; contact support to migrate an existing invitation' }, 409);
    }
    const query = req.method === 'POST'
      ? admin.from('sakinah_invitations').insert({ owner_id: user.id, slug: target, wedding_data: body.wedding_data })
      : admin.from('sakinah_invitations').update({ wedding_data: body.wedding_data }).eq('slug', target).eq('owner_id', user.id);
    const { data, error } = await query.select('id,owner_id,slug,wedding_data,published_at,created_at').single();
    return error || !data ? reply({ error: 'Unable to save invitation' }, 409) : reply({ invitation: data }, req.method === 'POST' ? 201 : 200);
  }
  return reply({ error: 'Not found' }, 404);
});