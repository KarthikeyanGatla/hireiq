import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { scanGmailInbox } from '@/lib/gmail';
import { extractJobData } from '@/lib/extractor';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.accessToken) {
      return NextResponse.json({ error: 'Unauthorized. Please connect Gmail.' }, { status: 401 });
    }

    const accessToken = session.accessToken as string;
    
    // Scan last 7 days of emails
    const emails = await scanGmailInbox(accessToken, 7);
    
    if (emails.length === 0) {
      return NextResponse.json({ applications: [], scannedCount: 0, detectedCount: 0 });
    }

    // Extract job application data using AI
    const applications = await extractJobData(emails);

    return NextResponse.json({
      applications: Array.isArray(applications) ? applications : [],
      scannedCount: emails.length,
      detectedCount: Array.isArray(applications) ? applications.length : 0,
    });
  } catch (error) {
    console.error('Scan API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
