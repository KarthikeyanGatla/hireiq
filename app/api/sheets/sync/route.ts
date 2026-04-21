import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { createNewSheet, syncApplicationsToSheet } from '@/lib/sheets';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.accessToken) {
      return NextResponse.json({ error: 'Unauthorized. Please connect Gmail.' }, { status: 401 });
    }

    const accessToken = session.accessToken as string;
    const body = await req.json();
    const { applications = [], spreadsheetId: providedSpreadsheetId } = body;

    let spreadsheetId = providedSpreadsheetId;
    let spreadsheetUrl = '';

    if (!spreadsheetId) {
      const newSheet = await createNewSheet(accessToken);
      spreadsheetId = newSheet.spreadsheetId;
      spreadsheetUrl = newSheet.spreadsheetUrl || '';
    } else {
       spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
    }

    let rowsWritten = 0;
    if (applications && applications.length > 0) {
      rowsWritten = await syncApplicationsToSheet(accessToken, spreadsheetId, applications);
    }

    return NextResponse.json({
      success: true,
      spreadsheetId,
      spreadsheetUrl,
      rowsWritten
    });

  } catch (error) {
    console.error('Sheets Sync API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
