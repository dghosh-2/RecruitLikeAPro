import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import {
  createSpreadsheet,
  ensureIndustryTab,
  syncJobToSheet,
  syncCompanyToSheet,
  updateSheetRow,
  readSheetData,
} from '@/lib/sheets';

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email || !session.accessToken || !session.refreshToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { action, ...params } = await request.json();

  const { data: user } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('email', session.user.email)
    .single();

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  try {
    switch (action) {
      case 'create': {
        const spreadsheetId = await createSpreadsheet(
          session.accessToken,
          session.refreshToken,
          'Job Tracker'
        );
        
        await supabaseAdmin
          .from('users')
          .update({ spreadsheet_id: spreadsheetId })
          .eq('id', user.id);
        
        return NextResponse.json({ spreadsheetId });
      }

      case 'ensureTab': {
        const { industryId } = params;
        const { data: industry } = await supabaseAdmin
          .from('industries')
          .select('*')
          .eq('id', industryId)
          .single();
        
        if (!industry || !user.spreadsheet_id) {
          return NextResponse.json({ error: 'Industry or spreadsheet not found' }, { status: 404 });
        }
        
        const tabId = await ensureIndustryTab(
          session.accessToken,
          session.refreshToken,
          user.spreadsheet_id,
          industry.name
        );
        
        await supabaseAdmin
          .from('industries')
          .update({ sheet_tab_id: tabId })
          .eq('id', industryId);
        
        return NextResponse.json({ tabId });
      }

      case 'syncJob': {
        const { jobId } = params;
        const { data: job } = await supabaseAdmin
          .from('jobs')
          .select('*, company:companies(*)')
          .eq('id', jobId)
          .single();
        
        if (!job || !job.company || !user.spreadsheet_id) {
          return NextResponse.json({ error: 'Job or spreadsheet not found' }, { status: 404 });
        }
        
        const { data: industry } = await supabaseAdmin
          .from('industries')
          .select('name')
          .eq('id', job.company.industry_id)
          .single();
        
        const industryName = industry?.name || 'Overview';
        
        const rowIndex = await syncJobToSheet(
          session.accessToken,
          session.refreshToken,
          user.spreadsheet_id,
          industryName,
          job
        );
        
        await supabaseAdmin
          .from('jobs')
          .update({ sheet_row_index: rowIndex, is_selected: true })
          .eq('id', jobId);
        
        return NextResponse.json({ rowIndex });
      }

      case 'syncCompany': {
        const { companyId } = params;
        const { data: company } = await supabaseAdmin
          .from('companies')
          .select('*, industry:industries(name)')
          .eq('id', companyId)
          .single();
        
        if (!company || !user.spreadsheet_id) {
          return NextResponse.json({ error: 'Company or spreadsheet not found' }, { status: 404 });
        }
        
        const industryName = company.industry?.name || 'Overview';
        
        await ensureIndustryTab(
          session.accessToken,
          session.refreshToken,
          user.spreadsheet_id,
          industryName
        );
        
        const rowIndex = await syncCompanyToSheet(
          session.accessToken,
          session.refreshToken,
          user.spreadsheet_id,
          industryName,
          company
        );
        
        return NextResponse.json({ rowIndex });
      }

      case 'updateJob': {
        const { jobId, updates } = params;
        const { data: job } = await supabaseAdmin
          .from('jobs')
          .select('*, company:companies(*, industry:industries(name))')
          .eq('id', jobId)
          .single();
        
        if (!job || !job.sheet_row_index || !user.spreadsheet_id) {
          return NextResponse.json({ error: 'Job not synced to sheet' }, { status: 404 });
        }
        
        const industryName = job.company?.industry?.name || 'Overview';
        
        await updateSheetRow(
          session.accessToken,
          session.refreshToken,
          user.spreadsheet_id,
          industryName,
          job.sheet_row_index,
          {
            applicationStatus: updates.application_status,
            interviewStatus: updates.interview_status,
            notes: updates.notes,
          }
        );
        
        await supabaseAdmin
          .from('jobs')
          .update(updates)
          .eq('id', jobId);
        
        return NextResponse.json({ success: true });
      }

      case 'pullFromSheet': {
        const { industryId } = params;
        const { data: industry } = await supabaseAdmin
          .from('industries')
          .select('name')
          .eq('id', industryId)
          .single();
        
        if (!industry || !user.spreadsheet_id) {
          return NextResponse.json({ error: 'Industry or spreadsheet not found' }, { status: 404 });
        }
        
        const sheetData = await readSheetData(
          session.accessToken,
          session.refreshToken,
          user.spreadsheet_id,
          industry.name
        );
        
        for (const row of sheetData) {
          if (!row.company) continue;
          
          const { data: jobs } = await supabaseAdmin
            .from('jobs')
            .select('id, company:companies(name)')
            .eq('sheet_row_index', row.rowIndex);
          
          type JobWithCompany = { id: string; company: { name: string } | null };
          const matchingJob = (jobs as JobWithCompany[] | null)?.find(
            j => j.company?.name === row.company
          );
          
          if (matchingJob) {
            await supabaseAdmin
              .from('jobs')
              .update({
                application_status: row.applicationStatus || 'not_applied',
                interview_status: row.interviewStatus || null,
                notes: row.notes || null,
                updated_at: new Date().toISOString(),
              })
              .eq('id', matchingJob.id);
          }
        }
        
        return NextResponse.json({ success: true, rowsProcessed: sheetData.length });
      }

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Sheets sync error:', error);
    return NextResponse.json(
      { error: 'Sync failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
