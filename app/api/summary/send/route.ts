import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getAllSheetData } from '@/lib/sheets';
import nodemailer from 'nodemailer';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.accessToken) {
      return NextResponse.json({ error: 'Unauthorized. Please connect Gmail.' }, { status: 401 });
    }

    const body = await req.json();
    const { spreadsheetId, recipientEmail } = body;

    if (!spreadsheetId || !recipientEmail) {
      return NextResponse.json({ error: 'Missing spreadsheetId or recipientEmail' }, { status: 400 });
    }

    const data = await getAllSheetData(session.accessToken as string, spreadsheetId);
    
    const now = new Date();
    const msInDay = 24 * 60 * 60 * 1000;
    
    // Categorize data
    const newToday = data.filter((row: any) => {
      if (!row.last_updated) return false;
      const lastUpdated = new Date(row.last_updated);
      return (now.getTime() - lastUpdated.getTime()) < msInDay && row.application_status === 'Applied';
    });

    const pendingOlder = data.filter((row: any) => {
      if (!row.last_updated) return false;
      const lastUpdated = new Date(row.last_updated);
      return (now.getTime() - lastUpdated.getTime()) > (7 * msInDay) && 
             (row.application_status === 'Applied' || row.application_status === 'Interview');
    });

    const updates = data.filter((row: any) => {
       if (!row.last_updated) return false;
       const lastUpdated = new Date(row.last_updated);
       return (now.getTime() - lastUpdated.getTime()) < msInDay && row.application_status !== 'Applied';
    });

    // Generate HTML
    const htmlContent = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #2563eb; color: white; padding: 24px; border-radius: 8px; text-align: center;">
          <h1 style="margin: 0 0 8px 0; font-size: 24px;">HireIQ</h1>
          <p style="margin: 0; color: #dbeafe;">Daily Summary: ${now.toLocaleDateString()}</p>
        </div>
        
        <div style="padding: 24px;">
          <h2 style="font-size: 18px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 16px;">New Applications Today (${newToday.length})</h2>
          <table style="width: 100%; text-align: left; font-size: 14px; border-collapse: collapse;">
            <tbody>
              ${newToday.map((row: any) => `
                <tr style="border-bottom: 1px solid #f3f4f6;">
                  <td style="padding: 8px 0; font-weight: 500;">${row.job_role}</td>
                  <td style="padding: 8px 0;">${row.company_name}</td>
                </tr>
              `).join('')}
              ${newToday.length === 0 ? `<tr><td style="padding: 8px 0; color: #9ca3af;">No new applications today.</td></tr>` : ''}
            </tbody>
          </table>

          <h2 style="font-size: 18px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 16px; margin-top: 32px;">Pending > 7 Days (${pendingOlder.length})</h2>
          <ul style="font-size: 14px; padding-left: 20px;">
            ${pendingOlder.map((row: any) => `
              <li style="margin-bottom: 8px;">
                <span style="font-weight: 500;">${row.company_name}</span> - ${row.job_role}
              </li>
            `).join('')}
            ${pendingOlder.length === 0 ? `<li style="color: #9ca3af; list-style: none; margin-left: -20px;">No pending applications older than 7 days.</li>` : ''}
          </ul>

          <h2 style="font-size: 18px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 16px; margin-top: 32px;">Updates (${updates.length})</h2>
          <div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; font-size: 14px;">
            ${updates.map((row: any) => `
              <div style="margin-bottom: 12px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px;">
                <span style="font-weight: 500;">${row.job_role} @ ${row.company_name}</span>
                <span style="float: right; color: #2563eb; font-weight: 500; background: #eff6ff; padding: 2px 8px; border-radius: 4px;">${row.application_status}</span>
              </div>
            `).join('')}
            ${updates.length === 0 ? `<span style="color: #9ca3af;">No recent updates.</span>` : ''}
          </div>
        </div>

        <p style="text-align: center; font-size: 12px; color: #9ca3af; padding-top: 16px; border-top: 1px solid #f3f4f6;">
          This is an automated message from HireIQ.
        </p>
      </div>
    `;

    // Send via Nodemailer using OAuth2
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: session.user?.email as string,
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        refreshToken: session.refreshToken as string,
        accessToken: session.accessToken as string,
      }
    });

    const info = await transporter.sendMail({
      from: \`HireIQ <\${session.user?.email}>\`,
      to: recipientEmail,
      subject: \`📊 Your Daily Job Search Summary — \${now.toLocaleDateString()}\`,
      html: htmlContent,
    });

    return NextResponse.json({
      sent: true,
      recipientEmail,
      timestamp: now.toISOString(),
      messageId: info.messageId
    });

  } catch (error) {
    console.error('Summary Send API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
