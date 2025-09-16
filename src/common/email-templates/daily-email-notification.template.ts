
export const DAILY_EMAIL_NOTIFICATION_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daily Summary</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
    <table align="center" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; padding: 20px; border-radius: 8px;">
        <tr>
            <td align="center">
                <img src="https://smarteis-dev.azurewebsites.net/smarteis-logo.png" alt="SMARTeIS Logo" width="200px" style="display: block; margin-bottom: 20px;" />
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; color: #504C4C; text-align: left;">
                Greetings from SMARTeIS,<br><br>
                Here is a daily summary of your e-Invoices progress.
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; font-weight: 700; color: #504C4C; text-align: left; padding-top: 20px;">
                DAILY SUMMARY FOR #_date_#
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; font-weight: 700; color: #504C4C; text-align: left; padding-top:20px;">
                #_clientName_#
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; font-weight: 700; color: #504C4C; text-align: left; padding-bottom: 20px;padding-top:20px;">
                #_clientEntityName_#
            </td>
        </tr>
        
        <!-- Reports Section -->
        <tr>
            <td align="center" style="padding: 10px 0;">
                <table width="100%" cellpadding="5" cellspacing="10" style="border-collapse: separate;">
                    
                    <!-- Status Rows -->
                    <tr>
                        <td colspan="4"  style="background-color: #d4c4e7; padding: 10px; border-radius: 8px; text-align: center; color: #744299; font-size: 14px; margin-bottom: 10px; width:96%;">
                            <strong>Total received</strong><br>
                            <span style="font-size: 20px;">#_receivedCount_#</span>
                        </td>
                    </tr>

                    <tr>

                        <td style="background-color: #77E4C7; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Validated</strong><br>
                            <span style="color: #504C4C;font-weight:bold;">#_validatedCount_#</span>
                        </td>
                        <td style="background-color: #744299; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Accepted</strong><br>
                            <span style="font-weight:bold;">#_acceptedCount_#</span>
                        </td>
                        <td style="background-color: #504C4C; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Cancelled</strong><br>
                            <span style="font-weight:bold;">#_cancelledCount_#</span>
                        </td>

                    </tr>
                    
          
                    <tr>
                        
                        <td style="background-color: #FF9900; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Failed</strong><br>
                            <span style="font-weight:bold;">#_failedCount_#</span>
                        </td>
                 
                        <td style="background-color: #888888; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Rejected</strong><br>
                            <span style="font-weight:bold;">#_rejectedCount_#</span>
                        </td>
                        <td style="background-color: #F6514D; color: white; padding: 5px; border-radius: 8px; text-align: left; width: 24%; margin: 5px;">
                            <strong>Invalid</strong><br>
                            <span style="font-weight:bold;">#_invalidCount_#</span>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        
         <!-- Message Section -->
        <tr>
            <td style="font-size: 14px; color: #504C4C; text-align: justify; padding-top: 20px;">
                "Please review the error messages in the failed and rejected e-invoices. After addressing the issues, kindly resubmit the revised invoices".
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; color: #504C4C; text-align: justify; padding-top: 10px;">
                If you need additional reports with various filters and diagrams, please 
                <a href="#_frontendUrl_#/einvoices" style="color: #007bff;">click here</a> 
                to view the e-Invoices list or 
                <a href="#_frontendUrl_#/dashboard" style="color: #007bff;">here</a> 
                to view the dashboard.
            </td>
        </tr>

        <!-- Footer Section -->
        <tr>
            <td style="font-size: 14px; color: #504C4C; text-align: left; padding-top: 20px;">
                This notification was sent to you as a user of the SMARTeIS platform. If you believe you received this email in error, please contact our system administrator at 
                <a href="mailto:systemadmin@smarteis.com" style="color: #007bff;">systemadmin@smarteis.com</a>.
            </td>
        </tr>
        <tr>
            <td style="font-size: 14px; color: #504C4C; text-align: left; padding-top: 20px;">
                Best regards,<br>
                <img src="https://smarteis-dev.azurewebsites.net/smarteis-logo.png" alt="SMARTeIS Logo" width="88px" style="display: inline-block; margin-top: 7px;" /> team
            </td>
        </tr>
    </table>
</body>
</html>`

