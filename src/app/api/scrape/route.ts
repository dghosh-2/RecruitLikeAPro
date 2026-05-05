import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { scrapeCompanyCareers } from '@/lib/scraper';

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { companyId } = await request.json();
  if (!companyId) {
    return NextResponse.json({ error: 'Company ID required' }, { status: 400 });
  }

  const { data: user } = await supabaseAdmin
    .from('users')
    .select('id, job_type_preference')
    .eq('email', session.user.email)
    .single();

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const { data: company } = await supabaseAdmin
    .from('companies')
    .select('*')
    .eq('id', companyId)
    .eq('user_id', user.id)
    .single();

  if (!company) {
    return NextResponse.json({ error: 'Company not found' }, { status: 404 });
  }

  try {
    const result = await scrapeCompanyCareers(company.careers_url);

    const { data: existingJobs } = await supabaseAdmin
      .from('jobs')
      .select('title, url')
      .eq('company_id', companyId);

    const existingJobSet = new Set(
      (existingJobs || []).map(j => `${j.title}|${j.url}`)
    );

    const newJobs = result.jobs.filter(
      job => !existingJobSet.has(`${job.title}|${job.url}`)
    );

    let insertedCount = 0;
    let skippedCount = 0;

    for (const job of newJobs) {
      if (user.job_type_preference !== 'both' && job.type !== 'unknown') {
        if (user.job_type_preference === 'fulltime' && job.type === 'intern') {
          skippedCount++;
          continue;
        }
        if (user.job_type_preference === 'intern' && job.type === 'fulltime') {
          skippedCount++;
          continue;
        }
      }

      await supabaseAdmin.from('jobs').insert({
        company_id: companyId,
        title: job.title,
        url: job.url,
        job_type: job.type,
        is_new: true,
      });
      insertedCount++;
    }

    await supabaseAdmin
      .from('companies')
      .update({ last_scanned_at: new Date().toISOString() })
      .eq('id', companyId);

    return NextResponse.json({
      success: true,
      totalFound: result.jobs.length,
      newJobs: insertedCount,
      skipped: skippedCount,
      pagesScraped: result.pagesScraped,
      errors: result.errors,
    });
  } catch (error) {
    console.error('Scrape error:', error);
    return NextResponse.json(
      { error: 'Scraping failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
