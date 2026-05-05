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
  const companyId = searchParams.get('companyId');
  const industryId = searchParams.get('industryId');
  const isNew = searchParams.get('isNew');

  let query = supabaseAdmin
    .from('jobs')
    .select('*, company:companies!inner(*, industry:industries(name))')
    .eq('company.user_id', user.id)
    .order('first_seen_at', { ascending: false });

  if (companyId) {
    query = query.eq('company_id', companyId);
  }

  if (industryId) {
    query = query.eq('company.industry_id', industryId);
  }

  if (isNew === 'true') {
    query = query.eq('is_new', true);
  }

  const { data: jobs, error } = await query;

  if (error) {
    console.error('Jobs fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }

  return NextResponse.json(jobs);
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id, ...updates } = await request.json();

  if (!id) {
    return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
  }

  const allowedFields = [
    'is_new',
    'is_selected',
    'application_status',
    'interview_status',
    'notes',
  ];
  const filteredUpdates: Record<string, unknown> = {};

  for (const field of allowedFields) {
    if (field in updates) {
      filteredUpdates[field] = updates[field];
    }
  }

  filteredUpdates.updated_at = new Date().toISOString();

  const { data: job, error } = await supabaseAdmin
    .from('jobs')
    .update(filteredUpdates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: 'Failed to update job' }, { status: 500 });
  }

  return NextResponse.json(job);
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
    .from('jobs')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: 'Failed to delete job' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
