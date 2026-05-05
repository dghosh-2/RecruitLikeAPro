import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: user } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('email', session.user.email)
    .single();

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const industryId = searchParams.get('industryId');

  let query = supabaseAdmin
    .from('companies')
    .select('*, industry:industries(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (industryId) {
    query = query.eq('industry_id', industryId);
  }

  const { data: companies, error } = await query;

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch companies' }, { status: 500 });
  }

  return NextResponse.json(companies);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { name, careers_url, industry_id } = await request.json();

  if (!name || !careers_url) {
    return NextResponse.json({ error: 'Name and careers URL required' }, { status: 400 });
  }

  const { data: user } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('email', session.user.email)
    .single();

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const { data: company, error } = await supabaseAdmin
    .from('companies')
    .insert({
      user_id: user.id,
      name,
      careers_url,
      industry_id: industry_id || null,
    })
    .select('*, industry:industries(name)')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Failed to create company' }, { status: 500 });
  }

  return NextResponse.json(company);
}

export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'ID required' }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from('companies')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: 'Failed to delete company' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
