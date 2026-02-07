/* eslint-disable */
// Google Apps Script Snippet
// Go to Extensions > Apps Script in your Google Sheet

// 1. Set script properties:
// File > Project Properties > Script Properties
// Add: API_URL (e.g., https://your-site.com/api/crm/update-status)
// Add: SECRET_KEY (matches CRM_SECRET_KEY in your .env)

function onEdit(e) {
  const sheet = e.source.getActiveSheet();
  const range = e.range;
  const row = range.getRow();
  const col = range.getColumn();
  
  // Assume:
  // Col 5 = Status
  // Col 6 = Order ID
  // Col 7 = Tracking Number (Optional)
  
  if (row <= 1) return; // Header row
  
  const statusCol = 5;
  const orderIdCol = 6;
  const trackingCol = 7;
  
  if (col === statusCol || col === trackingCol) {
    const status = sheet.getRange(row, statusCol).getValue().toLowerCase();
    const orderId = sheet.getRange(row, orderIdCol).getValue();
    const trackingNumber = sheet.getRange(row, trackingCol).getValue();
    
    // Only trigger API calls for specific statuses
    const validStatuses = ['paid', 'boxed', 'shipped', 'delivered'];
    if (!validStatuses.includes(status)) return;

    if (status === 'shipped' && !trackingNumber) {
       // Maybe alert user or wait until tracking number is entered?
       // For now, only send if tracking number present for shipped
       return; 
    }
    
    const payload = {
      secretKey: PropertiesService.getScriptProperties().getProperty('SECRET_KEY'),
      orderId: orderId,
      status: status,
      trackingNumber: trackingNumber ? trackingNumber.toString() : null
    };
    
    const options = {
      'method' : 'post',
      'contentType': 'application/json',
      'payload' : JSON.stringify(payload)
    };
    
    try {
        const apiUrl = PropertiesService.getScriptProperties().getProperty('API_URL');
        UrlFetchApp.fetch(apiUrl, options);
        // Optionally mark row as synced?
    } catch (e) {
        Logger.log(e);
        Browser.msgBox("Error syncing with backend: " + e.toString());
    }
  }
}
