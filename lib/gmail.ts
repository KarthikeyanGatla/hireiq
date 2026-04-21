import { google } from 'googleapis';

export async function getGmailClient(accessToken: string) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.gmail({ version: 'v1', auth });
}

export async function scanGmailInbox(accessToken: string, days: number = 7) {
  const gmail = await getGmailClient(accessToken);
  
  const query = `(subject:"application received" OR subject:"interview" OR subject:"unfortunately" OR subject:"pleased to offer" OR subject:"next steps" OR subject:"we regret" OR subject:"move forward" OR subject:"thank you for applying") newer_than:${days}d`;
  
  try {
    const response = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      maxResults: 50,
    });

    const messages = response.data.messages || [];
    const emailDetails = [];

    for (const msg of messages) {
      if (!msg.id) continue;
      
      const msgData = await gmail.users.messages.get({
        userId: 'me',
        id: msg.id,
        format: 'full',
      });

      const payload = msgData.data.payload;
      const headers = payload?.headers || [];
      
      const subject = headers.find((h) => h.name?.toLowerCase() === 'subject')?.value || 'No Subject';
      const from = headers.find((h) => h.name?.toLowerCase() === 'from')?.value || 'Unknown';
      const date = headers.find((h) => h.name?.toLowerCase() === 'date')?.value || '';
      const snippet = msgData.data.snippet || '';

      // Try to get body
      let body = '';
      if (payload?.parts) {
        const textPart = payload.parts.find(part => part.mimeType === 'text/plain');
        if (textPart && textPart.body?.data) {
          body = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
        }
      } else if (payload?.body?.data) {
        body = Buffer.from(payload.body.data, 'base64').toString('utf-8');
      }

      emailDetails.push({
        id: msg.id,
        subject,
        from,
        date,
        snippet,
        body: body.substring(0, 1000) // Truncate body to save tokens
      });
    }

    return emailDetails;
  } catch (error) {
    console.error('Error scanning Gmail:', error);
    return [];
  }
}
