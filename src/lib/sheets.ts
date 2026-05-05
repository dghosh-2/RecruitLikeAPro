import { google, sheets_v4 } from 'googleapis';
import { supabaseAdmin, Job, Industry, Company } from './supabase';

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
];

export function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.NEXTAUTH_URL}/api/auth/callback/google`
  );
}

export async function createSpreadsheet(
  accessToken: string,
  refreshToken: string,
  title: string = 'Job Tracker'
): Promise<string> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  const sheets = google.sheets({ version: 'v4', auth: oauth2Client });

  const response = await sheets.spreadsheets.create({
    requestBody: {
      properties: { title },
      sheets: [
        {
          properties: {
            title: 'Overview',
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    },
  });

  const spreadsheetId = response.data.spreadsheetId!;

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: 'Overview!A1:G1',
    valueInputOption: 'RAW',
    requestBody: {
      values: [['Company', 'Role', 'URL', 'Type', 'Application Status', 'Interview Status', 'Notes']],
    },
  });

  return spreadsheetId;
}

export async function ensureIndustryTab(
  accessToken: string,
  refreshToken: string,
  spreadsheetId: string,
  industryName: string
): Promise<number> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  const sheets = google.sheets({ version: 'v4', auth: oauth2Client });

  const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
  const existingSheet = spreadsheet.data.sheets?.find(
    s => s.properties?.title === industryName
  );

  if (existingSheet) {
    return existingSheet.properties?.sheetId || 0;
  }

  const response = await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        {
          addSheet: {
            properties: {
              title: industryName,
              gridProperties: { frozenRowCount: 1 },
            },
          },
        },
      ],
    },
  });

  const newSheetId = response.data.replies?.[0]?.addSheet?.properties?.sheetId || 0;

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${industryName}'!A1:G1`,
    valueInputOption: 'RAW',
    requestBody: {
      values: [['Company', 'Role', 'URL', 'Type', 'Application Status', 'Interview Status', 'Notes']],
    },
  });

  return newSheetId;
}

export async function syncJobToSheet(
  accessToken: string,
  refreshToken: string,
  spreadsheetId: string,
  industryName: string,
  job: Job & { company: Company }
): Promise<number> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  const sheets = google.sheets({ version: 'v4', auth: oauth2Client });

  const existingData = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${industryName}'!A:G`,
  });

  const rows = existingData.data.values || [];
  const nextRow = rows.length + 1;

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${industryName}'!A${nextRow}:G${nextRow}`,
    valueInputOption: 'RAW',
    requestBody: {
      values: [[
        job.company.name,
        job.title,
        job.url || '',
        job.job_type,
        job.application_status,
        job.interview_status || '',
        job.notes || '',
      ]],
    },
  });

  return nextRow;
}

export async function syncCompanyToSheet(
  accessToken: string,
  refreshToken: string,
  spreadsheetId: string,
  industryName: string,
  company: Company
): Promise<number> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  const sheets = google.sheets({ version: 'v4', auth: oauth2Client });

  const existingData = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${industryName}'!A:G`,
  });

  const rows = existingData.data.values || [];
  const nextRow = rows.length + 1;

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${industryName}'!A${nextRow}:G${nextRow}`,
    valueInputOption: 'RAW',
    requestBody: {
      values: [[company.name, '', '', '', 'not_applied', '', '']],
    },
  });

  return nextRow;
}

export async function updateSheetRow(
  accessToken: string,
  refreshToken: string,
  spreadsheetId: string,
  industryName: string,
  rowIndex: number,
  data: {
    company?: string;
    role?: string;
    url?: string;
    type?: string;
    applicationStatus?: string;
    interviewStatus?: string;
    notes?: string;
  }
): Promise<void> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  const sheets = google.sheets({ version: 'v4', auth: oauth2Client });

  const currentData = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${industryName}'!A${rowIndex}:G${rowIndex}`,
  });

  const currentRow = currentData.data.values?.[0] || ['', '', '', '', '', '', ''];
  const newRow = [
    data.company ?? currentRow[0],
    data.role ?? currentRow[1],
    data.url ?? currentRow[2],
    data.type ?? currentRow[3],
    data.applicationStatus ?? currentRow[4],
    data.interviewStatus ?? currentRow[5],
    data.notes ?? currentRow[6],
  ];

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${industryName}'!A${rowIndex}:G${rowIndex}`,
    valueInputOption: 'RAW',
    requestBody: { values: [newRow] },
  });
}

export async function readSheetData(
  accessToken: string,
  refreshToken: string,
  spreadsheetId: string,
  industryName: string
): Promise<Array<{
  rowIndex: number;
  company: string;
  role: string;
  url: string;
  type: string;
  applicationStatus: string;
  interviewStatus: string;
  notes: string;
}>> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  const sheets = google.sheets({ version: 'v4', auth: oauth2Client });

  const data = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${industryName}'!A:G`,
  });

  const rows = data.data.values || [];
  
  return rows.slice(1).map((row, index) => ({
    rowIndex: index + 2,
    company: row[0] || '',
    role: row[1] || '',
    url: row[2] || '',
    type: row[3] || '',
    applicationStatus: row[4] || '',
    interviewStatus: row[5] || '',
    notes: row[6] || '',
  }));
}
