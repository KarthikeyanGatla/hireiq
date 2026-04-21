import { google } from 'googleapis';

export async function getSheetsClient(accessToken: string) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.sheets({ version: 'v4', auth });
}

export async function createNewSheet(accessToken: string, title?: string) {
  const sheets = await getSheetsClient(accessToken);
  const sheetTitle = title || `HireIQ Tracker - ${new Date().toLocaleDateString()}`;
  
  try {
    const response = await sheets.spreadsheets.create({
      requestBody: {
        properties: {
          title: sheetTitle,
        },
      },
    });

    const spreadsheetId = response.data.spreadsheetId;
    const spreadsheetUrl = response.data.spreadsheetUrl;

    if (!spreadsheetId) {
       throw new Error('Failed to create spreadsheet');
    }

    // Add header row
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: 'Sheet1!A1:G1',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [["Company", "Job Role", "Status", "Date Applied", "Email Subject", "Last Updated", "Notes"]],
      },
    });

    return { spreadsheetId, spreadsheetUrl };
  } catch (error) {
    console.error('Error creating Google Sheet:', error);
    throw error;
  }
}

export async function syncApplicationsToSheet(accessToken: string, spreadsheetId: string, applications: any[]) {
  if (!applications || applications.length === 0) return 0;
  
  const sheets = await getSheetsClient(accessToken);
  
  try {
    // Fetch existing rows to match on Company + Role
    const getRes = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'Sheet1!A:G',
    });
    
    const existingRows = getRes.data.values || [];
    
    const rowsToAppend: any[][] = [];
    const rowsToUpdate: { range: string, values: any[][] }[] = [];
    
    applications.forEach((app) => {
      let matchIndex = -1;
      for (let i = 1; i < existingRows.length; i++) {
        const row = existingRows[i];
        if (row[0] === app.company_name && row[1] === app.job_role) {
          matchIndex = i;
          break;
        }
      }
      
      const newRowData = [
        app.company_name || '',
        app.job_role || '',
        app.application_status || '',
        app.email_date || '',
        app.subject || '', 
        new Date().toISOString(),
        '' // Notes
      ];

      if (matchIndex >= 0) {
        const rowIndex = matchIndex + 1; // 1-indexed
        rowsToUpdate.push({
          range: `Sheet1!A${rowIndex}:G${rowIndex}`,
          values: [newRowData],
        });
      } else {
        rowsToAppend.push(newRowData);
      }
    });

    let rowsWritten = 0;
    if (rowsToAppend.length > 0) {
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: 'Sheet1!A:G',
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: rowsToAppend,
        },
      });
      rowsWritten += rowsToAppend.length;
    }

    if (rowsToUpdate.length > 0) {
      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId,
        requestBody: {
          valueInputOption: 'USER_ENTERED',
          data: rowsToUpdate,
        },
      });
      rowsWritten += rowsToUpdate.length;
    }

    return rowsWritten;
  } catch (error) {
    console.error('Error syncing applications to sheet:', error);
    throw error;
  }
}

export async function getSheetPreview(accessToken: string, spreadsheetId: string) {
  const sheets = await getSheetsClient(accessToken);
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'Sheet1!A:G',
    });
    
    const rows = response.data.values || [];
    if (rows.length <= 1) return []; // Only headers or empty
    
    // Get last 10 rows, skipping header
    const dataRows = rows.slice(1);
    const last10 = dataRows.slice(-10);
    
    return last10.map(row => ({
      company_name: row[0] || '',
      job_role: row[1] || '',
      application_status: row[2] || '',
      email_date: row[3] || '',
    }));
  } catch (error) {
    console.error('Error fetching sheet preview:', error);
    return [];
  }
}

export async function getAllSheetData(accessToken: string, spreadsheetId: string) {
  const sheets = await getSheetsClient(accessToken);
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'Sheet1!A:G',
    });
    
    const rows = response.data.values || [];
    if (rows.length <= 1) return []; // Only headers or empty
    
    // Skip header
    const dataRows = rows.slice(1);
    
    return dataRows.map(row => ({
      company_name: row[0] || '',
      job_role: row[1] || '',
      application_status: row[2] || '',
      email_date: row[3] || '',
      last_updated: row[5] || '',
    }));
  } catch (error) {
    console.error('Error fetching all sheet data:', error);
    return [];
  }
}
