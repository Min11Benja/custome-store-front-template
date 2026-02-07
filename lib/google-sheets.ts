import { google } from 'googleapis'

export async function appendToSheet(values: string[]) {
    try {
        const auth = new google.auth.GoogleAuth({
            credentials: {
                client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
                private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
            },
            scopes: [
                'https://www.googleapis.com/auth/spreadsheets',
            ],
        })

        const sheets = google.sheets({ version: 'v4', auth })

        await sheets.spreadsheets.values.append({
            spreadsheetId: process.env.GOOGLE_SHEET_ID,
            range: 'Sheet1!A:E', // Assume columns: Date, Name, Address, Status, Order ID
            valueInputOption: 'USER_ENTERED',
            requestBody: {
                values: [values],
            },
        })
    } catch (error) {
        console.error('Google Sheets handling error:', error)
        // Don't throw, just log. We don't want to fail the webhook execution if sheet fails (maybe we do, but for now let's persist to DB first)
    }
}
